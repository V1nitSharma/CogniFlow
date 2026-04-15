import joblib
import pandas as pd
import os

MODEL_PATH = "backend/core/ml_models/forecasting/model.joblib"

def predict_demand(price: float, category_name: str):
    if not os.path.exists(MODEL_PATH):
        return {"error": "Model not trained yet"}

    # Load model
    model = joblib.load(MODEL_PATH)

    # Simple Encoding logic (Must match training encoding)
    # For MVP: We use a hash or simple map. In a full system, 
    # we'd store a label encoder.
    cat_encoded = hash(category_name) % 100 
    
    X_input = pd.DataFrame([[price, cat_encoded]], columns=['price', 'cat_encoded'])
    
    prediction = model.predict(X_input)
    return round(float(prediction[0]), 2)