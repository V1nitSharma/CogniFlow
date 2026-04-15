from sqlalchemy.orm import Session
from backend.core.agents.demand_agent import DemandAgent
from backend.core.agents.inventory_agent import InventoryAgent
from backend.core.agents.recommendation_agent import RecommendationAgent
from backend.infra.cache.cache_service import market_cache

class CogniFlowOrchestrator:
    def __init__(self, db: Session):
        self.db = db
        self.demand_agent = DemandAgent(db)
        self.inventory_agent = InventoryAgent()
        self.recommendation_agent = RecommendationAgent(db)

    async def run_analysis(self, product_id: int):
        # --- NEW: CHECK THE SHELF FIRST ---
        cached_data = market_cache.get(product_id)
        if cached_data:
            print(f"⚡ Cache Hit: Returning stored data for Product {product_id}")
            return cached_data

        # --- IF NOT IN CACHE, RUN THE AGENTS ---
        forecast = self.demand_agent.get_forecast(product_id)
        if "error" in forecast:
            return forecast

        inventory = self.inventory_agent.get_decision(forecast["forecasted_demand"])
        recommendations = self.recommendation_agent.get_suggestions(product_id)

        report = {
            "product_id": product_id,
            "insights": {
                "demand": forecast,
                "inventory": inventory,
                "suggestions": recommendations
            },
            "status": "success"
        }

        # --- NEW: SAVE TO SHELF FOR NEXT TIME ---
        market_cache.set(product_id, report)
        
        return report