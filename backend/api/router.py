from fastapi import APIRouter
from backend.api.routes import ingest, pipeline, products, explain, feedback

api_router = APIRouter()

api_router.include_router(ingest.router, prefix="/ingest", tags=["Ingestion"])
api_router.include_router(pipeline.router, prefix="/pipeline", tags=["Orchestrator"])
api_router.include_router(products.router, prefix="/products", tags=["Catalog"])
api_router.include_router(explain.router, prefix="/explain", tags=["Explainability"])
api_router.include_router(feedback.router, prefix="/intelligence", tags=["Intelligence Feedback"])