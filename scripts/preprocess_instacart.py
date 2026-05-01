import pandas as pd
import os
import sys
from sqlalchemy.orm import Session
# Add the project root to sys.path so we can import from backend
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.data_layer.database.connection import SessionLocal, engine
from backend.data_layer.database.models import Base, Sales, Product

# Paths to raw data
RAW_DIR = "data/raw"
ORDERS_PATH = os.path.join(RAW_DIR, "orders.csv")
ORDER_PROD_PATH = os.path.join(RAW_DIR, "order_products__train.csv")
PRODUCTS_PATH = os.path.join(RAW_DIR, "products.csv")

def preprocess_and_ingest(limit_orders=5000):
    print("Starting Instacart Preprocessing...")
    
    if not all(os.path.exists(p) for p in [ORDERS_PATH, ORDER_PROD_PATH, PRODUCTS_PATH]):
        print("Error: One or more raw CSV files are missing in data/raw/")
        return

    # 1. Load Data
    print(f"Reading CSVs (limiting to {limit_orders} orders)...")
    orders = pd.read_csv(ORDERS_PATH)
    order_products = pd.read_csv(ORDER_PROD_PATH)
    products_meta = pd.read_csv(PRODUCTS_PATH)

    # Filter orders to keep it manageable
    subset_orders = orders.head(limit_orders)
    order_ids = subset_orders['order_id'].unique()
    
    # Filter order_products for those orders
    subset_order_prod = order_products[order_products['order_id'].isin(order_ids)]
    
    # 2. Join Data
    print("Joining datasets...")
    # Join order_products with orders to get temporal features
    df = subset_order_prod.merge(subset_orders, on='order_id', how='left')
    # Join with products_meta to get category (aisle_id as proxy for now or department_id)
    df = df.merge(products_meta, on='product_id', how='left')

    # Map columns to our DB schema
    # Instacart doesn't have actual dates, but 'order_number' and 'days_since_prior_order'
    # We'll simulate a start date
    start_date = pd.to_datetime("2025-01-01")
    # For simplicity, we'll treat order_number as "days since start" for this demo
    df['simulated_date'] = start_date + pd.to_timedelta(df['order_number'], unit='D')

    # 3. DB Ingestion
    db = SessionLocal()
    try:
        print("Cleaning old data...")
        db.query(Sales).delete()
        db.query(Product).delete()
        db.commit()

        print(f"Ingesting {len(products_meta)} products...")
        product_objs = [
            Product(
                product_id=int(row['product_id']),
                product_name=str(row['product_name']),
                aisle_id=int(row['aisle_id']),
                department_id=int(row['department_id'])
            ) for _, row in products_meta.iterrows()
        ]
        db.bulk_save_objects(product_objs)
        db.commit()

        print(f"Ingesting {len(df)} sales records...")
        sales_objs = [
            Sales(
                product_id=int(row['product_id']),
                order_id=int(row['order_id']),
                date=row['simulated_date'].date(),
                day_of_week=int(row['order_dow']),
                hour_of_day=int(row['order_hour_of_day']),
                days_since_prior=float(row['days_since_prior_order']) if pd.notnull(row['days_since_prior_order']) else 0.0,
                quantity_sold=1, # Instacart is item-level
                unit_price=round(5.0 + (int(row['product_id']) % 15), 2), # Simulated price
                category=str(row['department_id']) # Using dept_id as category for grouping
            ) for _, row in df.iterrows()
        ]
        db.bulk_save_objects(sales_objs)
        db.commit()
        
        print("Ingestion Complete!")
    except Exception as e:
        print(f"Error during ingestion: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    preprocess_and_ingest()
