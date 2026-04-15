from sqlalchemy.orm import Session
from backend.data_layer.database.models import ProductFeatures, Sales
from backend.core.ml_models.forecasting.predict import predict_demand

class DemandAgent:
    def __init__(self, db: Session):
        self.db = db

    def get_forecast(self, product_id: int):
        # 1. Fetch Scout Agent's features
        features = self.db.query(ProductFeatures).filter(
            ProductFeatures.product_id == product_id
        ).first()
        
        # 2. Fetch raw details for model input
        latest_data = self.db.query(Sales).filter(Sales.product_id == product_id).first()
        if not latest_data:
            return {"error": "Product not found"}

        # 3. Predict using the local ML model
        prediction = predict_demand(latest_data.unit_price, latest_data.category)
        
        return {
            "product_id": product_id,
            "forecasted_demand": prediction,
            "historical_avg": features.avg_daily_sales if features else 0,
            "confidence": 0.85
        }