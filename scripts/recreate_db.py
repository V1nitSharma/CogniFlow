import os
import sys
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.data_layer.database.connection import engine, Base
from backend.data_layer.database.models import Sales, Product, ProductFeatures

def recreate():
    print("Dropping existing tables...")
    Base.metadata.drop_all(bind=engine)
    print("Creating tables with new schema...")
    Base.metadata.create_all(bind=engine)
    print("Database schema updated successfully!")

if __name__ == "__main__":
    recreate()
