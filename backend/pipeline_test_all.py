import asyncio
from backend.data_layer.database.connection import SessionLocal
from backend.core.orchestrator.executor import execute_full_pipeline
from backend.api.router import get_agent_proof

db = SessionLocal()

try:
    for pid in [1001, 2001, 3001]:
        print(f"--- Running pipeline on SKU {pid} ---")
        res = asyncio.run(execute_full_pipeline(db, pid))
        print(f"Pipeline Result for SKU {pid}: {res['status']}")

    print("--- Fetching agent proof endpoint response ---")
    proof_res = get_agent_proof(db)
    print(proof_res)

except Exception as e:
    print("Error:", e)
finally:
    db.close()
