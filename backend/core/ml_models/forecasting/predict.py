import joblib
import pandas as pd
import numpy as np
import os
import torch

XGB_MODEL_PATH = "backend/core/ml_models/forecasting/model.joblib"
TFT_CHECKPOINT_PATH = "models/tft_model.ckpt"

# The enriched feature columns that XGBoost was trained on
XGB_FEATURE_COLS = [
    'price', 'cat_encoded', 'day_of_week', 'baseline',
    'discount_pct', 'stock', 'rating',
    'qty_lag_1', 'qty_rolling_7d', 'qty_rolling_30d', 'qty_rolling_7d_std',
    'month', 'is_weekend', 'price_ratio'
]


def _compute_xgb_features_for_day(latest_sale, features_row, day_of_week, recent_sales_df):
    """
    Build a single-row DataFrame with all enriched features for XGBoost prediction
    for a specific future day_of_week, using recent sales history.
    """
    historical_baseline = float(features_row.avg_daily_sales) if features_row and features_row.avg_daily_sales else 0.0
    price = float(latest_sale.unit_price) if latest_sale and latest_sale.unit_price else 0.0
    cat_encoded = hash(str(latest_sale.category)) % 100 if latest_sale else 0
    discount_pct = float(latest_sale.discount_pct) if latest_sale and latest_sale.discount_pct is not None else 0.0
    stock = float(latest_sale.stock) if latest_sale and latest_sale.stock is not None else 50.0
    rating = float(latest_sale.rating) if latest_sale and latest_sale.rating is not None else 3.5

    # Compute rolling statistics from recent sales history
    if recent_sales_df is not None and len(recent_sales_df) > 0:
        qty_values = recent_sales_df['quantity_sold'].astype(float).values
        qty_lag_1 = float(qty_values[-1]) if len(qty_values) >= 1 else 0.0
        qty_rolling_7d = float(np.mean(qty_values[-7:])) if len(qty_values) >= 1 else 0.0
        qty_rolling_30d = float(np.mean(qty_values[-30:])) if len(qty_values) >= 1 else 0.0
        qty_rolling_7d_std = float(np.std(qty_values[-7:])) if len(qty_values) >= 2 else 0.0
    else:
        qty_lag_1 = historical_baseline
        qty_rolling_7d = historical_baseline
        qty_rolling_30d = historical_baseline
        qty_rolling_7d_std = 0.0

    month = int(pd.Timestamp.now().month)
    is_weekend = 1 if day_of_week in [5, 6] else 0
    price_ratio = (price / historical_baseline) if historical_baseline > 0 else 1.0

    row = {
        'price': price,
        'cat_encoded': cat_encoded,
        'day_of_week': day_of_week,
        'baseline': historical_baseline,
        'discount_pct': discount_pct,
        'stock': stock,
        'rating': rating,
        'qty_lag_1': qty_lag_1,
        'qty_rolling_7d': qty_rolling_7d,
        'qty_rolling_30d': qty_rolling_30d,
        'qty_rolling_7d_std': qty_rolling_7d_std,
        'month': month,
        'is_weekend': is_weekend,
        'price_ratio': price_ratio,
    }
    return pd.DataFrame([row], columns=XGB_FEATURE_COLS)


def predict_demand(db, product_id: int):
    """
    Produces a single-point demand forecast (p10/p50/p90) and also a 7-day
    per-day forecast array for charting. Tries TFT first, falls back to XGBoost.
    """
    from backend.data_layer.database.models import ProductFeatures, Sales
    import logging
    logger = logging.getLogger(__name__)

    # 1. Fetch historical baseline features
    features = db.query(ProductFeatures).filter(ProductFeatures.product_id == product_id).first()
    historical_baseline = float(features.avg_daily_sales) if features and features.avg_daily_sales else 0.0

    # Fetch recent sales for rolling computations (last 60 records)
    recent_sales = db.query(Sales).filter(
        Sales.product_id == product_id
    ).order_by(Sales.date.desc()).limit(60).all()
    recent_sales.reverse()  # chronological order

    recent_sales_df = pd.DataFrame([{
        'quantity_sold': s.quantity_sold,
        'date': s.date
    } for s in recent_sales]) if recent_sales else None

    latest = recent_sales[-1] if recent_sales else None

    # 2. XGBoost Per-Day Predictions (7 future days)
    xgb_daily = []
    xgb_pred = None
    xgb_status = False

    if os.path.exists(XGB_MODEL_PATH) and latest:
        try:
            model = joblib.load(XGB_MODEL_PATH)
            today_dow = int(latest.day_of_week) if latest.day_of_week is not None else pd.Timestamp.now().dayofweek

            for day_offset in range(7):
                future_dow = (today_dow + day_offset + 1) % 7
                X_input = _compute_xgb_features_for_day(latest, features, future_dow, recent_sales_df)
                pred_val = float(model.predict(X_input)[0])
                xgb_daily.append(max(0.1, pred_val))

            xgb_pred = float(np.mean(xgb_daily))  # Summary P50 = mean of 7 days
            xgb_status = True
        except Exception as e:
            logger.error(f"XGBoost Prediction Error: {e}")

    # 3. TFT Prediction (returns per-day quantiles natively)
    tft_pred = None
    tft_status = False
    tft_daily = None  # Will hold per-day predictions if TFT succeeds

    try:
        from backend.core.ml_models.forecasting.tft_model import TFTModelManager
        tft_manager = TFTModelManager(model_path=TFT_CHECKPOINT_PATH)

        sales_query = db.query(Sales).filter(
            Sales.product_id == product_id
        ).order_by(Sales.date.asc()).all()

        if sales_query:
            tft_df = pd.DataFrame([{
                "product_id": str(s.product_id),
                "date": s.date,
                "qty": float(s.quantity_sold),
                "baseline": historical_baseline,
                "day_of_week": int(s.day_of_week) if s.day_of_week is not None else 0,
                "hour_of_day": int(s.hour_of_day) if s.hour_of_day is not None else 12,
                "days_since_prior": float(s.days_since_prior) if s.days_since_prior is not None else 1.0,
                "category": str(s.category)
            } for s in sales_query])
            tft_res = tft_manager.predict(tft_df, product_id)
            if tft_res:
                tft_pred = tft_res
                tft_status = True
                # Extract per-day predictions if available
                if "daily" in tft_res:
                    tft_daily = tft_res["daily"]
    except Exception as e:
        logger.error(f"TFT Prediction Error: {e}")

    # 4. ENSEMBLE
    final_p10 = 0.0
    final_p50 = 0.0
    final_p90 = 0.0
    model_name = "None"
    daily_forecasts = []

    if tft_status and xgb_status:
        # High fidelity ensemble: 60% TFT, 40% XGBoost
        final_p10 = 0.6 * tft_pred["p10"] + 0.4 * (xgb_pred * 0.85)
        final_p50 = 0.6 * tft_pred["p50"] + 0.4 * xgb_pred
        final_p90 = 0.6 * tft_pred["p90"] + 0.4 * (xgb_pred * 1.20)
        model_name = "TFT + XGBoost Ensemble"

        # Build per-day ensemble forecasts
        for i in range(7):
            xgb_v = xgb_daily[i] if i < len(xgb_daily) else xgb_pred
            if tft_daily and i < len(tft_daily):
                tft_v = tft_daily[i]
                day_p50 = 0.6 * tft_v + 0.4 * xgb_v
            else:
                day_p50 = 0.5 * final_p50 + 0.5 * xgb_v
            daily_forecasts.append(max(0.2, day_p50))

    elif tft_status:
        final_p10 = tft_pred["p10"]
        final_p50 = tft_pred["p50"]
        final_p90 = tft_pred["p90"]
        model_name = "Temporal Fusion Transformer (TFT)"
        if tft_daily:
            daily_forecasts = [max(0.2, v) for v in tft_daily]
        else:
            daily_forecasts = [max(0.2, final_p50)] * 7

    elif xgb_status:
        final_p10 = xgb_pred * 0.85
        final_p50 = xgb_pred
        final_p90 = xgb_pred * 1.20
        model_name = "XGBoost + Product Intelligence"
        daily_forecasts = [max(0.2, v) for v in xgb_daily]

    else:
        final_p10 = historical_baseline * 0.85
        final_p50 = historical_baseline
        final_p90 = historical_baseline * 1.20
        model_name = "Historical Baseline"
        daily_forecasts = [max(0.2, historical_baseline)] * 7

    # Enforce non-negative bounds
    final_p10 = max(0.1, final_p10)
    final_p50 = max(0.2, final_p50)
    final_p90 = max(0.3, final_p90)

    # 5. SAFETY CAP (relaxed: 3x instead of 2x to allow genuine spikes)
    if historical_baseline > 0:
        final_p50 = min(final_p50, historical_baseline * 3.0)

    # 6. Proper Confidence Calculation (statistically driven, no artificial constant)
    sales_data = [float(s.quantity_sold) for s in db.query(Sales).filter(Sales.product_id == product_id).all()]
    data_points = len(sales_data)

    if data_points > 10:
        std_dev = np.std(sales_data)
        avg_val = np.mean(sales_data)
        cv = std_dev / (avg_val or 1)  # Coefficient of Variation

        # Data stability: lower CV = more predictable = higher confidence
        stability_score = max(0.15, 1.0 - (cv / 2.0))
        # Data volume: more data = higher confidence (saturates at 1000 points)
        volume_factor = min(1.0, 0.5 + (data_points / 1000.0))
        # Model bonus: ML models are more reliable than baseline
        model_bonus = 0.15 if model_name != "Historical Baseline" else 0.0
        ensemble_bonus = 0.10 if "Ensemble" in model_name else 0.0

        confidence = round(
            stability_score * 0.45 * volume_factor + volume_factor * 0.25 + model_bonus + ensemble_bonus,
            2
        )
    elif data_points > 3:
        confidence = 0.45
    else:
        confidence = 0.25

    # Clamp confidence to [0.15, 0.98]
    confidence = max(0.15, min(0.98, confidence))

    return {
        "p10": int(round(final_p10)),
        "p50": int(round(final_p50)),
        "p90": int(round(final_p90)),
        "model": model_name,
        "confidence": confidence,
        "daily_forecasts": [round(v, 1) for v in daily_forecasts],
    }