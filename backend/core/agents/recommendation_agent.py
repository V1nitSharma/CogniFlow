from sqlalchemy.orm import Session
from backend.core.ml_models.recommendation.recommend import get_recommendations

class RecommendationAgent:
    def __init__(self, db: Session):
        self.db = db

    def get_suggestions(self, product_id: int):
        # Call the robust service layer logic
        result = get_recommendations(self.db, product_id, top_n=3)
        return {
            "cross_sell_products": result["recommendations"],
            "strategy": result["strategy"]
        }