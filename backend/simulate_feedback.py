import random
from datetime import date, timedelta
from backend.data_layer.database.connection import SessionLocal
from backend.data_layer.database.models import ForecastFeedback, Product
from backend.api.router import update_forecast_feedback, get_accuracy_report, FeedbackUpdate

db = SessionLocal()

try:
    print("Fetching existing products...")
    # Get products from previous simulation
    base_products = ["1001", "2001", "3001"]
    
    # Query 10 more random product_ids from the Products table
    extra_products = [str(p[0]) for p in db.query(Product.product_id).limit(10).all()]
    product_ids = list(set(base_products + extra_products))
    
    print(f"Generating 30 forecast feedback entries for each of the {len(product_ids)} products...")
    
    # Clear any old data
    db.query(ForecastFeedback).delete()
    db.commit()

    for p_id in product_ids:
        # Generates different MAPE distributions per product for distinct best/worst results
        # To vary the distributions, pick a specific multiplier factor per product
        factor_range = {
            "1001": 1.35,
            "2001": 1.01,
            "3001": 1.12
        }.get(p_id, round(random.uniform(1.0, 1.4), 2))
        
        for i in range(30):
            f_date = date.today() - timedelta(days=30 - i)
            pred = round(20.0 + (i % 15) * 1.5 + random.uniform(-2, 2), 1)
            
            # vary actual slightly around the product factor
            act = round(pred * factor_range * random.uniform(0.98, 1.02), 1)
            
            fb = ForecastFeedback(
                product_id=p_id,
                forecast_date=f_date,
                predicted_qty=pred,
                actual_qty=act,
                mape=abs(pred - act) / max(act, 1) * 100
            )
            db.add(fb)
    db.commit()

    print("Providing feedback via POST /api/feedback for simulation updates...")
    forecasts = db.query(ForecastFeedback).all()
    for f in forecasts:
        req = FeedbackUpdate(
            product_id=f.product_id,
            forecast_date=f.forecast_date,
            actual_qty=f.actual_qty
        )
        update_forecast_feedback(req, db)

    print("Retrieving the updated accuracy report...")
    report = get_accuracy_report(db)
    import json
    print("FINAL_ACCURACY_REPORT:")
    print(json.dumps(report, indent=2))

except Exception as e:
    print("Error:", e)
finally:
    db.close()
