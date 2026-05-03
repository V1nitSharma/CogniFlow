import os
import sys
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.data_layer.database.connection import SessionLocal
from backend.data_layer.database.models import Sales, Product, SystemState

def clear_db():
    db = SessionLocal()
    try:
        print("Clearing Sales...")
        db.query(Sales).delete()
        print("Clearing Products...")
        db.query(Product).delete()
        print("Clearing SystemState...")
        db.query(SystemState).delete()
        
        # Initialize as empty
        db.add(SystemState(key="data_source", value="empty"))
        
        db.commit()
        print("Database cleared and set to 'empty' state.")
    except Exception as e:
        print(f"Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    clear_db()
