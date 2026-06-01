
import joblib
import pandas as pd
import os
from sqlalchemy.orm import Session
from backend.data_layer.database.models import Sales

XGB_MODEL_PATH = "backend/core/ml_models/forecasting/model.joblib"

class ShapExplainerService:
    def __init__(self):
        self.explainer = None
        self.model = None

    def get_explanation(self, db: Session, product_id: int):
        if not os.path.exists(XGB_MODEL_PATH):
            return {"error": "Model not trained"}

        # 1. Load model and prepare data
        if self.model is None:
            self.model = joblib.load(XGB_MODEL_PATH)
            # Create a summary of the background data for the explainer
            # In a real system, we'd use a representative sample of 100 rows
            # For this demo, we'll initialize it on demand
            
        # 2. Get the specific record to explain
        latest = db.query(Sales).filter(Sales.product_id == product_id).order_by(Sales.date.desc()).first()
        if not latest:
            return {"error": "No sales data found for product"}

        cat_encoded = hash(str(latest.category)) % 100
        day_of_week = int(latest.day_of_week) if latest.day_of_week is not None else 0
        X_input = pd.DataFrame([[float(latest.unit_price), int(cat_encoded), day_of_week]], 
                               columns=['price', 'cat_encoded', 'day_of_week'])

        # 3. Use SHAP TreeExplainer (optimized for XGBoost)
        import shap
        if self.explainer is None:
            self.explainer = shap.TreeExplainer(self.model)
        
        shap_values = self.explainer.shap_values(X_input)
        
        # 4. Format results for frontend
        features = ['price', 'category', 'day_of_week']
        contributions = []
        for i, feat in enumerate(features):
            contributions.append({
                "feature": feat,
                "impact": float(shap_values[0][i]),
                "value": str(X_input.iloc[0, i]) if feat != 'category' else str(latest.category)
            })

        # Sort by absolute impact
        contributions = sorted(contributions, key=lambda x: abs(x['impact']), reverse=True)

        return {
            "product_id": product_id,
            "base_value": float(self.explainer.expected_value),
            "contributions": contributions,
            "summary": self._generate_summary(contributions)
        }

    def _generate_summary(self, contributions):
        top_feat = contributions[0]
        direction = "increasing" if top_feat['impact'] > 0 else "decreasing"
        return f"The {top_feat['feature']} ({top_feat['value']}) is the primary factor {direction} the demand forecast."
