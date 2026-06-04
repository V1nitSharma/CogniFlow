import pytest
from backend.core.feature_pipeline.scout_agent import ScoutAgent
from backend.core.feature_pipeline.feature_store import save_features
from backend.data_layer.database.models import Product, Sales, ProductFeatures
from datetime import date

def test_scout_agent_calculations(db):
    """Test that ScoutAgent correctly computes averages and revenue."""
    # Setup data
    from datetime import timedelta
    p = Product(product_id=601, product_name="Scout Test", aisle_id=1, department_id=1)
    db.add(p)
    db.add(Sales(product_id=601, quantity_sold=10, unit_price=2.0, category="a", date=date.today()))
    db.add(Sales(product_id=601, quantity_sold=20, unit_price=2.0, category="a", date=date.today() - timedelta(days=1)))
    db.commit()
    
    agent = ScoutAgent(db)
    features = agent.generate_features(601)
    
    assert features["avg_daily_sales"] == 15.0
    assert features["total_revenue"] == 60.0 # (10*2 + 20*2)
    assert features["metadata_tags"]["record_count"] == 2

def test_save_features_persistence(db):
    """Test that save_features correctly inserts/updates records."""
    p = Product(product_id=602, product_name="Save Test", aisle_id=1, department_id=1)
    db.add(p)
    db.commit()
    
    feat_data = {
        "product_id": 602,
        "avg_daily_sales": 5.0,
        "last_rolling_avg": 5.0,
        "total_revenue": 100.0,
        "metadata_tags": {"test": True}
    }
    
    # Test Insert
    save_features(db, feat_data)
    saved = db.query(ProductFeatures).filter(ProductFeatures.product_id == 602).first()
    assert saved is not None
    assert saved.avg_daily_sales == 5.0
    
    # Test Update
    feat_data["avg_daily_sales"] = 10.0
    save_features(db, feat_data)
    updated = db.query(ProductFeatures).filter(ProductFeatures.product_id == 602).first()
    assert updated.avg_daily_sales == 10.0
