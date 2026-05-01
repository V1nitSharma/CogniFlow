from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, BackgroundTasks
import pandas as pd
import io
import datetime
import json
import logging
from sqlalchemy.orm import Session
from backend.data_layer.database.connection import get_db, SessionLocal
from backend.data_layer.ingestion.validator import SalesCreate
from backend.data_layer.ingestion.api import ingest_sale_record
from backend.data_layer.database.models import Sales, Product
from backend.api.utils.flexible_ingest import process_external_csv
from backend.core.feature_pipeline.processor import run_feature_pipeline
from backend.core.ml_models.forecasting.train import train_demand_model
from backend.core.ml_models.recommendation.gnn_model import GNNManager

router = APIRouter()
logger = logging.getLogger(__name__)

def run_automation_pipeline(product_ids: list):
    """
    Background task to update features and retrain models after data ingestion.
    """
    db = SessionLocal()
    try:
        # 1. Feature Engineering (Quick)
        try:
            logger.info(f"⚡ [Automation] Starting feature pipeline for {len(product_ids)} products...")
            run_feature_pipeline(db, product_ids)
        except Exception as e:
            logger.error(f"❌ [Automation] Feature pipeline failed: {str(e)}")

        # 2. Demand Forecasting (Slow)
        try:
            logger.info("⚡ [Automation] Re-training Demand Forecasting models...")
            train_demand_model(db)
        except Exception as e:
            logger.error(f"❌ [Automation] Demand training failed: {str(e)}")

        # 3. GNN Recommendations (Medium)
        try:
            logger.info("⚡ [Automation] Re-building GNN Recommendation graph...")
            query = "SELECT product_id, order_id FROM sales"
            df = pd.read_sql(query, db.get_bind())
            gnn = GNNManager()
            gnn.train(df)
        except Exception as e:
            logger.error(f"❌ [Automation] GNN Rebuild failed: {str(e)}")

        logger.info("✅ [Automation] Background processing cycle finished.")
    finally:
        db.close()

@router.post("/preview/")
async def preview_csv_headers(file: UploadFile = File(...)):
    """
    Reads the first row of a CSV and returns the headers.
    Used for mapping UI.
    """
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="File must be a CSV format")
    
    try:
        contents = await file.read()
        df = pd.read_csv(io.BytesIO(contents), nrows=5) 
        # Sanitize NaN values for JSON compatibility
        df = df.fillna(0)
        return {
            "columns": df.columns.tolist(),
            "sample_data": df.to_dict(orient='records')
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read CSV: {str(e)}")

@router.post("/add/")
def add_single_sale(sale_data: SalesCreate, db: Session = Depends(get_db)):
    try:
        # Check if product exists
        product = db.query(Product).filter(Product.product_id == sale_data.product_id).first()
        if not product:
            raise HTTPException(status_code=400, detail=f"Product {sale_data.product_id} does not exist in catalog")

        # Instead of doing it here, we pass the validated data to the data_layer
        new_sale = ingest_sale_record(db, sale_data.model_dump())
        
        return {
            "status": "success",
            "message": "Sale recorded successfully",
            "data": {
                "id": new_sale.id,
                "product_id": new_sale.product_id,
                "category": new_sale.category
            }
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@router.post("/upload-csv/")
async def upload_csv(file: UploadFile = File(...)):
    """
    Accepts CSV, reads first 5 rows, runs fuzzy matching for column mapping.
    """
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="File must be a CSV format")

    try:
        contents = await file.read()
        try:
            df = pd.read_csv(io.BytesIO(contents), encoding='utf-8', nrows=5)
        except UnicodeDecodeError:
            df = pd.read_csv(io.BytesIO(contents), encoding='latin-1', nrows=5)

        if df.empty:
            raise HTTPException(status_code=400, detail="EMPTY_FILE: The uploaded CSV is empty.")

        uploaded_cols = df.columns.tolist()
        required_schema = [
            "product_id", "product_name", "category", "price", 
            "quantity_sold", "stock_level", "reorder_point", 
            "date", "region", "supplier_id"
        ]

        from difflib import SequenceMatcher
        def similar(a, b): return SequenceMatcher(None, a.lower(), b.lower()).ratio()

        suggested_mapping = {}
        matched_targets = set()

        for col in uploaded_cols:
            best_match = None
            best_score = 0
            for target in required_schema:
                if target in matched_targets: continue
                score = similar(col, target)
                if score > 0.6: # Fuzzy threshold
                    if score > best_score:
                        best_score = score
                        best_match = target
            
            if best_match:
                suggested_mapping[col] = best_match
                matched_targets.add(best_match)

        unmatched = [c for c in uploaded_cols if c not in suggested_mapping]
        missing_required = [c for c in ["product_id", "quantity_sold", "price", "category", "date"] if c not in matched_targets]

        return {
            "uploaded": uploaded_cols,
            "suggested_mapping": suggested_mapping,
            "unmatched": unmatched,
            "missing_required": missing_required,
            "preview_data": df.fillna(0).to_dict(orient='records')
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process CSV file: {str(e)}")

@router.post("/confirm-mapping/")
async def confirm_mapping(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...), 
    mapping: str = Form("{}"), 
    db: Session = Depends(get_db)
):
    """
    Advanced CSV upload that supports dynamic column mapping.
    'mapping' should be a JSON string like '{"SKU": "product_id", "Price": "unit_price"}'
    """
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="File must be a CSV format")

    try:
        # 1. Parse Mapping
        user_mapping = json.loads(mapping)
        
        # 2. Read file
        contents = await file.read()
        df = pd.read_csv(io.BytesIO(contents))
        
        # 3. Process with Dynamic Mapping & Row-level Validation
        clean_records, error_reports = process_external_csv(df, user_mapping)
        
        if not clean_records and error_reports:
            return {
                "status": "error",
                "message": "No valid records found in CSV",
                "errors": error_reports[:10] # Return first 10 errors
            }

        # 4. Ensure products exist in catalog (Prevent Foreign Key violations)
        unique_product_ids = {rec['product_id'] for rec in clean_records}
        existing_product_ids = {p[0] for p in db.query(Product.product_id).filter(Product.product_id.in_(unique_product_ids)).all()}
        
        # FIX 3: Register mappings in SchemaRegistry
        from backend.utils.schema_registry import schema_service
        schema_service.register_mapping(db, "sales", user_mapping)
        
        missing_product_ids = unique_product_ids - existing_product_ids
        if missing_product_ids:
            logger.info(f"🆕 Creating {len(missing_product_ids)} new product entries in catalog.")
            new_products = [
                Product(
                    product_id=pid, 
                    product_name=next((r['category'] for r in clean_records if r['product_id'] == pid), "New Product"),
                    aisle_id=1, 
                    department_id=1
                ) 
                for pid in missing_product_ids
            ]
            db.add_all(new_products)
            db.flush() # Sync with DB before sales insert

        # 5. Bulk Insert Clean Records
        sales_objects = [Sales(**rec) for rec in clean_records]
        db.add_all(sales_objects)
        db.commit()
        
        # 6. TRIGGER AUTOMATION PIPELINE (Background)
        # This includes feature extraction and model retraining
        logger.info(f"🚀 Queuing automation pipeline for {len(unique_product_ids)} products...")
        background_tasks.add_task(run_automation_pipeline, list(unique_product_ids))
        
        return {
            "status": "success",
            "message": f"Successfully ingested {len(clean_records)} records",
            "failed_count": len(error_reports),
            "errors": error_reports[:5] if error_reports else []
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to process CSV file: {str(e)}")

from pydantic import BaseModel
from typing import List, Optional

class IngestRequest(BaseModel):
    source: str # "csv" | "sqlite" | "api"
    mapping: dict
    data: Optional[List[dict]] = None
    path: Optional[str] = None

@router.post("/ingest/")
async def dynamic_ingest(request: IngestRequest, db: Session = Depends(get_db)):
    """
    FIX 6: Dynamic endpoint for any dataset.
    """
    try:
        from backend.utils.schema_registry import schema_service
        schema_service.register_mapping(db, "sales", request.mapping)
        
        if request.data:
            # Simple list-of-dicts ingestion
            sales_objects = [Sales(**rec) for rec in request.data]
            db.add_all(sales_objects)
            db.commit()
            return {"status": "success", "count": len(request.data)}
        
        return {"status": "success", "message": f"Source {request.source} mapping registered"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
