import pandas as pd
from sqlalchemy.orm import Session
from backend.core.ml_models.recommendation.gnn_model import GNNManager
import os

GNN_MODEL_PATH = "models/gnn_model.pt"

def train_recommendation_model(db: Session, epochs: int = 20):
    print("Training Recommendation GNN Model...")
    
    # 1. Fetch sales transactions for GNN co-occurrence mapping
    from sqlalchemy import text
    query = """
        SELECT product_id, order_id 
        FROM sales 
        WHERE order_id IS NOT NULL 
        LIMIT 100000
    """
    df = pd.read_sql(text(query), db.get_bind())
    
    if df.empty:
        print("No transactions available for GNN training.")
        return
        
    print(f"Loaded {len(df)} transactions. Total unique orders: {df['order_id'].nunique()}")
    
    # 2. Train GNN using GNNManager
    manager = GNNManager(model_path=GNN_MODEL_PATH)
    manager.train(df, epochs=epochs)
    
    print(f"GNN training complete. Checkpoint saved to {GNN_MODEL_PATH}")
