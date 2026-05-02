from backend.data_layer.database.connection import SessionLocal
from backend.core.agents.data_profiler_agent import DataProfilerAgent
import json

db = SessionLocal()
try:
    profiler = DataProfilerAgent(db)
    
    for f_name in ["schema_a.csv", "schema_b.csv", "schema_c.csv"]:
        with open(f_name, "rb") as f:
            bytes_data = f.read()
        res = profiler.profile_csv(bytes_data)
        print(f"--- Profiler Result for {f_name} ---")
        print(f"Score: {res['score']}, Confidence: {res['confidence']}, Is Sales: {res['is_sales_data']}, Is Instacart: {res['is_instacart_format']}")
except Exception as e:
    print("Error:", e)
finally:
    db.close()
