
import joblib
import pandas as pd
import os
from sqlalchemy.orm import Session
from backend.data_layer.database.models import Sales, ProductFeatures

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
            
        # 2. Fetch recent sales for rolling computations (last 60 records)
        recent_sales = db.query(Sales).filter(
            Sales.product_id == product_id
        ).order_by(Sales.date.desc()).limit(60).all()
        recent_sales.reverse()  # chronological order

        recent_sales_df = pd.DataFrame([{
            'quantity_sold': s.quantity_sold,
            'date': s.date
        } for s in recent_sales]) if recent_sales else None

        latest = recent_sales[-1] if recent_sales else None
        if not latest:
            return {"error": "No sales data found for product"}

        # Fetch product baseline from features
        features = db.query(ProductFeatures).filter(ProductFeatures.product_id == product_id).first()
        baseline = float(features.avg_daily_sales) if features and features.avg_daily_sales else 1.0

        day_of_week = int(latest.day_of_week) if latest.day_of_week is not None else 0
        
        # XGBoost expects the 14-feature set
        from backend.core.ml_models.forecasting.predict import _compute_xgb_features_for_day, XGB_FEATURE_COLS
        X_input = _compute_xgb_features_for_day(latest, features, day_of_week, recent_sales_df)

        # 3. Use SHAP TreeExplainer (optimized for XGBoost)
        import shap
        if self.explainer is None:
            self.explainer = shap.TreeExplainer(self.model)
        
        shap_values = self.explainer.shap_values(X_input)
        
        # 4. Format results for frontend
        contributions = []
        for i, col in enumerate(XGB_FEATURE_COLS):
            val_str = ""
            friendly_name = col
            if col == 'price':
                friendly_name = 'price'
                val_str = f"₹{latest.unit_price:.2f}" if latest.unit_price is not None else "₹0.00"
            elif col == 'cat_encoded':
                friendly_name = 'category'
                val_str = str(latest.category)
            elif col == 'day_of_week':
                friendly_name = 'day_of_week'
                val_str = str(day_of_week)
            elif col == 'baseline':
                friendly_name = 'baseline'
                val_str = f"{baseline:.2f} units"
            elif col == 'discount_pct':
                friendly_name = 'discount'
                val_str = f"{latest.discount_pct}%" if latest.discount_pct is not None else "0%"
            elif col == 'stock':
                friendly_name = 'stock_level'
                val_str = f"{int(latest.stock)} units" if latest.stock is not None else "0 units"
            elif col == 'rating':
                friendly_name = 'product_rating'
                val_str = f"{latest.rating:.1f}" if latest.rating is not None else "N/A"
            elif col == 'qty_lag_1':
                friendly_name = 'yesterday_sales'
                val_str = f"{int(X_input.loc[0, col])} units"
            elif col == 'qty_rolling_7d':
                friendly_name = 'weekly_avg_sales'
                val_str = f"{X_input.loc[0, col]:.1f} units"
            elif col == 'qty_rolling_30d':
                friendly_name = 'monthly_avg_sales'
                val_str = f"{X_input.loc[0, col]:.1f} units"
            elif col == 'qty_rolling_7d_std':
                friendly_name = 'sales_volatility'
                val_str = f"{X_input.loc[0, col]:.2f}"
            elif col == 'month':
                friendly_name = 'month'
                val_str = str(int(X_input.loc[0, col]))
            elif col == 'is_weekend':
                friendly_name = 'is_weekend'
                val_str = "Yes" if X_input.loc[0, col] == 1 else "No"
            elif col == 'price_ratio':
                friendly_name = 'price_ratio'
                val_str = f"{X_input.loc[0, col]:.2f}"
            
            contributions.append({
                "feature": friendly_name,
                "impact": float(shap_values[0][i]),
                "value": val_str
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
