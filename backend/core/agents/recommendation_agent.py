from sqlalchemy.orm import Session
from backend.core.ml_models.recommendation.recommend import get_recommendations
from backend.utils.agent_status import agent_state_store
import time
import logging

logger = logging.getLogger(__name__)

class RecommendationAgent:
    def __init__(self, db: Session):
        self.db = db

    def get_suggestions(self, product_id: int, run_id=None):
        start_time = time.time()
        agent_state_store.update("Recommendation", "running")
        
        try:
            # Call the robust service layer logic
            result = get_recommendations(self.db, product_id, top_n=3)
            
            duration_ms = int((time.time() - start_time) * 1000)
            agent_state_store.update("Recommendation", "idle", duration_ms)

            import json
            import uuid
            from backend.data_layer.database.models import AgentMemory

            out_dict = {
                "cross_sell_products": result["recommendations"],
                "strategy": result["strategy"]
            }
            run_id_val = uuid.UUID(run_id) if isinstance(run_id, str) else (run_id if run_id else uuid.uuid4())
            memory_entry = AgentMemory(
                agent_name="Recommendation",
                run_id=run_id_val,
                input_summary=json.dumps({"product_id": product_id}),
                output_summary=json.dumps(out_dict),
                confidence_score=1.0,
                was_correct=True,
                correction_note="Recommendation generation complete"
            )
            self.db.add(memory_entry)
            self.db.commit()

            return out_dict
        except Exception as e:
            logger.error(f"Recommendation Agent Error: {e}")
            agent_state_store.update("Recommendation", "error", error=str(e))
            raise e