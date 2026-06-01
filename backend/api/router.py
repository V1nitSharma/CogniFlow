from fastapi import APIRouter
from backend.api.routes import ingest, pipeline, products, explain, realtime, analyst, auth

api_router = APIRouter()

api_router.include_router(ingest.router, prefix="/ingest", tags=["Ingestion"])
api_router.include_router(pipeline.router, prefix="/pipeline", tags=["Orchestrator"])
api_router.include_router(products.router, prefix="/products", tags=["Catalog"])
api_router.include_router(explain.router, prefix="/explain", tags=["Explainability"])
api_router.include_router(realtime.router, prefix="/realtime", tags=["Realtime"])
api_router.include_router(analyst.router, prefix="/analyst", tags=["Analyst"])
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])