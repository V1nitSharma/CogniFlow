from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.data_layer.database.connection import get_db
from backend.data_layer.database.models import Sales, ProductFeatures, Product

router = APIRouter()

@router.get("/")
def get_all_products(db: Session = Depends(get_db)):
    """
    Returns every unique product in the database with computed metadata.
    Powers the frontend Product Command Center sidebar.
    """
    # Subquery: aggregate sales data per product
    sales_agg = db.query(
        Sales.product_id,
        func.max(Sales.category).label("category"),
        func.sum(Sales.quantity_sold).label("total_units"),
        func.sum(Sales.quantity_sold * Sales.unit_price).label("total_revenue"),
        func.avg(Sales.unit_price).label("avg_price"),
        func.count(Sales.id).label("txn_count"),
        func.max(Sales.stock).label("stock"),
    ).group_by(Sales.product_id).all()
    # Fetch all features into a dict mapped by product_id
    all_features = {f.product_id: f for f in db.query(ProductFeatures).all()}
    
    # We only need product names for these specific product IDs
    sales_product_ids = [row.product_id for row in sales_agg]
    all_prod_meta = {p.product_id: p for p in db.query(Product).filter(Product.product_id.in_(sales_product_ids)).all()}

    products = []
    seen_names = set()
    for row in sales_agg:
        feat = all_features.get(row.product_id)
        prod_meta = all_prod_meta.get(row.product_id)
        
        name = prod_meta.product_name if prod_meta else f"Product #{row.product_id}"
        normalized_name = name.strip().lower()
        if normalized_name in seen_names:
            continue
        seen_names.add(normalized_name)

        products.append({
            "product_id": row.product_id,
            "product_name": name,
            "category": row.category or "Unknown",
            "total_units_sold": int(row.total_units or 0),
            "total_revenue": round(float(row.total_revenue or 0), 2),
            "avg_price": round(float(row.avg_price or 0), 2),
            "txn_count": int(row.txn_count or 0),
            "avg_daily_sales": round(feat.avg_daily_sales, 2) if feat else 0,
            "stock_level": int(row.stock or 0),
            "has_features": feat is not None,
        })

    # Sort by product_id ascending
    products.sort(key=lambda x: x["product_id"])

    return {
        "total_products": len(products),
        "products": products,
    }
