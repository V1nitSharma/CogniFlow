import time
import schedule
from backend.core.feature_pipeline.processor import run_feature_pipeline
from backend.data_layer.database.connection import SessionLocal

def refresh_data():
    print("🔄 [WORKER] Starting scheduled feature refresh...")
    db = SessionLocal()
    try:
        run_feature_pipeline(db)
        print("✅ [WORKER] Features updated successfully.")
    except Exception as e:
        print(f"❌ [WORKER] Refresh failed: {e}")
    finally:
        db.close()

# Schedule it to run every day at midnight (or every hour for testing)
schedule.every(24).hours.do(refresh_data)

if __name__ == "__main__":
    print("🚀 CogniFlow Feature Worker is running in the background...")
    # Run once immediately on start
    refresh_data()
    
    while True:
        schedule.run_pending()
        time.sleep(60) # Wait a minute before checking the schedule again