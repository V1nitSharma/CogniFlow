import pandas as pd
import numpy as np
from sqlalchemy.orm import Session
from backend.data_layer.database.connection import SessionLocal
from backend.data_layer.database.models import Sales
import datetime

def load_instacart_data(order_products_path: str, products_path: str, aisles_path: str, limit: int = 50000):
    db: Session = SessionLocal()
    try:
        print("Loading CSV files...")
        # 1. Load the files
        df_orders = pd.read_csv(order_products_path, nrows=limit)
        df_prods = pd.read_csv(products_path)
        df_aisles = pd.read_csv(aisles_path)

        print("Merging datasets for real categories...")
        # 2. Merge: Orders -> Products -> Aisles (Categories)
        merged_df = df_orders.merge(df_prods, on='product_id')
        merged_df = merged_df.merge(df_aisles, on='aisle_id')

        print("Aggregating quantities sold by product...")
        # NEW: Aggregate by product_id and aisle to get real quantity
        agg_df = merged_df.groupby(['product_id', 'aisle']).size().reset_index(name='quantity_sold')

        print(f"Processing {len(agg_df)} aggregated records...")
        
        # 3. Insert into Database
        for _, row in agg_df.iterrows():
            # Generate a consistent price based on product_id (e.g., between $2 and $50)
            np.random.seed(int(row['product_id']))
            generated_price = round(np.random.uniform(2.0, 50.0), 2)

            sale = Sales(
                product_id=int(row['product_id']),
                date=datetime.date.today(), 
                quantity_sold=int(row['quantity_sold']),
                unit_price=generated_price,
                category=row['aisle'] # This is the real category
            )
            db.add(sale)
        
        db.commit()
        print(f"Successfully ingested {len(agg_df)} aggregated records with real categories!")
    except Exception as e:
        print(f"Error during ingestion: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    load_instacart_data(
        "data/raw/order_products__train.csv",
        "data/raw/products.csv",
        "data/raw/aisles.csv"
    )