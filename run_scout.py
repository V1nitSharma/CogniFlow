import sys
# Reconfigure standard output encoding to handle emojis on Windows
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

from backend.data_layer.database.connection import SessionLocal
from backend.core.feature_pipeline.processor import run_feature_pipeline

def main():
    print("🚀 Initializing CogniFlow Feature Pipeline...")
    db = SessionLocal()
    try:
        run_feature_pipeline(db)
        print("✅ Success! The 'features' table is now populated.")
    except Exception as e:
        print(f"❌ Error running pipeline: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    main()