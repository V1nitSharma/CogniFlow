import pandas as pd
from sqlalchemy.orm import Session
from backend.data_layer.database.models import Sales

class ScoutAgent:
    def __init__(self, db: Session):
        self.db = db

    def extract_raw_data(self, product_id: int):
        """Fetches all sales for a specific product."""
        query = self.db.query(Sales).filter(Sales.product_id == product_id).all()
        return pd.DataFrame([
            {"date": s.date, "qty": s.quantity_sold, "price": s.unit_price} 
            for s in query
        ])

    def generate_features(self, product_id: int):
        """Calculates avg_sales and trends."""
        df = self.extract_raw_data(product_id)
        
        if df.empty:
            return None

        # Feature 1: Average Daily Sales
        avg_sales = df['qty'].mean()

        # Feature 2: Total Revenue
        total_rev = (df['qty'] * df['price']).sum()

        # Feature 3: Rolling Average (Trend indicator)
        # For simplicity in Phase 4, we use the last 7 entries
        last_rolling_avg = df['qty'].tail(7).mean()

        return {
            "product_id": product_id,
            "avg_daily_sales": float(avg_sales),
            "last_rolling_avg": float(last_rolling_avg),
            "total_revenue": float(total_rev),
            "metadata_tags": {"record_count": len(df)}
        }