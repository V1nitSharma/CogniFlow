from sklearn.ensemble import IsolationForest
import pandas as pd
import numpy as np
from sqlalchemy.orm import Session
from backend.data_layer.database.models import Sales

class AnomalyAgent:
    def __init__(self, db: Session):
        self.db = db

    def detect_anomalies(self, product_id: int):
        """
        Detects if recent sales for a product are anomalous.
        """
        # 1. Fetch historical sales
        query = self.db.query(Sales).filter(Sales.product_id == product_id).all()
        if len(query) < 3:
            return {
                "is_anomaly": False, 
                "score": 0.0, 
                "status": "Normal",
                "reason": "Baseline established (Initial Phase)"
            }
            
        df = pd.DataFrame([{"qty": s.quantity_sold, "price": s.unit_price} for s in query])
        
        # Heuristic Fallback for low data (3-9 records)
        if len(query) < 10:
            avg_qty = df['qty'].mean()
            std_qty = df['qty'].std()
            latest_qty = df['qty'].iloc[-1]
            
            # If latest is more than 2 standard deviations from mean, it's an anomaly
            is_anomaly = bool(abs(latest_qty - avg_qty) > (2 * std_qty)) if std_qty > 0 else False
            return {
                "product_id": product_id,
                "is_anomaly": is_anomaly,
                "anomaly_score": 0.5 if is_anomaly else 0.0,
                "status": "High" if is_anomaly else "Normal",
                "reason": "Heuristic analysis (Low Data Mode)"
            }

        # 2. Fit Isolation Forest
        # contamination=0.05 means we expect 5% of data to be anomalous
        model = IsolationForest(contamination=0.05, random_state=42)
        model.fit(df[['qty', 'price']])
        
        # 3. Predict for the latest record
        latest_X = df[['qty', 'price']].iloc[-1:]
        prediction = model.predict(latest_X) # -1 for anomaly, 1 for normal
        score = model.decision_function(latest_X)
        
        is_anomaly = bool(prediction[0] == -1)
        
        return {
            "product_id": product_id,
            "is_anomaly": is_anomaly,
            "anomaly_score": float(score[0]),
            "status": "High" if is_anomaly else "Normal",
            "reason": "Deep Isolation Forest scan complete"
        }
