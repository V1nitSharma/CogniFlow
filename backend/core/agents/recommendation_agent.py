from sqlalchemy.orm import Session
from backend.core.ml_models.recommendation.recommend import get_recommendations
from backend.utils.agent_status import agent_state_store
import time
import logging

logger = logging.getLogger(__name__)

class RecommendationAgent:
    def __init__(self, db: Session):
        self.db = db

    def get_suggestions(self, product_id: int):
        start_time = time.time()
        agent_state_store.update("Recommendation", "running")
        
        try:
            # Call the robust service layer logic
            result = get_recommendations(self.db, product_id, top_n=3)
            
            duration_ms = int((time.time() - start_time) * 1000)
            agent_state_store.update("Recommendation", "idle", duration_ms)

            return {
                "cross_sell_products": result["recommendations"],
                "strategy": result["strategy"]
            }
        except Exception as e:
            logger.error(f"Recommendation Agent Error: {e}")
            agent_state_store.update("Recommendation", "error", error=str(e))
            raise e