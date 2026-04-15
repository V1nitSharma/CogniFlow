from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
import pandas as pd
import io
import datetime
from sqlalchemy.orm import Session
from backend.data_layer.database.connection import get_db
from backend.data_layer.ingestion.validator import SalesCreate
from backend.data_layer.ingestion.api import ingest_sale_record
from backend.data_layer.database.models import Sales

router = APIRouter()

@router.post("/add")
def add_single_sale(sale_data: SalesCreate, db: Session = Depends(get_db)):
    try:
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

@router.post("/upload-csv")
async def upload_csv(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="File must be a CSV format")

    try:
        # Read the file contents
        contents = await file.read()
        
        # Convert to DataFrame
        df = pd.read_csv(io.BytesIO(contents))
        
        required_cols = {'product_id', 'quantity_sold', 'unit_price', 'category'}
        if not required_cols.issubset(df.columns):
            raise HTTPException(status_code=400, detail=f"CSV is missing required columns: {required_cols - set(df.columns)}")

        # Create Sales objects in bulk
        sales_objects = []
        for _, row in df.iterrows():
            sale_date = pd.to_datetime(row['date']).date() if 'date' in row and pd.notna(row['date']) else datetime.date.today()
            
            sales_objects.append(
                Sales(
                    product_id=int(row['product_id']),
                    date=sale_date,
                    quantity_sold=int(row['quantity_sold']),
                    unit_price=float(row['unit_price']),
                    category=str(row['category'])
                )
            )
        
        # Insert into DB (bulk add is much faster than one-by-one commit)
        db.add_all(sales_objects)
        db.commit()
        
        return {
            "status": "success",
            "message": f"Successfully ingested {len(sales_objects)} records from CSV"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to process CSV file: {str(e)}")
