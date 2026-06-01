import pandas as pd
import joblib
import xgboost as xgb
from sqlalchemy.orm import Session
from backend.data_layer.database.models import Sales
import os

MODEL_PATH = "backend/core/ml_models/forecasting/model.joblib"
TFT_CHECKPOINT_PATH = "models/tft_model.ckpt"

def train_demand_model(db: Session, use_tft=True):
    print("Training Forecasting Model...")
    
    # 1. Fetch data for training with product-specific baseline
    query = """
        SELECT 
            s.product_id, 
            s.date, 
            s.quantity_sold as qty, 
            s.unit_price as price, 
            s.category, 
            s.day_of_week, 
            s.hour_of_day, 
            s.days_since_prior,
            pf.avg_daily_sales as baseline
        FROM sales s
        LEFT JOIN features pf ON s.product_id = pf.product_id
        LIMIT 200000
    """
    df = pd.read_sql(query, db.get_bind())
    
    if df.empty:
        print("No data for training.")
        return

    # Global Cleanup: Ensure all numeric columns are actually numeric
    numeric_cols = ['qty', 'price', 'day_of_week', 'hour_of_day', 'days_since_prior', 'baseline']
    for col in numeric_cols:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0)

    # 2. Train XGBoost Baseline (Product-Scale Aware)
    print("Training Product-Aware XGBoost...")
    df_xgb = df.copy()
    df_xgb['cat_encoded'] = df_xgb['category'].apply(lambda x: hash(str(x)) % 100)
    
    # We include 'baseline' so the model understands the SCALE of the product
    X = df_xgb[['price', 'cat_encoded', 'day_of_week', 'baseline']]
    y = df_xgb['qty']

    xgb_model = xgb.XGBRegressor(n_estimators=150, objective='reg:squarederror', max_depth=6)
    xgb_model.fit(X, y)
    
    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump(xgb_model, MODEL_PATH)
    print(f"Product-Aware Model saved to {MODEL_PATH}")

    # 3. Train TFT (Advanced Model)
    if use_tft:
        print("Training Temporal Fusion Transformer (TFT)...")
        try:
            from backend.core.ml_models.forecasting.tft_model import TFTModelManager
            tft_manager = TFTModelManager(model_path=TFT_CHECKPOINT_PATH)
            # Limit epochs to 2 for fast CPU-safe execution
            tft_manager.train(df, max_epochs=2, gpu=True)
            print(f"TFT Model saved to {TFT_CHECKPOINT_PATH}")
        except Exception as e:
            print(f"TFT Training failed: {e}. Falling back to baseline.")

    print("All training complete!")