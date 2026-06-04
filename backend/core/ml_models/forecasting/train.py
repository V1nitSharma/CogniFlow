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
    
    # 1. Fetch data for training with product-specific baseline and extra columns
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
            s.discount_pct,
            s.stock,
            s.rating,
            pf.avg_daily_sales as baseline
        FROM sales s
        LEFT JOIN features pf ON s.product_id = pf.product_id
        LIMIT 200000
    """
    from sqlalchemy import text
    df = pd.read_sql(text(query), db.get_bind())
    
    if df.empty:
        print("No data for training.")
        return

    # Global Cleanup: Ensure all numeric columns are actually numeric
    numeric_cols = ['qty', 'price', 'day_of_week', 'hour_of_day', 'days_since_prior',
                    'baseline', 'discount_pct', 'stock', 'rating']
    for col in numeric_cols:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0)

    # Sort by product_id and date before computing rolling features
    df = df.sort_values(['product_id', 'date']).reset_index(drop=True)

    # Compute per-product rolling/lag features
    df['qty_lag_1'] = df.groupby('product_id')['qty'].shift(1)
    df['qty_rolling_7d'] = df.groupby('product_id')['qty'].transform(
        lambda x: x.rolling(7, min_periods=1).mean()
    )
    df['qty_rolling_30d'] = df.groupby('product_id')['qty'].transform(
        lambda x: x.rolling(30, min_periods=1).mean()
    )
    df['qty_rolling_7d_std'] = df.groupby('product_id')['qty'].transform(
        lambda x: x.rolling(7, min_periods=1).std()
    )

    # Extract month from date
    df['month'] = pd.to_datetime(df['date'], errors='coerce').dt.month

    # Derive is_weekend and price_ratio
    df['is_weekend'] = df['day_of_week'].apply(lambda x: 1 if x in [5, 6] else 0)
    df['price_ratio'] = df['price'] / df['baseline'].replace(0, 1)

    # Fill any NaN values from rolling/lag computations with 0
    rolling_cols = ['qty_lag_1', 'qty_rolling_7d', 'qty_rolling_30d',
                    'qty_rolling_7d_std', 'month', 'is_weekend', 'price_ratio']
    for col in rolling_cols:
        df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0)

    # 2. Train XGBoost Baseline (Product-Scale Aware with enriched features)
    print("Training Product-Aware XGBoost...")
    df_xgb = df.copy()
    df_xgb['cat_encoded'] = df_xgb['category'].apply(lambda x: hash(str(x)) % 100)
    
    # Enriched feature set for XGBoost
    X = df_xgb[['price', 'cat_encoded', 'day_of_week', 'baseline',
                 'discount_pct', 'stock', 'rating',
                 'qty_lag_1', 'qty_rolling_7d', 'qty_rolling_30d',
                 'qty_rolling_7d_std', 'month', 'is_weekend', 'price_ratio']]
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
            tft_manager.train(df, max_epochs=25, gpu=True)
            print(f"TFT Model saved to {TFT_CHECKPOINT_PATH}")
        except Exception as e:
            print(f"TFT Training failed: {e}. Falling back to baseline.")

    print("All training complete!")