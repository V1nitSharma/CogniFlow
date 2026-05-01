import pandas as pd
from sqlalchemy.orm import Session
from backend.data_layer.database.models import Sales
from backend.utils.schema_registry import schema_service
from backend.utils.agent_status import agent_state_store
import time
import logging

logger = logging.getLogger(__name__)

class ScoutAgent:
    def __init__(self, db: Session):
        self.db = db

    def extract_raw_data(self, product_id: int):
        """Fetches all sales for a specific product using dynamic columns."""
        col_id = schema_service.get_column(self.db, "sales", "product_id")
        query = self.db.query(Sales).filter(getattr(Sales, col_id) == product_id).all()
        return pd.DataFrame([
            {"date": s.date, "qty": s.quantity_sold, "price": s.unit_price} 
            for s in query
        ])

    def generate_features(self, product_id: int):
        """Calculates avg_sales and trends with status reporting."""
        start_time = time.time()
        agent_state_store.update("Scout", "running")
        
        try:
            df = self.extract_raw_data(product_id)
            
            if df.empty:
                agent_state_store.update("Scout", "idle", int((time.time() - start_time) * 1000))
                return None

            # Feature extraction logic
            avg_sales = df['qty'].mean()
            total_rev = (df['qty'] * df['price']).sum()
            last_rolling_avg = df['qty'].tail(7).mean()

            duration_ms = int((time.time() - start_time) * 1000)
            agent_state_store.update("Scout", "idle", duration_ms)

            return {
                "product_id": product_id,
                "avg_daily_sales": float(avg_sales),
                "last_rolling_avg": float(last_rolling_avg),
                "total_revenue": float(total_rev),
                "metadata_tags": {"record_count": len(df)}
            }
        except Exception as e:
            logger.error(f"Scout Agent Error: {e}")
            agent_state_store.update("Scout", "error", error=str(e))
            raise e