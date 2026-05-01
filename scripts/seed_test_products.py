from backend.data_layer.database.connection import SessionLocal
from backend.data_layer.database.models import Product

def seed_products():
    db = SessionLocal()
    try:
        products = [
            Product(product_id=1, product_name="Smartphone", aisle_id=1, department_id=1),
            Product(product_id=2, product_name="Vacuum Cleaner", aisle_id=2, department_id=1),
            Product(product_id=3, product_name="Apple", aisle_id=3, department_id=2),
            Product(product_id=4, product_name="Banana", aisle_id=3, department_id=2),
            Product(product_id=5, product_name="Laptop", aisle_id=1, department_id=1),
        ]
        for p in products:
            db.merge(p)
        db.commit()
        print("Products seeded successfully")
    except Exception as e:
        print(f"Error seeding products: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_products()
