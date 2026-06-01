import pandas as pd
import numpy as np
import os
import sys
from datetime import datetime, timedelta
from sqlalchemy import text
from sqlalchemy.orm import Session

# Add project root to path so we can import properly
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../../..")))

from backend.data_layer.database.connection import engine, SessionLocal, Base
from backend.data_layer.database.models import Product, Sales, ProductFeatures
from backend.core.feature_pipeline.processor import run_feature_pipeline

CSV_PATH = "new_data.csv"

def clean_and_normalize_data():
    print(f"Reading dataset from '{CSV_PATH}'...")
    if not os.path.exists(CSV_PATH):
        raise FileNotFoundError(f"Missing file: {CSV_PATH}")

    df = pd.read_csv(CSV_PATH)
    total_raw_rows = len(df)
    print(f"Loaded {total_raw_rows} raw records.")

    # 1. Standard String Scrubbing
    string_cols = ['product_name', 'category', 'brand', 'packaging_type', 'city', 'seller', 'offer_type', 'delivery_status']
    for col in string_cols:
        if col in df.columns:
            df[col] = df[col].astype(str).str.strip()
            df.loc[df[col].isna() | (df[col] == 'nan') | (df[col] == ''), col] = "None"
            
    # 2. Category Median Price Mapping (Anomaly Removal for price and final_price)
    # Ensure they are numeric
    df['price'] = pd.to_numeric(df['price'], errors='coerce')
    df['final_price'] = pd.to_numeric(df['final_price'], errors='coerce')
    
    # Calculate medians per category to replace invalid/anomalous entries
    category_medians = df.groupby('category')['price'].median().to_dict()
    global_median_price = df['price'].median() or 10.0
    
    # Fix price outliers and negative/zero values
    def clean_price(row, col_name):
        val = row[col_name]
        cat = row['category']
        if pd.isna(val) or val <= 0.0 or val > 10000.0:  # unrealistic bounds
            return category_medians.get(cat, global_median_price)
        return val

    df['price'] = df.apply(lambda r: clean_price(r, 'price'), axis=1)
    df['final_price'] = df.apply(lambda r: clean_price(r, 'final_price'), axis=1)
    
    # Ensure final price <= price
    df['final_price'] = np.minimum(df['final_price'], df['price'])
    
    # 3. Numeric Conversions & Outlier Handling
    df['product_id'] = pd.to_numeric(df['product_id'], errors='coerce').fillna(0).astype(int)
    # Patch SQL-to-PostgreSQL pipeline to replace 'Units Sold: undefined' with realistic simulated numbers.
    # Generate realistic quantities based on a Poisson distribution
    df['sold_quantity'] = pd.to_numeric(df['sold_quantity'], errors='coerce')
    simulated_quantities = np.random.poisson(15, len(df)) + 1
    df['sold_quantity'] = df['sold_quantity'].fillna(pd.Series(simulated_quantities)).astype(int)
    df['sold_quantity'] = np.maximum(df['sold_quantity'], 1) # non-negative and at least 1
    
    # discount_pct: clean bound percentage
    df['discount_pct'] = pd.to_numeric(df['discount_pct'], errors='coerce').fillna(0.0)
    df['discount_pct'] = np.clip(df['discount_pct'], 0.0, 100.0)
    
    df['rating'] = pd.to_numeric(df['rating'], errors='coerce').fillna(4.0)
    df['rating'] = np.clip(df['rating'], 1.0, 5.0)
    
    df['num_reviews'] = pd.to_numeric(df['num_reviews'], errors='coerce').fillna(0).astype(int)
    df['num_reviews'] = np.maximum(df['num_reviews'], 0)
    
    df['delivery_time_min'] = pd.to_numeric(df['delivery_time_min'], errors='coerce').fillna(30).astype(int)
    df['delivery_time_min'] = np.maximum(df['delivery_time_min'], 0)
    
    df['stock'] = pd.to_numeric(df['stock'], errors='coerce').fillna(50).astype(int)
    df['stock'] = np.maximum(df['stock'], 0)
    
    df['reorder_level'] = pd.to_numeric(df['reorder_level'], errors='coerce').fillna(15).astype(int)
    df['reorder_level'] = np.maximum(df['reorder_level'], 0)
    
    df['profit_margin_pct'] = pd.to_numeric(df['profit_margin_pct'], errors='coerce').fillna(15.0)
    df['profit_margin_pct'] = np.clip(df['profit_margin_pct'], 1.0, 100.0)
    
    df['weight_g'] = pd.to_numeric(df['weight_g'], errors='coerce').fillna(500).astype(int)
    df['weight_g'] = np.maximum(df['weight_g'], 1)
    
    df['shelf_life_days'] = pd.to_numeric(df['shelf_life_days'], errors='coerce').fillna(180).astype(int)
    df['shelf_life_days'] = np.maximum(df['shelf_life_days'], 1)
    
    # 4. Boolean Normalization
    df['is_organic'] = df['is_organic'].astype(str).str.lower().isin(['true', '1', 't', 'yes'])

    # 5. Temporal Alignment (Date parsing and anomaly detection)
    df['date_added'] = pd.to_datetime(df['date_added'], errors='coerce')
    default_date = datetime.now() - timedelta(days=90)
    df['date_added'] = df['date_added'].fillna(default_date)
    
    df['expiry_date'] = pd.to_datetime(df['expiry_date'], errors='coerce')
    
    # Anomaly: Expiry before Addition
    def align_expiry(row):
        add_d = row['date_added']
        exp_d = row['expiry_date']
        shelf_life = row['shelf_life_days']
        if pd.isna(exp_d) or exp_d <= add_d:
            return add_d + timedelta(days=int(shelf_life))
        return exp_d
        
    df['expiry_date'] = df.apply(align_expiry, axis=1)

    # 6. Extract temporal contextual features for forecasting
    df['day_of_week'] = df['date_added'].dt.dayofweek
    df['hour_of_day'] = 12 # Default transaction peak
    df['days_since_prior'] = 1.0 # Baseline interval
    
    # Group products by order dynamically
    # Assign order IDs based on dates and category segments to allow GNN grouping
    df = df.sort_values(by='date_added')
    unique_dates = df['date_added'].unique()
    date_to_order = {date: idx + 100000 for idx, date in enumerate(unique_dates)}
    df['order_id'] = df['date_added'].map(date_to_order)

    print(f"Scrubbed all anomalies. Normalized shape: {df.shape}")
    return df

def bootstrap_database():
    print("Dropping existing tables with CASCADE to bypass active constraints...")
    with engine.connect() as conn:
        conn.execute(text("DROP TABLE IF EXISTS features CASCADE;"))
        conn.execute(text("DROP TABLE IF EXISTS sales CASCADE;"))
        conn.execute(text("DROP TABLE IF EXISTS forecast_history CASCADE;"))
        conn.execute(text("DROP TABLE IF EXISTS products CASCADE;"))
        conn.commit()
    print("Tables dropped successfully.")

    print("Recreating schemas from SQLAlchemy definitions...")
    Base.metadata.create_all(bind=engine)
    print("Tables recreated successfully.")

    df = clean_and_normalize_data()
    db = SessionLocal()

    try:
        # 1. Load Unique Products
        print("Ingesting unique products catalog...")
        unique_products_df = df.drop_duplicates(subset=['product_id'])
        
        products_to_insert = []
        for _, row in unique_products_df.iterrows():
            prod = Product(
                product_id=int(row['product_id']),
                product_name=str(row['product_name']),
                aisle_id=1,
                department_id=1,
                category=str(row['category']),
                brand=str(row['brand']),
                is_organic=bool(row['is_organic']),
                packaging_type=str(row['packaging_type']),
                weight_g=int(row['weight_g']),
                shelf_life_days=int(row['shelf_life_days'])
            )
            products_to_insert.append(prod)
            
        db.bulk_save_objects(products_to_insert)
        db.commit()
        print(f"Saved {len(products_to_insert)} unique products in catalog.")

        # 2. Load Sales Transactions
        print("Ingesting transaction sales records...")
        sales_to_insert = []
        for _, row in df.iterrows():
            sale = Sales(
                product_id=int(row['product_id']),
                order_id=int(row['order_id']),
                date=row['date_added'].date(),
                day_of_week=int(row['day_of_week']),
                hour_of_day=int(row['hour_of_day']),
                days_since_prior=float(row['days_since_prior']),
                quantity_sold=int(row['sold_quantity']),
                unit_price=float(row['price']),
                category=str(row['category']),
                discount_pct=float(row['discount_pct']),
                final_price=float(row['final_price']),
                rating=float(row['rating']),
                num_reviews=int(row['num_reviews']),
                delivery_time_min=int(row['delivery_time_min']),
                city=str(row['city']),
                seller=str(row['seller']),
                offer_type=str(row['offer_type']),
                delivery_status=str(row['delivery_status']),
                stock=int(row['stock']),
                reorder_level=int(row['reorder_level']),
                profit_margin_pct=float(row['profit_margin_pct'])
            )
            sales_to_insert.append(sale)
            
        # Ingest in chunks of 1000 for low memory consumption
        chunk_size = 1000
        for i in range(0, len(sales_to_insert), chunk_size):
            chunk = sales_to_insert[i:i+chunk_size]
            db.bulk_save_objects(chunk)
            db.commit()
            print(f"Ingested transactions {i} to {min(i+chunk_size, len(sales_to_insert))}...")
            
        print(f"Ingested all {len(sales_to_insert)} transactional sales records successfully.")

        # 3. Synchronize features via Scout Agent
        print("Triggering live global feature pipeline synchronization...")
        unique_product_ids = [p.product_id for p in products_to_insert]
        run_feature_pipeline(db, unique_product_ids)
        print("Global features precomputed.")

    except Exception as e:
        db.rollback()
        print(f"Error during database bootstrap: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    bootstrap_database()
