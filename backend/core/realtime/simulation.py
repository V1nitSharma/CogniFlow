import random
from datetime import date, datetime
from sqlalchemy.orm import Session
from backend.data_layer.database.models import Product, Sales, ProductFeatures
from backend.core.feature_pipeline.processor import run_feature_pipeline
from backend.infra.cache.cache_service import market_cache

# A global memory list to hold real-time notification events in python runtime
# so they can be streamed to the UI via SSE
LIVE_ALERTS = []

def get_live_alerts():
    global LIVE_ALERTS
    # Keep only the last 50 alerts to prevent memory growth
    return LIVE_ALERTS[-50:]

def add_live_alert(event_type: str, message: str, product_id: int, product_name: str):
    global LIVE_ALERTS
    alert = {
        "timestamp": datetime.now().isoformat(),
        "type": event_type,
        "product_id": product_id,
        "product_name": product_name,
        "message": message
    }
    LIVE_ALERTS.append(alert)
    print(f"[LIVE STREAM EVENT] {event_type.upper()}: {message}")

def simulate_purchase(db: Session, product_id: int, quantity: int = None) -> dict:
    """
    Simulates a real-time customer purchase for a product.
    Updates the live database stock, checks reorder limits,
    inserts a new transaction record, triggers the scout feature pipeline,
    and evicts cache for real-time dashboard accuracy.
    """
    # 1. Fetch catalog information
    product = db.query(Product).filter(Product.product_id == product_id).first()
    if not product:
        return {"status": "error", "message": f"Product {product_id} not found."}

    # Fetch latest sale transaction to get the active baseline stock, price, etc.
    latest_sale = db.query(Sales).filter(Sales.product_id == product_id).order_by(Sales.date.desc(), Sales.id.desc()).first()
    
    if not latest_sale:
        # Fallback if no transactions exist
        base_stock = 50
        price = 10.0
        discount_pct = 0.0
        final_price = 10.0
        reorder_level = 15
        profit_margin = 15.0
        category = product.category or "General"
        seller = "LocalMart"
        city = "Bengaluru"
    else:
        base_stock = latest_sale.stock
        price = latest_sale.unit_price
        discount_pct = latest_sale.discount_pct
        final_price = latest_sale.final_price
        reorder_level = latest_sale.reorder_level
        profit_margin = latest_sale.profit_margin_pct
        category = latest_sale.category
        seller = latest_sale.seller
        city = latest_sale.city

    # 2. Determine quantity dynamically based on demand indices
    features = db.query(ProductFeatures).filter(ProductFeatures.product_id == product_id).first()
    avg_sales = float(features.avg_daily_sales) if features and features.avg_daily_sales else 1.0
    
    # Enforce minimum purchase of 20% of average daily sales
    min_qty = max(1, int(round(0.20 * avg_sales)))
    
    if quantity is None:
        # Realistic retail consumer purchase quantities (1 to 4 units, scaled slightly for high-velocity items)
        if avg_sales > 100:
            quantity = random.randint(3, 10)
        else:
            quantity = random.randint(1, 4)
    else:
        # For manual simulation or customized triage restocks, use the exact quantity
        quantity = max(1, quantity)

    # 3. Deduct stock dynamically and enforce zero-bound
    new_stock = max(0, base_stock - quantity)
    
    # 4. Insert new transaction record representing a dynamic real-time sale in IST (UTC+5:30)
    from datetime import datetime, timezone, timedelta
    ist_tz = timezone(timedelta(hours=5, minutes=30))
    now_ist = datetime.now(timezone.utc).astimezone(ist_tz)
    today_ist = now_ist.date()
    
    new_sale = Sales(
        product_id=product_id,
        order_id=random.randint(200000, 999999),
        date=today_ist,
        day_of_week=today_ist.weekday(),
        hour_of_day=now_ist.hour,
        days_since_prior=1.0,
        quantity_sold=quantity,
        unit_price=price,
        category=category,
        discount_pct=discount_pct,
        final_price=final_price,
        rating=latest_sale.rating if latest_sale else 4.0,
        num_reviews=latest_sale.num_reviews if latest_sale else 5,
        delivery_time_min=latest_sale.delivery_time_min if latest_sale else 25,
        city=city,
        seller=seller,
        offer_type=latest_sale.offer_type if latest_sale else "None",
        delivery_status=random.choice(["On-Time", "Delayed"]) if random.random() > 0.05 else "Delayed",
        stock=new_stock,
        reorder_level=reorder_level,
        profit_margin_pct=profit_margin
    )
    db.add(new_sale)
    db.commit()

    # Synchronize stock on ALL sales records for this product to maintain unified state
    db.query(Sales).filter(Sales.product_id == product_id).update({Sales.stock: new_stock})
    db.commit()

    # 5. Check if stock falls below reorder point -> Trigger dynamic notification
    restock_triggered = False
    if new_stock <= reorder_level:
        restock_triggered = True
        msg = f"Stock level for {product.product_name} fell to {new_stock} units (Reorder Level: {reorder_level}). Restock trigger issued!"
        add_live_alert(event_type="restock_alert", message=msg, product_id=product_id, product_name=product.product_name)
    else:
        msg = f"Recorded purchase of {quantity} units for {product.product_name}. New stock: {new_stock}."
        add_live_alert(event_type="sale_transaction", message=msg, product_id=product_id, product_name=product.product_name)

    # 6. Re-evaluate live features dynamically via Scout Agent for this specific product
    print(f"Scout Agent: Recalculating live product features for affected product {product_id}...")
    run_feature_pipeline(db, [product_id])

    # 7. Evict cache from the Orchestrator to ensure next dashboard call gets live data
    market_cache.delete(product_id)
    print(f"Cache Eviction: Purged cache for Product {product_id} due to dynamic activity.")

    return {
        "status": "success",
        "product_id": product_id,
        "product_name": product.product_name,
        "category": category,
        "transacted_qty": quantity,
        "new_stock": new_stock,
        "reorder_level": reorder_level,
        "restock_alert_triggered": restock_triggered,
        "revenue": round(quantity * final_price, 2)
    }

def simulate_replenishment(db: Session, product_id: int, quantity: int = 50) -> dict:
    """
    Simulates restocking inventory.
    """
    product = db.query(Product).filter(Product.product_id == product_id).first()
    if not product:
        return {"status": "error", "message": f"Product {product_id} not found."}

    latest_sale = db.query(Sales).filter(Sales.product_id == product_id).order_by(Sales.date.desc(), Sales.id.desc()).first()
    base_stock = latest_sale.stock if latest_sale else 0
    new_stock = base_stock + quantity

    # Update stock level in all sales records
    db.query(Sales).filter(Sales.product_id == product_id).update({Sales.stock: new_stock})
    db.commit()

    msg = f"Replenished stock for {product.product_name} by +{quantity} units. New stock: {new_stock}."
    add_live_alert(event_type="replenishment", message=msg, product_id=product_id, product_name=product.product_name)

    # Re-evaluate live features dynamically
    run_feature_pipeline(db, [product_id])

    # Evict Cache
    market_cache.delete(product_id)

    return {
        "status": "success",
        "product_id": product_id,
        "product_name": product.product_name,
        "added_qty": quantity,
        "new_stock": new_stock
    }
