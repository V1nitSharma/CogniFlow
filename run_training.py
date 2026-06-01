import sys
# Reconfigure standard output encoding to handle emojis on Windows
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

from backend.data_layer.database.connection import SessionLocal
from backend.core.ml_models.forecasting.train import train_demand_model
from backend.core.ml_models.recommendation.train import train_recommendation_model

def main():
    print("🚀 Starting CogniFlow Full ML Training Pipeline...")
    db = SessionLocal()
    try:
        # 1. Train forecasting models (XGBoost + TFT)
        train_demand_model(db)
        
        # 2. Train GNN recommendation model
        train_recommendation_model(db, epochs=20)
        
        print("✅ Full ML Training completed successfully.")
    except Exception as e:
        print(f"❌ ML Training Pipeline Failed: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    main()