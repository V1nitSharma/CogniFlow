import pandas as pd
import joblib
import xgboost as xgb
from sqlalchemy.orm import Session
from backend.data_layer.database.models import Sales
import os

MODEL_PATH = "backend/core/ml_models/forecasting/model.joblib"

def train_demand_model(db: Session):
    print("🤖 Training Forecasting Model...")
    
    # 1. Fetch data for training using optimized Pandas SQL read for 50,000 records
    print("Fetching up to 50,000 records for training...")
    df = pd.read_sql(
        "SELECT quantity_sold as qty, unit_price as price, category as cat FROM sales LIMIT 50000",
        db.get_bind()
    )
    
    if df.empty:
        print("❌ No data for training.")
        return

    # 2. Simple Encoding (Must match predict.py logic exactly!)
    df['cat_encoded'] = df['cat'].apply(lambda x: hash(str(x)) % 100)
    X = df[['price', 'cat_encoded']]
    y = df['qty']

    # 3. Train
    model = xgb.XGBRegressor(n_estimators=100, objective='reg:squarederror')
    model.fit(X, y)

    # 4. Save
    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump(model, MODEL_PATH)
    print(f"✅ Model saved to {MODEL_PATH}")