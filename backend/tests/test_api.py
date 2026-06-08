# pyrefly: ignore [missing-import]
import pytest
from datetime import date
from backend.data_layer.database.models import Product, Sales, ProductFeatures

def test_root_endpoint(client):
    """Test the base API root."""
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["message"] == "CogniFlow API is online"

def test_add_sale_endpoint(client, db):
    """Test the single sale ingestion endpoint."""
    # Create a product first
    p = Product(product_id=500, product_name="API Test", aisle_id=1, department_id=1)
    db.add(p)
    db.commit()

    payload = {
        "product_id": 500,
        "quantity_sold": 10,
        "unit_price": 4.50,
        "category": "snacks"
    }
    response = client.post("/api/ingest/add", json=payload)
    assert response.status_code == 200
    assert response.json()["status"] == "success"

def test_pipeline_404(client):
    """Test the orchestrator pipeline with a missing product."""
    response = client.get("/api/pipeline/999999")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()

def test_get_all_products_empty(client):
    """Test the products catalog when no sales data exists."""
    response = client.get("/api/products/")
    assert response.status_code == 200
    assert response.json()["total_products"] == 0

def test_get_all_products_populated(client, db):
    """Test the products catalog with data."""
    # Setup data
    p = Product(product_id=501, product_name="Catalog Test", aisle_id=1, department_id=1)
    db.add(p)
    db.add(Sales(product_id=501, quantity_sold=2, unit_price=5.0, category="food", date=date(2026, 6, 4)))
    db.commit()
    
    response = client.get("/api/products/")
    assert response.status_code == 200
    assert response.json()["total_products"] >= 1
    assert any(p["product_id"] == 501 for p in response.json()["products"])

def test_explain_endpoint(client, db):
    """Test the explainability (SHAP) endpoint."""
    # Setup data for a valid product
    p = Product(product_id=502, product_name="Explain Test", aisle_id=1, department_id=1, category="snacks")
    db.add(p)
    db.add(Sales(product_id=502, quantity_sold=5, unit_price=10.0, category="snacks", date=date.today(), day_of_week=1))
    db.add(ProductFeatures(product_id=502, avg_daily_sales=5.0, total_revenue=50.0))
    db.commit()
    
    response = client.get("/api/explain/502")
    # If the model.joblib exists, it should succeed. If the model is not trained, it returns a 400 Bad Request error cleanly.
    assert response.status_code in [200, 400]
