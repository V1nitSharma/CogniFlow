import asyncio
from backend.data_layer.database.connection import SessionLocal
from backend.data_layer.database.models import Product, Sales
from backend.core.orchestrator.executor import execute_full_pipeline
from backend.api.router import get_agent_proof
from sqlalchemy import func

db = SessionLocal()
try:
    # 1. Find product with fewer than 10 rows of sales
    product_sales_counts = db.query(Product.product_id, func.count(Sales.id)).outerjoin(Sales, Product.product_id == Sales.product_id).group_by(Product.product_id).all()
    print("--- Sales counts per product: ---")
    print(product_sales_counts)

    target_pid = None
    for pid, count in product_sales_counts:
        if count < 10:
            target_pid = pid
            break

    if not target_pid:
        target_pid = 1

    print(f"--- Running full pipeline on target product ID: {target_pid} ---")
    res = asyncio.run(execute_full_pipeline(db, target_pid))
    print("Pipeline result:", res)

    print("--- Fetching agent proof endpoint response ---")
    proof_res = get_agent_proof(db)
    print(proof_res)

except Exception as e:
    print("Error executing stress test:", e)
finally:
    db.close()
