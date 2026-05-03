import pandas as pd
import joblib
import xgboost as xgb
from sqlalchemy.orm import Session
from sqlalchemy import text
import os
import numpy as np
from backend.data_layer.database.models import Sales
from backend.core.ml_models.forecasting.tft_model import TFTModelManager
from backend.data_layer.database.connection import SessionLocal

MODEL_PATH = "backend/core/ml_models/forecasting/model.joblib"
TFT_CHECKPOINT_PATH = "models/tft_model.ckpt"

def generate_synthetic_skus(df: pd.DataFrame):
    """
    Generate synthetic series for low-volume SKUs based on high-volume patterns.
    As per user request: scale down (0.05-0.2), inject zeros, and label as Baby Food.
    """
    # Identify high-volume SKUs (Top 5 by total quantity)
    top_skus = df.groupby('product_id')['qty'].sum().sort_values(ascending=False).head(5).index.tolist()
    
    synthetic_dfs = []
    for i, sku_id in enumerate(top_skus):
        source_df = df[df['product_id'] == sku_id].copy()
        
        # Scale down by a random factor between 0.05 and 0.2
        scale_factor = 0.05 + (np.random.random() * 0.15) 
        source_df['qty'] = (source_df['qty'] * scale_factor).round().astype(int)
        
        # Inject zero-sales periods (mask ~40% of records to simulate sparsity)
        mask = np.random.choice([0, 1], size=len(source_df), p=[0.4, 0.6])
        source_df['qty'] = source_df['qty'] * mask
        
        # Relabel for stress-testing sparse category logic
        source_df['category'] = "Baby Food"
        source_df['product_id'] = 999000 + i 
        
        synthetic_dfs.append(source_df)
    
    return pd.concat([df] + synthetic_dfs, ignore_index=True)

def train_demand_model(db: Session, use_tft=True):
    print("Training Forecasting Model...")
    
    # 1. Fetch data for training with new temporal features
    query = """
        SELECT 
            product_id, 
            date, 
            quantity_sold as qty, 
            unit_price as price, 
            category, 
            day_of_week, 
            hour_of_day, 
            days_since_prior 
        FROM sales 
        LIMIT 100000
    """
    result = db.execute(text(query))
    df = pd.DataFrame(result.fetchall(), columns=result.keys())
    
    if df.empty:
        print("No data for training.")
        return

    # 1.5 Data Augmentation for Cold-Start / Low-History SKUs
    print("Generating synthetic data for sparse categories (e.g. Baby Food)...")
    df = generate_synthetic_skus(df)
    print(f"Augmented dataset size: {len(df)} rows.")

    # 2. Train XGBoost Baseline
    print("Training XGBoost Baseline...")
    df_xgb = df.copy()
    df_xgb['cat_encoded'] = df_xgb['category'].apply(lambda x: hash(str(x)) % 100)
    X = df_xgb[['price', 'cat_encoded', 'day_of_week']]
    y = df_xgb['qty']

    xgb_model = xgb.XGBRegressor(n_estimators=100, objective='reg:squarederror')
    xgb_model.fit(X, y)
    
    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump(xgb_model, MODEL_PATH)
    print(f"XGBoost Baseline saved to {MODEL_PATH}")

    # 3. Train TFT (Advanced Model)
    if use_tft:
        print("Training Temporal Fusion Transformer (TFT)...")
        try:
            tft_manager = TFTModelManager(model_path=TFT_CHECKPOINT_PATH)
            # Use GPU if available (User has 4GB)
            tft_manager.train(df, max_epochs=5, gpu=True)
            print(f"TFT Model saved to {TFT_CHECKPOINT_PATH}")
        except Exception as e:
            print(f"TFT Training failed: {e}. Falling back to baseline.")

    print("All training complete!")

if __name__ == "__main__":
    db = SessionLocal()
    try:
        train_demand_model(db)
    finally:
        db.close()