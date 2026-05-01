from sqlalchemy import text
from backend.data_layer.database.models import Product, Sales, ProductFeatures
from datetime import date

def test_database_connection(db):
    """Test that we can connect and execute a basic query."""
    result = db.execute(text("SELECT 1")).fetchone()
    assert result[0] == 1

def test_create_and_read_product(db):
    """Test creating and reading a product."""
    new_product = Product(product_id=999, product_name="Test Product", aisle_id=1, department_id=1)
    db.add(new_product)
    db.commit()
    
    product = db.query(Product).filter(Product.product_id == 999).first()
    assert product is not None
    assert product.product_name == "Test Product"

def test_create_sales_record(db):
    """Test creating a sales record linked to a product."""
    # Product must exist due to FK constraint
    p = Product(product_id=1000, product_name="Sale Test Product", aisle_id=1, department_id=1)
    db.add(p)
    db.commit()
    
    new_sale = Sales(
        product_id=1000,
        date=date.today(),
        quantity_sold=5,
        unit_price=10.99,
        category="Test Category"
    )
    db.add(new_sale)
    db.commit()
    
    sale = db.query(Sales).filter(Sales.product_id == 1000).first()
    assert sale is not None
    assert sale.quantity_sold == 5

def test_product_features_integrity(db):
    """Test core ProductFeatures storage."""
    p = Product(product_id=1001, product_name="Feature Test Product", aisle_id=1, department_id=1)
    db.add(p)
    db.commit()
    
    features = ProductFeatures(
        product_id=1001,
        avg_daily_sales=12.5,
        last_rolling_avg=14.2,
        total_revenue=150.0,
        metadata_tags={"status": "active"}
    )
    db.add(features)
    db.commit()
    
    feat = db.query(ProductFeatures).filter(ProductFeatures.product_id == 1001).first()
    assert feat is not None
    assert feat.metadata_tags["status"] == "active"
