import os
import json
import uuid
import pandas as pd
from datetime import datetime, timedelta
from backend.data_layer.database.connection import SessionLocal
from backend.data_layer.database.models import Sales, Product, SchemaRegistry

db = SessionLocal()

try:
    # ------------------ SCHEMA A: Shopify ------------------
    print("Generating Schema A...")
    data_a = []
    for i in range(1, 501):
        pid = 1000 + (i % 20)
        data_a.append({
            "order_number": 10000+i,
            "line_item_name": f"Shopify Product {pid}",
            "variant_sku": f"SKU-{pid}",
            "net_quantity": (i % 10) + 1,
            "gross_sales": 25.0 * ((i % 5) + 1),
            "discount_amount": 0.0,
            "net_sales": 25.0 * ((i % 5) + 1),
            "taxes": 2.5 * ((i % 5) + 1),
            "total_sales": 27.5 * ((i % 5) + 1),
            "billing_city": "New York",
            "billing_country": "USA",
            "payment_method": "credit_card",
            "created_at": (datetime.now() - timedelta(days=i % 365)).strftime("%Y-%m-%d %H:%M:%S")
        })
    df_a = pd.DataFrame(data_a)
    df_a.to_csv("schema_a.csv", index=False)

    # ------------------ SCHEMA B: Generic POS ------------------
    print("Generating Schema B...")
    data_b = []
    for i in range(1, 501):
        pid = 2000 + (i % 20)
        data_b.append({
            "txn_id": 20000+i,
            "store_id": (i % 5) + 1,
            "cashier_id": (i % 10) + 1,
            "item_code": f"GRO-{pid}",
            "item_desc": f"POS Item {pid}",
            "unit_price": 5.0 * ((i % 5) + 1),
            "units_sold": (i % 5) + 1,
            "total_amount": 5.0 * ((i % 5) + 1) * ((i % 5) + 1),
            "discount_pct": 0.0,
            "payment_type": "cash",
            "txn_date": (datetime.now() - timedelta(days=i % 365)).strftime("%Y-%m-%d"),
            "txn_time": "14:30:00"
        })
    df_b = pd.DataFrame(data_b)
    df_b.to_csv("schema_b.csv", index=False)

    # ------------------ SCHEMA C: WooCommerce ------------------
    print("Generating Schema C...")
    data_c = []
    for i in range(1, 501):
        pid = 3000 + (i % 20)
        data_c.append({
            "order_id": 30000+i,
            "customer_email": f"user{i}@example.com",
            "product_name": f"Woo Product {pid}",
            "category": "Electronics" if i % 2 == 0 else "Clothing",
            "quantity": (i % 8) + 1,
            "unit_price": 10.0 * ((i % 5) + 1),
            "coupon_code": "SUMMER10",
            "shipping_cost": 5.0,
            "order_total": 10.0 * ((i % 5) + 1) * ((i % 8) + 1) + 5.0,
            "order_status": "completed",
            "order_date": (datetime.now() - timedelta(days=i % 365)).strftime("%Y-%m-%d")
        })
    df_c = pd.DataFrame(data_c)
    df_c.to_csv("schema_c.csv", index=False)


    # ------------------ Insert Products & Sales to DB ------------------
    print("Inserting data alongside existing database...")
    for i in range(20):
        # Insert product for Schema A
        pid_a = 1000 + i
        if not db.query(Product).filter(Product.product_id == pid_a).first():
            db.add(Product(product_id=pid_a, product_name=f"Shopify Product {pid_a}", aisle_id=1, department_id=1))
        
        # Insert product for Schema B
        pid_b = 2000 + i
        if not db.query(Product).filter(Product.product_id == pid_b).first():
            db.add(Product(product_id=pid_b, product_name=f"POS Item {pid_b}", aisle_id=1, department_id=1))
            
        # Insert product for Schema C
        pid_c = 3000 + i
        if not db.query(Product).filter(Product.product_id == pid_c).first():
            db.add(Product(product_id=pid_c, product_name=f"Woo Product {pid_c}", aisle_id=1, department_id=1))
            
    db.commit()

    # Schema A Insert Sales
    sales_a = []
    for row in data_a:
        pid = int(row['variant_sku'].split('-')[1])
        sales_a.append(Sales(
            product_id=pid,
            order_id=row['order_number'],
            quantity_sold=row['net_quantity'],
            unit_price=row['gross_sales'],
            category="Shopify Goods",
            date=datetime.strptime(row['created_at'], "%Y-%m-%d %H:%M:%S").date(),
            region="Default"
        ))
    db.add_all(sales_a)

    # Schema B Insert Sales
    sales_b = []
    for row in data_b:
        pid = int(row['item_code'].split('-')[1])
        sales_b.append(Sales(
            product_id=pid,
            order_id=row['txn_id'],
            quantity_sold=row['units_sold'],
            unit_price=row['unit_price'],
            category="POS Goods",
            date=datetime.strptime(row['txn_date'], "%Y-%m-%d").date(),
            region="Default"
        ))
    db.add_all(sales_b)

    # Schema C Insert Sales
    sales_c = []
    for row in data_c:
        pid = row['order_id']
        pid_p = int(row['product_name'].split(' ')[2])
        sales_c.append(Sales(
            product_id=pid_p,
            order_id=pid,
            quantity_sold=row['quantity'],
            unit_price=row['unit_price'],
            category=row['category'],
            date=datetime.strptime(row['order_date'], "%Y-%m-%d").date(),
            region="Default"
        ))
    db.add_all(sales_c)

    db.commit()


    # ------------------ Update SchemaRegistry ------------------
    print("Updating SchemaRegistry with new schemas...")
    shopify_mapping = {
        "order_number": "order_id",
        "variant_sku": "product_id",
        "created_at": "date",
        "net_quantity": "quantity_sold",
        "gross_sales": "unit_price",
        "line_item_name": "product_name"
    }
    for k, v in shopify_mapping.items():
        db.add(SchemaRegistry(
            table_name="sales",
            column_name=k,
            mapped_to=v,
            dtype="string"
        ))

    pos_mapping = {
        "txn_id": "order_id",
        "item_code": "product_id",
        "txn_date": "date",
        "units_sold": "quantity_sold",
        "unit_price": "unit_price",
        "item_desc": "product_name"
    }
    for k, v in pos_mapping.items():
        db.add(SchemaRegistry(
            table_name="sales",
            column_name=k,
            mapped_to=v,
            dtype="string"
        ))

    woo_mapping = {
        "order_id": "order_id",
        "order_date": "date",
        "quantity": "quantity_sold",
        "unit_price": "unit_price",
        "product_name": "product_name"
    }
    for k, v in woo_mapping.items():
        db.add(SchemaRegistry(
            table_name="sales",
            column_name=k,
            mapped_to=v,
            dtype="string"
        ))
    db.commit()
    print("Done inserting synthetic schemas.")

except Exception as e:
    import traceback
    print("Failed to generate and insert synthetic data:", e)
    traceback.print_exc()
finally:
    db.close()
