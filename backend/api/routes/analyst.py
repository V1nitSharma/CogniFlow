from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.data_layer.database.connection import get_db
from backend.core.agents.analyst_agent import AnalystAgent

router = APIRouter()

@router.get("/report")
def get_global_report(db: Session = Depends(get_db)):
    """
    Exposes store-wide, category-wide, and brand-wide dynamic retail performance analytics.
    Powers the main FMCG Store Operations Dashboard.
    """
    try:
        agent = AnalystAgent(db)
        return agent.get_global_store_report()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate global analyst report: {str(e)}")

@router.get("/product/{product_id}")
def get_product_insights(product_id: int, db: Session = Depends(get_db)):
    """
    Provides product-specific retail advisory recommendations from the Business Analyst Agent.
    """
    try:
        agent = AnalystAgent(db)
        res = agent.get_product_advisory(product_id)
        if "error" in res:
            raise HTTPException(status_code=404, detail=res["error"])
        return res
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate product advisory: {str(e)}")
