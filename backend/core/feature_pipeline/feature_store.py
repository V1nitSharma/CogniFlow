from sqlalchemy.orm import Session
from backend.data_layer.database.models import ProductFeatures

def save_features(db: Session, feature_data: dict):
    if not feature_data:
        return

    # Check if features already exist for this product
    existing = db.query(ProductFeatures).filter(
        ProductFeatures.product_id == feature_data['product_id']
    ).first()

    if existing:
        # Update existing record
        for key, value in feature_data.items():
            setattr(existing, key, value)
    else:
        # Create new record
        new_feature = ProductFeatures(**feature_data)
        db.add(new_feature)
    
    db.commit()