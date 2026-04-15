from fastapi import APIRouter
from backend.api.routes import ingest, pipeline # Add pipeline here

api_router = APIRouter()

api_router.include_router(ingest.router, prefix="/data", tags=["Ingestion"])
api_router.include_router(pipeline.router, prefix="/pipeline", tags=["Orchestrator"])