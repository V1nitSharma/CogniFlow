import pandas as pd
import io
import json
import uuid
import logging
from sqlalchemy.orm import Session
from backend.data_layer.database.models import AgentMemory
from backend.utils.agent_status import agent_state_store
import time

logger = logging.getLogger(__name__)

class DataProfilerAgent:
    def __init__(self, db: Session):
        self.db = db

    def profile_csv(self, file_bytes: bytes) -> dict:
        start_time = time.time()
        agent_state_store.update("DataProfiler", "running")

        try:
            # 1. Detect delimiter and encoding
            detected_enc = "utf-8"
            decoded_str = ""
            for enc in ["utf-8", "latin-1", "cp1252"]:
                try:
                    decoded_str = file_bytes.decode(enc)
                    detected_enc = enc
                    break
                except Exception:
                    continue

            if not decoded_str:
                decoded_str = file_bytes.decode("utf-8", errors="ignore")
                detected_enc = "utf-8"

            lines = decoded_str.splitlines()[:5]
            delims = [",", "\t", ";", "|"]
            delim_counts = {d: 0 for d in delims}
            for line in lines:
                for d in delims:
                    delim_counts[d] += line.count(d)

            detected_delim = max(delim_counts, key=delim_counts.get)
            if delim_counts[detected_delim] == 0:
                detected_delim = ","

            # 2. Read first 1000 rows
            df = pd.read_csv(io.StringIO(decoded_str), sep=detected_delim, nrows=1000)
            df = df.where(pd.notnull(df), None)

            # 3. Decision Signals
            score = 0
            detected_signals = []

            strong_keywords = [
                "order", "product", "quantity", "price", "sale", "revenue",
                "sku", "item", "purchase", "transaction", "basket", "cart",
                "customer", "user_id"
            ]

            instacart_keywords = [
                "order_id", "product_id", "add_to_cart_order",
                "reordered", "aisle_id", "department_id", "order_dow", "order_hour_of_day"
            ]

            cols = [str(c).lower() for c in df.columns]

            # Strong signals detection
            keyword_found = False
            for kw in strong_keywords:
                if any(kw in c for c in cols):
                    score += 2
                    detected_signals.append(f"has '{kw}' keyword in columns")
                    keyword_found = True
                    break

            # Numeric values like prices check
            has_prices = False
            for col in df.columns:
                if pd.api.types.is_numeric_dtype(df[col]):
                    non_null = df[col].dropna()
                    if len(non_null) > 0:
                        if non_null.min() >= 0.01 and non_null.max() <= 9999 and any(kw in str(col).lower() for kw in ["price", "unit", "sale"]):
                            score += 2
                            detected_signals.append("price-range values found in numeric columns")
                            has_prices = True
                            break

            # Date/timestamp columns
            has_date = False
            for col in df.columns:
                col_lower = str(col).lower()
                if "date" in col_lower or "time" in col_lower:
                    score += 2
                    detected_signals.append("date column detected")
                    has_date = True
                    break
                try:
                    if not pd.api.types.is_numeric_dtype(df[col]):
                        sample = df[col].dropna().iloc[:3].astype(str)
                        if any(pd.to_datetime(sample, errors="coerce").notnull()):
                            score += 2
                            detected_signals.append("date values found in columns")
                            has_date = True
                            break
                except:
                    pass

            # Quantity columns
            has_qty = False
            for col in df.columns:
                if pd.api.types.is_integer_dtype(df[col]):
                    non_null = df[col].dropna()
                    if len(non_null) > 0 and non_null.min() >= 0 and non_null.max() <= 10000:
                        if any(kw in str(col).lower() for kw in ["qty", "quant", "sold", "count"]):
                            score += 2
                            detected_signals.append("quantity column detected")
                            has_qty = True
                            break

            # WEAK signals
            if 4 <= len(df.columns) <= 30:
                score += 1
                detected_signals.append("column count between 4 and 30")

            if len(df) > 100:
                score += 1
                detected_signals.append("row count > 100")

            for col in df.columns:
                if "id" in str(col).lower() or "uuid" in str(col).lower():
                    score += 1
                    detected_signals.append("ID-like column detected")
                    break

            # Instacart check
            instacart_count = 0
            for kw in instacart_keywords:
                if kw in cols:
                    instacart_count += 1

            is_instacart = instacart_count >= 3

            # Scoring
            if score >= 5:
                is_sales = True
                confidence = "high"
            elif 3 <= score <= 4:
                is_sales = True
                confidence = "medium"
            elif 1 <= score <= 2:
                is_sales = True
                confidence = "low"
            else:
                is_sales = False
                confidence = "none"

            # Generate column profile
            col_profiles = []
            suggested_mapping = {}
            warnings = []

            for col in df.columns:
                col_type = "string"
                c_min, c_max = None, None

                if pd.api.types.is_numeric_dtype(df[col]):
                    if pd.api.types.is_integer_dtype(df[col]):
                        col_type = "integer"
                    else:
                        col_type = "float"
                    non_null = df[col].dropna()
                    if len(non_null) > 0:
                        c_min = float(non_null.min())
                        c_max = float(non_null.max())
                else:
                    try:
                        sample = df[col].dropna().iloc[:5].astype(str)
                        if any(pd.to_datetime(sample, errors="coerce").notnull()):
                            col_type = "datetime"
                    except:
                        pass

                sample_val = None
                non_null_s = df[col].dropna()
                if len(non_null_s) > 0:
                    sample_val = str(non_null_s.iloc[0])

                null_pct = round(float(df[col].isnull().mean()), 4)
                if null_pct > 0.01:
                    warnings.append(f"Column '{col}' has {round(null_pct * 100, 1)}% nulls — will be filled with category mean")

                col_prof = {
                    "name": str(col),
                    "type": col_type,
                    "sample": sample_val,
                    "null_pct": null_pct
                }
                if c_min is not None: col_prof["min"] = c_min
                if c_max is not None: col_prof["max"] = c_max
                col_profiles.append(col_prof)

            target_fields = {
                "date": ["date", "time", "day", "created", "timestamp"],
                "quantity_sold": ["qty", "quantity", "amount", "sold", "units"],
                "unit_price": ["price", "unit_price", "cost", "value"],
                "category": ["cat", "category", "aisle", "dept", "department"],
                "product_id": ["product_id", "prod_id", "sku", "item_id", "product"]
            }

            for col in df.columns:
                col_lower = str(col).lower()
                for target, keywords in target_fields.items():
                    if any(kw in col_lower for kw in keywords):
                        suggested_mapping[str(col)] = target
                        break

            rec = ""
            if is_sales:
                rec = "This looks like sales data. Suggested column mapping available."
            else:
                rec = "This does not look like sales/retail data."

            profile_res = {
                "is_sales_data": is_sales,
                "confidence": confidence,
                "score": score,
                "is_instacart_format": is_instacart,
                "instacart_warning": "High Instacart Bias" if is_instacart else None,
                "detected_signals": detected_signals,
                "column_profile": col_profiles,
                "row_count": len(df),
                "col_count": len(df.columns),
                "recommendation": rec,
                "suggested_mapping": suggested_mapping,
                "warnings": warnings
            }

            # 4. Save to agent_memory
            duration_ms = int((time.time() - start_time) * 1000)
            agent_state_store.update("DataProfiler", "idle", duration_ms)

            memory_entry = AgentMemory(
                agent_name="DataProfiler",
                run_id=uuid.uuid4(),
                input_summary="CSV File Upload Profiling",
                output_summary=json.dumps(profile_res),
                confidence_score=1.0 if confidence == "high" else (0.75 if confidence == "medium" else 0.5),
                was_correct=True,
                correction_note=f"Profiled CSV file. Score={score}, Instacart={is_instacart}"
            )
            self.db.add(memory_entry)
            self.db.commit()

            return profile_res

        except Exception as e:
            logger.error(f"DataProfiler Agent Error: {e}")
            agent_state_store.update("DataProfiler", "error", error=str(e))
            raise e
