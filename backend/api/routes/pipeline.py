from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.data_layer.database.connection import get_db
from backend.core.orchestrator.executor import execute_full_pipeline

from backend.data_layer.ingestion.validator import PipelineRequest
from backend.core.ml_models.forecasting.train import train_demand_model

router = APIRouter()

@router.post("/run/")
async def trigger_analysis(request: PipelineRequest, db: Session = Depends(get_db)):
    """
    POST entry point for triggering a specific product analysis.
    """
    try:
        result = await execute_full_pipeline(db, request.product_id, request.granularity)
        if "error" in result:
            raise HTTPException(status_code=404, detail=result["error"])
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/train")
async def trigger_model_training(db: Session = Depends(get_db)):
    """
    Triggers the training of demand forecasting models (XGBoost + TFT).
    """
    try:
        train_demand_model(db)
        return {"status": "success", "message": "Models trained successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Training failed: {str(e)}")

@router.get("/{product_id}/")
async def get_product_intelligence(product_id: int, granularity: str = "daily", db: Session = Depends(get_db)):
    """
    Main entry point for CogniFlow Intelligence.
    Triggers the multi-agent orchestrator for a specific product.
    """
    try:
        # Call the orchestrator we built in Phase 7
        result = await execute_full_pipeline(db, product_id, granularity)
        
        if "error" in result:
            raise HTTPException(status_code=404, detail=result["error"])
            
        return result
    except HTTPException:
        # Pass FastAPI's intentional HTTP exceptions (like our 404 above) explicitly through!
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Orchestrator Error: {str(e)}") 