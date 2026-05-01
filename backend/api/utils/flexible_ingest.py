import pandas as pd
import numpy as np
import logging
from typing import List, Dict, Any, Tuple
from backend.data_layer.ingestion.validator import SalesCreate
from pydantic import ValidationError

logger = logging.getLogger(__name__)

def auto_map_columns(columns: List[str]) -> Dict[str, str]:
    """
    Intelligent agent logic to figure out column mapping on its own.
    """
    mapping = {}
    
    # Define semantic keywords for each backend field
    patterns = {
        'product_id': ['sku', 'product_id', 'id', 'item_id', 'code', 'productid', 'product'],
        'quantity_sold': ['qty', 'quantity', 'sold', 'amount', 'units', 'count', 'sales', 'quantitysold'],
        'unit_price': ['price', 'cost', 'unit_price', 'rate', 'value', 'mrp', 'selling_price', 'unitprice'],
        'category': ['dept', 'department', 'category', 'type', 'group', 'aisle', 'collection', 'tags']
    }
    
    lowered_cols = [c.lower() for c in columns]
    
    for backend_field, keywords in patterns.items():
        for i, col in enumerate(lowered_cols):
            # Check for exact matches or contains
            if col in keywords or any(k in col for k in keywords):
                mapping[columns[i]] = backend_field
                logger.info(f"🧠 Intelligent Mapper: Decided that '{columns[i]}' is '{backend_field}'")
                break # Found a match for this field
                
    return mapping

def process_external_csv(df: pd.DataFrame, user_mapping: Dict[str, str] = None) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """
    Normalizes a DataFrame. If user_mapping is empty, uses intelligent auto-mapping.
    Returns: (cleaned_records, error_reports)
    """
    # 1. Intelligent Mapping (The "Agentic" part)
    if not user_mapping:
        user_mapping = auto_map_columns(df.columns.tolist())
    
    # 2. Rename columns
    df = df.rename(columns=user_mapping)
    
    # 3. Add defaults for missing required columns
    required_backend_cols = ['product_id', 'quantity_sold', 'unit_price', 'category']
    for col in required_backend_cols:
        if col not in df.columns:
            if col == 'quantity_sold': df[col] = 1
            elif col == 'unit_price': df[col] = 0.0
            elif col == 'category': df[col] = "General"
            else: df[col] = np.nan # product_id is mandatory
            logger.info(f"ℹ️ Applied default for missing column: {col}")

    # 4. Handle numeric conversions
    df['product_id'] = pd.to_numeric(df['product_id'], errors='coerce')
    df['quantity_sold'] = pd.to_numeric(df['quantity_sold'], errors='coerce').fillna(1).astype(int)
    df['unit_price'] = pd.to_numeric(df['unit_price'], errors='coerce').fillna(0.0)

    # 5. Row-by-Row Validation
    clean_records = []
    error_reports = []

    for index, row in df.iterrows():
        try:
            row_dict = row.replace({np.nan: None}).to_dict()
            validated_row = SalesCreate(**row_dict)
            clean_records.append(validated_row.model_dump())
        except ValidationError as e:
            plain_errors = []
            for err in e.errors():
                field = err['loc'][0] if err['loc'] else 'unknown'
                msg = err['msg']
                if err['type'] == 'missing':
                    plain_errors.append({
                        "code": "MISSING_REQUIRED",
                        "message": f"Your file is missing '{field}' — please map it or add it to your CSV"
                    })
                elif 'type' in err['type'] or 'value' in err['type']:
                    plain_errors.append({
                        "code": "WRONG_TYPE",
                        "message": f"The value for '{field}' is invalid. Expected a different type."
                    })
                else:
                    plain_errors.append({
                        "code": "VALIDATION_ERROR",
                        "message": f"Error in '{field}': {msg}"
                    })
            error_reports.append({
                "row_index": index + 2,
                "errors": plain_errors,
                "raw_data": row.to_dict()
            })
        except Exception as ex:
            error_reports.append({
                "row_index": index + 2,
                "errors": [{"code": "UNKNOWN_ERROR", "message": f"An unexpected error occurred: {str(ex)}"}],
                "raw_data": row.to_dict()
            })

    return clean_records, error_reports
