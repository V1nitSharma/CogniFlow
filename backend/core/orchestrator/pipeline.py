from sqlalchemy.orm import Session
from backend.core.agents.demand_agent import DemandAgent
from backend.core.agents.inventory_agent import InventoryAgent
from backend.core.agents.recommendation_agent import RecommendationAgent
from backend.core.agents.anomaly_agent import AnomalyAgent
from backend.core.agents.analyst_agent import AnalystAgent
from backend.infra.cache.cache_service import market_cache
from backend.data_layer.database.models import Product, Sales

import logging

logger = logging.getLogger(__name__)

class CogniFlowOrchestrator:
    def __init__(self, db: Session):
        self.db = db
        self.demand_agent = DemandAgent(db)
        self.inventory_agent = InventoryAgent()
        self.recommendation_agent = RecommendationAgent(db)
        self.anomaly_agent = AnomalyAgent(db)
        self.analyst_agent = AnalystAgent(db)

    async def run_analysis(self, product_id: int, granularity: str = 'daily'):
        logger.info(f"🚀 Starting {granularity} analysis for Product ID: {product_id}")
        
        # Validate if product exists first
        product_meta = self.db.query(Product).filter(Product.product_id == product_id).first()
        if not product_meta:
            logger.warning(f"❌ Product {product_id} not found in database.")
            return {"error": f"Product with ID {product_id} not found", "status": "error"}

        # --- NEW: CHECK THE SHELF FIRST ---
        cached_data = market_cache.get(product_id)
        if cached_data:
            logger.info(f"⚡ Cache Hit for Product {product_id}")
            # return cached_data

        # --- IF NOT IN CACHE, RUN THE AGENTS ---
        try:
            logger.info(f"🔍 [1/5] Running Demand Agent ({granularity})...")
            forecast = self.demand_agent.get_forecast(product_id, granularity=granularity)
            if "error" in forecast:
                logger.error(f"❌ Demand Agent failed: {forecast['error']}")
                return forecast

            latest_sale = self.db.query(Sales).filter(Sales.product_id == product_id).order_by(Sales.date.desc(), Sales.id.desc()).first()
            unit_price = float(latest_sale.final_price) if latest_sale else 10.0
            profit_margin = float(latest_sale.profit_margin_pct) if latest_sale else 15.0
            stock = float(latest_sale.stock) if latest_sale and latest_sale.stock is not None else 50.0

            logger.info(f"📦 [2/5] Running Inventory Agent...")
            inventory = self.inventory_agent.get_decision(
                forecast["forecasted_demand"], 
                forecast["historical_avg"],
                unit_price=unit_price,
                profit_margin_pct=profit_margin,
                current_stock=stock,
                granularity=granularity
            )
            
            logger.info(f"💡 [3/5] Running Recommendation Agent...")
            recommendations = self.recommendation_agent.get_suggestions(product_id)
            
            logger.info(f"⚠️ [4/5] Running Anomaly Agent...")
            anomaly = self.anomaly_agent.detect_anomalies(product_id)
            
            logger.info(f"📊 [5/5] Running Analyst Agent...")
            analyst_report = self.analyst_agent.get_product_advisory(product_id)

            # Get real product name from database
            product_name = product_meta.product_name if product_meta else f"Product #{product_id}"

            # Calculate a realistic, non-zero revenue impact based on captured demand and safety buffers
            forecasted_demand = forecast.get("forecasted_demand", 0)
            historical_avg = forecast.get("historical_avg", 0)
            stockout_risk_prevented = inventory.get("profit_leak", {}).get("stockout_risk_value", 0.0)
            revenue_per_product = (forecasted_demand * unit_price) + stockout_risk_prevented
            if revenue_per_product == 0:
                revenue_per_product = forecasted_demand * 30 * unit_price
            
            report = {
                "product_id": product_id,
                "product_name": product_name,
                "unit_price": unit_price,
                "revenue_per_product": revenue_per_product,
                "insights": {
                    "demand": forecast,
                    "inventory": inventory,
                    "suggestions": recommendations,
                    "anomaly": anomaly,
                    "analyst": analyst_report,
                    "reasoning": [
                        f"Demand Agent observed {int(round(forecasted_demand))} projected {granularity} units.",
                        f"Inventory Agent suggests: {inventory.get('decision', 'N/A')}. {inventory.get('reason', 'Analysis optimized.')}",
                        f"Anomaly Agent Status: {'ALERT' if anomaly.get('is_anomaly') else 'NOMINAL'}. Detail: {anomaly.get('reason', 'Scan complete.')}",
                        f"Recommendation Agent synergy mapping: {recommendations.get('strategy', 'Collaborative Filter')}",
                        f"Business Analyst Advisory: {analyst_report.get('advisory', {}).get('stockout', {}).get('status', 'STABLE')} | {analyst_report.get('advisory', {}).get('pricing', {}).get('status', 'OPTIMIZED')}"
                    ]
                },
                "consolidation": {
                    "inventory_health": inventory.get("decision", "Unknown"),
                    "revenue_impact": f"₹{abs(revenue_per_product):.2f}",
                    "trend": "Growing" if historical_avg < forecasted_demand else "Declining"
                },
                "status": "success"
            }

            # --- NEW: SAVE TO SHELF FOR NEXT TIME ---
            market_cache.set(product_id, report)
            
            logger.info(f"✅ Analysis complete for {product_name}")
            return report
            
        except Exception as e:
            logger.error(f"💥 Orchestrator Pipeline Failed: {str(e)}")
            raise e