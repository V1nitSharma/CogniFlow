from sklearn.ensemble import IsolationForest
import pandas as pd
import numpy as np
from sqlalchemy.orm import Session
from backend.data_layer.database.models import Sales
from backend.utils.schema_registry import schema_service
from backend.utils.agent_status import agent_state_store
import time
import logging

logger = logging.getLogger(__name__)

class AnomalyAgent:
    def __init__(self, db: Session):
        self.db = db

    def detect_anomalies(self, product_id: int):
        """
        Detects if recent sales for a product are anomalous with status reporting.
        """
        start_time = time.time()
        agent_state_store.update("Anomaly", "running")
        
        try:
            # 1. Fetch historical sales using dynamic columns
            col_id = schema_service.get_column(self.db, "sales", "product_id")
            query = self.db.query(Sales).filter(getattr(Sales, col_id) == product_id).all()
            
            if len(query) < 10:
                agent_state_store.update("Anomaly", "idle", int((time.time() - start_time) * 1000))
                return {"is_anomaly": False, "score": 0.0, "message": "Insufficient data"}

            df = pd.DataFrame([{"qty": s.quantity_sold, "price": s.unit_price} for s in query])
            
            # 2. Fit Isolation Forest
            model = IsolationForest(contamination=0.05, random_state=42)
            model.fit(df[['qty', 'price']])
            
            # 3. Predict for the latest record
            latest_X = df[['qty', 'price']].iloc[-1:]
            prediction = model.predict(latest_X) 
            score = model.decision_function(latest_X)
            
            is_anomaly = bool(prediction[0] == -1)
            
            duration_ms = int((time.time() - start_time) * 1000)
            agent_state_store.update("Anomaly", "idle", duration_ms)

            return {
                "product_id": product_id,
                "is_anomaly": is_anomaly,
                "anomaly_score": float(score[0]),
                "status": "High" if is_anomaly else "Normal"
            }
        except Exception as e:
            logger.error(f"Anomaly Agent Error: {e}")
            agent_state_store.update("Anomaly", "error", error=str(e))
            raise e
