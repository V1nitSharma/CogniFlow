from sqlalchemy.orm import Session
from backend.data_layer.database.models import Sales
from backend.core.feature_pipeline.scout_agent import ScoutAgent
from backend.core.feature_pipeline.feature_store import save_features

def run_feature_pipeline(db: Session, affected_product_ids: list = None):
    # If no IDs provided, we still fall back to all (but this should be avoided)
    if affected_product_ids:
        product_ids = affected_product_ids
    else:
        product_ids = [r[0] for r in db.query(Sales.product_id).distinct().all()]
    
    scout = ScoutAgent(db)
    
    print(f"Scout Agent: Processing features for {len(product_ids)} affected products...")
    for pid in product_ids:
        features = scout.generate_features(pid)
        save_features(db, features)
    
    print("Feature Pipeline Complete!")
    