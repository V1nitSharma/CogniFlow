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
            {"date": s.date, "qty": s.quantity_sold, "price": s.unit_price, "category": s.category} 
            for s in query
        ])

    def generate_features(self, product_id: int):
        """Calculates avg_sales, unit_price and trends."""
        df = self.extract_raw_data(product_id)
        
        if df.empty:
            return None

        # Feature 1: Average Daily Sales (Group by date first)
        daily_sales = df.groupby('date')['qty'].sum()
        avg_sales = daily_sales.mean()

        # Feature 2: Unit Price (Taking median to avoid outliers)
        raw_price = df['price'].median()
        category = df['category'].iloc[0] if 'category' in df.columns else "general"
        
        # Apply realistic bounds
        unit_price = self._apply_realistic_pricing(raw_price, category)

        # Feature 3: Total Revenue
        total_rev = (df['qty'] * unit_price).sum()

        # Feature 4: Rolling Average (Trend indicator)
        last_rolling_avg = df['qty'].tail(7).mean()

        return {
            "product_id": product_id,
            "avg_daily_sales": float(avg_sales),
            "last_rolling_avg": float(last_rolling_avg),
            "total_revenue": float(total_rev),
            "unit_price": float(unit_price),
            "metadata_tags": {"record_count": len(df), "category": category}
        }

    def _apply_realistic_pricing(self, price, category):
        """Ensures pricing fits retail reality in INR."""
        # The new dataset has real prices in INR ranging from ~10 to 1000.
        # We should allow these prices instead of forcing them into dollar-scale limits.
        if price is None or price <= 0.0:
            return 10.0
        return round(price, 2)