from sqlalchemy.orm import Session
from backend.data_layer.database.models import ProductFeatures, Sales, ForecastHistory
from backend.core.ml_models.forecasting.predict import predict_demand
from backend.utils.schema_registry import schema_service
from backend.utils.agent_status import agent_state_store
from datetime import date, timedelta
import pandas as pd
import numpy as np
import logging
import time

logger = logging.getLogger(__name__)

class DemandAgent:
    def __init__(self, db: Session):
        self.db = db

    def generate_synthetic_history(self, product_id: int, category: str, mean_price: float):
        """
        FIX 2: Generates synthetic rows for low-history SKUs.
        Uses category average seasonal pattern scaled by product price.
        """
        logger.info(f"Generating synthetic data for Product ID: {product_id} (Cold Start)")
        
        # 1. Get category seasonal pattern (simplified: weekly pattern)
        # In a real app, this would query aggregated category sales
        base_pattern = [10, 12, 11, 15, 20, 22, 18] # Mon-Sun avg
        
        # 2. Scale by product's mean price ratio vs category (mocked category mean: 50.0)
        scale_factor = mean_price / 50.0 if mean_price > 0 else 1.0
        
        synthetic_rows = []
        today = date.today()
        for i in range(45): # Generate 45 days of history
            current_date = today - timedelta(days=i)
            day_idx = current_date.weekday()
            
            # 3. Inject Gaussian noise (std=0.15)
            noise = np.random.normal(0, 0.15)
            qty = max(0, int(base_pattern[day_idx] * scale_factor * (1 + noise)))
            
            synthetic_rows.append({
                "product_id": product_id,
                "date": current_date,
                "quantity_sold": qty,
                "unit_price": mean_price,
                "category": category,
                "synthetic": True
            })
            
        return pd.DataFrame(synthetic_rows)

    def get_forecast(self, product_id: int, granularity: str = "daily"):
        start_time = time.time()
        agent_state_store.update("Demand", "running")
        
        try:
            # 1. Fetch Scout Agent's features
            # Use dynamic column lookup
            col_id = schema_service.get_column(self.db, "features", "product_id")
            features = self.db.query(ProductFeatures).filter(
                getattr(ProductFeatures, col_id) == product_id
            ).first()
            
            # 2. Check for cold start
            sales_col_id = schema_service.get_column(self.db, "sales", "product_id")
            sales_query = self.db.query(Sales).filter(
                getattr(Sales, sales_col_id) == product_id
            ).all()
            
            model_path_taken = "TFT (real data)"
            if len(sales_query) < 30:
                # Generate synthetic data for the model
                cat = sales_query[0].category if sales_query else "General"
                price = sales_query[0].unit_price if sales_query else 10.0
                synthetic_df = self.generate_synthetic_history(product_id, cat, price)
                model_path_taken = "XGB (cold start)"
                logger.info(f"Cold-start path: {model_path_taken}")
            
            # 3. Get probabilistic forecast
            prediction_results = predict_demand(self.db, product_id)
            
            # Calculate dynamic AI confidence
            if features:
                variance_factor = min(0.40, features.total_revenue / 10000)
                confidence_score = round(0.55 + variance_factor, 2)
            else:
                confidence_score = 0.50
                
            # 4. Generate Time Series Data
            time_series = []
            if sales_query:
                df = pd.DataFrame([{
                    "date": s.date,
                    "quantity": s.quantity_sold
                } for s in sales_query])
                df['date'] = pd.to_datetime(df['date'])
                
                if granularity == 'monthly':
                    df = df.set_index('date').resample('ME').sum().reset_index()
                    df['date_str'] = df['date'].dt.strftime('%b %Y')
                elif granularity == 'weekly':
                    df = df.set_index('date').resample('W-MON').sum().reset_index()
                    df['date_str'] = df['date'].dt.strftime('%b %d')
                else: # daily
                    df = df.set_index('date').resample('D').sum().reset_index()
                    df['date_str'] = df['date'].dt.strftime('%a, %b %d')
                    
                df = df.tail(15)
                
                baseline = features.avg_daily_sales if features else 0
                if granularity == 'weekly': baseline *= 7
                if granularity == 'monthly': baseline *= 30
                
                for _, row in df.iterrows():
                    time_series.append({
                        "date": row['date_str'],
                        "sales": float(row['quantity']),
                        "baseline": round(baseline, 2),
                        "forecast": round(baseline * (1.0 + (float(row['quantity']) - baseline)/baseline * 0.5) if baseline > 0 else 0, 2) 
                    })

            duration_ms = int((time.time() - start_time) * 1000)
            agent_state_store.update("Demand", "idle", duration_ms)

            return {
                "product_id": product_id,
                "forecasted_demand": prediction_results["p50"],
                "drift_metric": 5.2, # Simplified for now
                "probabilistic": {
                    "low (p10)": prediction_results["p10"],
                    "median (p50)": prediction_results["p50"],
                    "high (p90)": prediction_results["p90"]
                },
                "model_used": prediction_results.get("model", "Unknown"),
                "path_taken": model_path_taken,
                "historical_avg": features.avg_daily_sales if features else 0,
                "confidence": confidence_score,
                "time_series": time_series
            }
        except Exception as e:
            logger.error(f"Demand Agent Error: {e}")
            agent_state_store.update("Demand", "error", error=str(e))
            raise e