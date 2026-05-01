from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.data_layer.database.connection import get_db
from backend.core.explainability.shap_service import ShapExplainerService

router = APIRouter()
shap_service = ShapExplainerService()

@router.get("/{product_id}")
def get_model_explanation(product_id: int, db: Session = Depends(get_db)):
    """
    Returns SHAP values explaining the demand forecast for a specific product.
    """
    result = shap_service.get_explanation(db, product_id)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result
