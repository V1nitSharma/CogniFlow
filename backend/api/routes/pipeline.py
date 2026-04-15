from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.data_layer.database.connection import get_db
from backend.core.orchestrator.executor import execute_full_pipeline

router = APIRouter()

@router.get("/{product_id}")
async def get_product_intelligence(product_id: int, db: Session = Depends(get_db)):
    """
    Main entry point for CogniFlow Intelligence.
    Triggers the multi-agent orchestrator for a specific product.
    """
    try:
        # Call the orchestrator we built in Phase 7
        result = await execute_full_pipeline(db, product_id)
        
        if "error" in result:
            raise HTTPException(status_code=404, detail=result["error"])
            
        return result
    except HTTPException:
        # Pass FastAPI's intentional HTTP exceptions (like our 404 above) explicitly through!
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Orchestrator Error: {str(e)}")