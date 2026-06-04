from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
import pandas as pd
import io
import datetime
import json
from sqlalchemy.orm import Session
from backend.data_layer.database.connection import get_db
from backend.data_layer.ingestion.validator import SalesCreate
from backend.data_layer.ingestion.api import ingest_sale_record
from backend.data_layer.database.models import Sales, Product
from backend.api.utils.flexible_ingest import process_external_csv
from backend.core.feature_pipeline.processor import run_feature_pipeline
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

@router.post("/preview")
async def preview_csv_headers(file: UploadFile = File(...)):
    """
    Reads the first row of a CSV and returns the headers.
    Used for mapping UI.
    """
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="File must be a CSV format")
    
    try:
        contents = await file.read()
        df = pd.read_csv(io.BytesIO(contents), nrows=5) # Peek at naming
        return {
            "columns": df.columns.tolist(),
            "sample_data": df.head(3).to_dict(orient='records')
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read CSV: {str(e)}")

@router.post("/add")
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

@router.post("/sync")
def sync_all_features(db: Session = Depends(get_db)):
    """
    Manually triggers the feature pipeline for all products in the database.
    Useful for initial bootstrap or recovery.
    """
    try:
        run_feature_pipeline(db)
        return {"status": "success", "message": "Global feature synchronization complete"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Sync failed: {str(e)}")

@router.post("/upload-csv")
async def upload_csv(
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
        
        # 6. TRIGGER FEATURE PIPELINE IMMEDIATELY (ONLY for affected products)
        # This is much faster than re-processing the entire database
        logger.info(f"⚡ Optimizing dashboard features for {len(unique_product_ids)} products...")
        run_feature_pipeline(db, list(unique_product_ids))
        
        return {
            "status": "success",
            "message": f"Successfully ingested {len(clean_records)} records",
            "failed_count": len(error_reports),
            "errors": error_reports[:5] if error_reports else []
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to process CSV file: {str(e)}")
