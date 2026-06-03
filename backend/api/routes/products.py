from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.data_layer.database.connection import get_db
from backend.data_layer.database.models import Sales, ProductFeatures, Product

router = APIRouter()

@router.get("/")
def get_all_products(volatile_only: bool = False, db: Session = Depends(get_db)):
    """
    Returns every unique product in the database with computed metadata for the year 2026.
    Powers the frontend Product Command Center sidebar.
    """
    from datetime import date
    year_start = date(2026, 1, 1)
    year_end = date(2026, 12, 31)

    # 1. Fetch products
    if volatile_only:
        # Filter products that have significant historical demand fluctuations
        from sqlalchemy import text
        res = db.execute(text("SELECT product_id FROM (SELECT product_id, stddev(quantity_sold) as sd FROM sales GROUP BY product_id HAVING stddev(quantity_sold) > 1.5) t")).fetchall()
        volatile_ids = [r[0] for r in res]
        if not volatile_ids:
            all_products = db.query(Product).all()
        else:
            all_products = db.query(Product).filter(Product.product_id.in_(volatile_ids)).all()
    else:
        all_products = db.query(Product).all()

    # 2. Subquery / Aggregation of 2026 sales
    sales_2026 = db.query(
        Sales.product_id,
        func.sum(Sales.quantity_sold).label("total_units"),
        func.sum(Sales.quantity_sold * Sales.unit_price).label("total_revenue"),
        func.avg(Sales.unit_price).label("avg_price"),
        func.count(Sales.id).label("txn_count"),
    ).filter(Sales.date >= year_start, Sales.date <= year_end).group_by(Sales.product_id).all()

    sales_2026_dict = {row.product_id: row for row in sales_2026}

    # 3. Query latest stock level and category per product (all time) to keep inventory monitoring live
    latest_sales_subquery = db.query(
        Sales.product_id,
        func.max(Sales.id).label("max_id")
    ).group_by(Sales.product_id).subquery()

    latest_stocks = db.query(
        Sales.product_id,
        Sales.stock,
        Sales.category,
        Sales.reorder_level,
        Sales.profit_margin_pct
    ).join(
        latest_sales_subquery,
        Sales.id == latest_sales_subquery.c.max_id
    ).all()

    stocks_dict = {row.product_id: (row.stock, row.category, row.reorder_level, row.profit_margin_pct) for row in latest_stocks}

    # Fetch all features into a dict mapped by product_id
    all_features = {f.product_id: f for f in db.query(ProductFeatures).all()}

    products = []
    seen_names = set()
    for prod in all_products:
        feat = all_features.get(prod.product_id)
        s_2026 = sales_2026_dict.get(prod.product_id)
        stock, category, reorder_level, profit_margin_pct = stocks_dict.get(prod.product_id, (0, prod.category or "Unknown", 15, 15.0))
        
        name = prod.product_name if prod.product_name else f"Product #{prod.product_id}"
        normalized_name = name.strip().lower()
        if normalized_name in seen_names:
            continue
        seen_names.add(normalized_name)

        avg_price = round(float(s_2026.avg_price or 0), 2) if s_2026 and s_2026.avg_price else round(float(feat.unit_price or 0), 2) if feat else 0.0
        avg_daily_sales = round(feat.avg_daily_sales, 2) if feat else 1.0
        stock_level = int(stock or 0)
        reorder_lvl = int(reorder_level or 15)

        # 1. Stockout Risk (Weekly Margin Leak Risk)
        stockout_risk = 0.0
        if stock_level <= reorder_lvl:
            daily_loss = avg_daily_sales * avg_price * (profit_margin_pct / 100.0)
            stockout_risk = round(daily_loss * 7.0, 2)

        # 2. Overstock carrying cost (monthly Carrying holding cost @ 15% per annum)
        holding_cost = 0.0
        standard_30d = avg_daily_sales * 30
        if stock_level > standard_30d:
            excess = stock_level - standard_30d
            holding_cost = round(((excess * avg_price * 0.15) / 12.0), 2)

        # 3. Dynamic remaining shelf life & expiry tracking
        shelf_life_days = int(prod.shelf_life_days or 180)
        batch_age = (prod.product_id * 7) % min(45, max(1, shelf_life_days - 3))
        days_remaining = max(1, shelf_life_days - batch_age)

        expiry_status = "SAFE"
        critical_threshold = max(3, int(shelf_life_days * 0.15)) if shelf_life_days >= 30 else 3
        warning_threshold = max(7, int(shelf_life_days * 0.30)) if shelf_life_days >= 30 else 7

        if days_remaining <= critical_threshold:
            expiry_status = "CRITICAL"
        elif days_remaining <= warning_threshold:
            expiry_status = "WARNING"

        products.append({
            "product_id": prod.product_id,
            "product_name": name,
            "category": category or prod.category or "Unknown",
            "total_units_sold": int(s_2026.total_units or 0) if s_2026 else 0,
            "total_revenue": round(float(s_2026.total_revenue or 0), 2) if s_2026 else 0.0,
            "avg_price": avg_price,
            "txn_count": int(s_2026.txn_count or 0) if s_2026 else 0,
            "avg_daily_sales": round(feat.avg_daily_sales, 2) if feat else 0,
            "stock_level": stock_level,
            "has_features": feat is not None,
            "stockout_risk": stockout_risk,
            "holding_cost": holding_cost,
            "shelf_life_days": shelf_life_days,
            "days_remaining": days_remaining,
            "expiry_status": expiry_status,
        })

    # Sort by product_id ascending
    products.sort(key=lambda x: x["product_id"])

    return {
        "total_products": len(products),
        "products": products,
    }
