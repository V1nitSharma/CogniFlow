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
    Synchronized with the robust alias-registry logic.
    """
    import re
    from difflib import SequenceMatcher
    
    def normalize(s):
        return re.sub(r'[^a-z0-9]', '', s.lower())
    def similar(a, b):
        if normalize(a) == normalize(b): return 1.0
        return SequenceMatcher(None, a.lower(), b.lower()).ratio()

    schema_aliases = {
        "product_id": ["productid", "sku", "itemid", "id", "product", "item", "articleid", "productcode"],
        "quantity_sold": ["quantitysold", "qty", "quantity", "units", "amount", "sold", "volume", "count", "ordered", "quantityordered", "salesqty", "itemsold"],
        "date": ["date", "time", "timestamp", "day", "purchasedat", "orderdate", "when", "datetime", "period", "transactiondate"],
        "unit_price": ["price", "unitprice", "revenue", "sales", "cost", "rate", "value", "unitcost", "sellingprice"],
        "category": ["category", "dept", "department", "type", "group", "class", "section", "aisle"]
    }

    mapping = {}
    matched_targets = set()

    for col in columns:
        best_match = None
        best_score = 0
        norm_col = normalize(col)
        
        for target, aliases in schema_aliases.items():
            if target in matched_targets: continue
            for alias in aliases:
                norm_alias = normalize(alias)
                if norm_col == norm_alias: score = 1.0
                elif 2 <= len(norm_alias) <= 4 and (norm_col.startswith(norm_alias) or norm_col.endswith(norm_alias)): score = 0.9
                elif len(norm_alias) > 4 and norm_alias in norm_col: score = 0.85
                else: score = similar(col, alias)
                
                if score > 0.7:
                    if score > best_score:
                        best_score = score
                        best_match = target
        
        if best_match:
            mapping[col] = best_match
            matched_targets.add(best_match)
                
    return mapping

def process_external_csv(df: pd.DataFrame, user_mapping: Dict[str, str] = None) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """
    Normalizes a DataFrame. If user_mapping is empty, uses intelligent auto-mapping.
    Returns: (cleaned_records, error_reports)
    """
    import datetime
    
    # 1. Intelligent Mapping
    if not user_mapping:
        user_mapping = auto_map_columns(df.columns.tolist())
    
    # 2. Rename columns
    df = df.rename(columns=user_mapping)
    
    # 3. Add defaults for missing required columns (STRICT SALES MODE)
    if 'product_id' not in df.columns:
        # Fallback to index if no product ID found
        df['product_id'] = range(1000, 1000 + len(df))
        logger.info("ℹ️ STRICT MODE: Generated dummy product_ids")

    if 'quantity_sold' not in df.columns:
        df['quantity_sold'] = 1
        logger.info("ℹ️ STRICT MODE: Applied default quantity_sold = 1")

    if 'unit_price' not in df.columns:
        df['unit_price'] = 0.0
        
    if 'category' not in df.columns:
        df['category'] = "General"

    if 'date' not in df.columns:
        df['date'] = datetime.date.today()

    # 4. Handle numeric conversions
    df['product_id'] = pd.to_numeric(df['product_id'], errors='coerce').fillna(0).astype(int)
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
