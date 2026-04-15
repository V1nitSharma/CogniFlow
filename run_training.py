from backend.data_layer.database.connection import SessionLocal
from backend.core.ml_models.forecasting.train import train_demand_model

def main():
    print("🚀 Starting CogniFlow ML Training...")
    db = SessionLocal()
    try:
        train_demand_model(db)
    except Exception as e:
        print(f"❌ Training Failed: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    main()