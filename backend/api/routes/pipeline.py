from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from backend.data_layer.database.connection import get_db
from backend.core.orchestrator.executor import execute_full_pipeline

from backend.core.ml_models.forecasting.train import train_demand_model

from backend.core.ml_models.recommendation.train import train_recommendation_model

router = APIRouter()

def run_training_jobs(db: Session):
    try:
        print("API: Triggering Demand Forecasting Model Training (XGBoost + TFT)...")
        train_demand_model(db)
        
        print("API: Triggering Recommendation GNN Model Training...")
        train_recommendation_model(db, epochs=20)
        print("API: Background training complete.")
    except Exception as e:
        print(f"Background training failed: {str(e)}")

@router.post("/train")
async def trigger_model_training(background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    """
    Triggers the training of all machine learning models (XGBoost + TFT forecasting, and GNN recommendation).
    """
    try:
        background_tasks.add_task(run_training_jobs, db)
        return {"status": "success", "message": "Model training started in the background."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to start training: {str(e)}")

@router.get("/{product_id}")
async def get_product_intelligence(product_id: int, granularity: str = 'daily', db: Session = Depends(get_db)):
    """
    Main entry point for CogniFlow Intelligence.
    Triggers the multi-agent orchestrator for a specific product.
    """
    try:
        # Call the orchestrator we built in Phase 7
        result = await execute_full_pipeline(db, product_id, granularity=granularity)
        
        if "error" in result:
            raise HTTPException(status_code=404, detail=result["error"])
            
        return result
    except HTTPException:
        # Pass FastAPI's intentional HTTP exceptions (like our 404 above) explicitly through!
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Orchestrator Error: {str(e)}") 