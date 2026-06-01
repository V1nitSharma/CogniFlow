import asyncio
import json
import random
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from backend.data_layer.database.connection import get_db
from backend.data_layer.database.models import Product
from backend.core.realtime.simulation import (
    simulate_purchase, 
    simulate_replenishment, 
    get_live_alerts, 
    add_live_alert
)

router = APIRouter()

# Global subscription list for SSE streaming clients
CLIENTS = []

async def subscribe():
    queue = asyncio.Queue()
    CLIENTS.append(queue)
    return queue

def unsubscribe(queue):
    if queue in CLIENTS:
        CLIENTS.remove(queue)

def broadcast_alert(alert_event: dict):
    """
    Helper function to broadcast an alert immediately to all active SSE streaming clients
    """
    for q in CLIENTS:
        q.put_nowait(alert_event)

@router.get("/alerts")
def get_current_alerts():
    """
    Returns the list of active live notification alerts.
    """
    return {
        "status": "success",
        "count": len(get_live_alerts()),
        "alerts": get_live_alerts()
    }

@router.post("/simulate-sale")
def simulate_sale_endpoint(
    product_id: int = Query(None, description="Product ID to simulate purchase for"),
    quantity: int = Query(None, description="Quantity to purchase"),
    db: Session = Depends(get_db)
):
    """
    Simulates a real-time customer purchase event.
    If product_id is not provided, dynamically selects a random product from the catalog.
    """
    try:
        if product_id is None:
            # Pick a random product from the catalog
            product_ids = [p[0] for p in db.query(Product.product_id).all()]
            if not product_ids:
                raise HTTPException(status_code=400, detail="Catalog is empty. Please load dataset first.")
            product_id = random.choice(product_ids)
            
        res = simulate_purchase(db, product_id, quantity)
        if res.get("status") == "error":
            raise HTTPException(status_code=404, detail=res["message"])
            
        # Broadcast the sale alert event
        broadcast_alert({
            "event": "sale",
            "data": res
        })
        
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/simulate-restock")
def simulate_restock_endpoint(
    product_id: int = Query(None, description="Product ID to replenish stock for"),
    quantity: int = Query(50, description="Quantity to add to inventory"),
    db: Session = Depends(get_db)
):
    """
    Simulates a restocking / inventory replenishment transaction.
    If product_id is not provided, dynamically selects a random product from the catalog.
    """
    try:
        if product_id is None:
            product_ids = [p[0] for p in db.query(Product.product_id).all()]
            if not product_ids:
                raise HTTPException(status_code=400, detail="Catalog is empty.")
            product_id = random.choice(product_ids)
            
        res = simulate_replenishment(db, product_id, quantity)
        if res.get("status") == "error":
            raise HTTPException(status_code=404, detail=res["message"])
            
        # Broadcast replenishment event
        broadcast_alert({
            "event": "restock",
            "data": res
        })
        
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/stream")
async def sse_alerts_stream():
    """
    Server-Sent Events (SSE) endpoint to push real-time transaction events
    and restocking alerts directly to the frontend.
    """
    async def event_generator():
        queue = await subscribe()
        try:
            # Send initial keep-alive
            yield f"data: {json.dumps({'event': 'connected', 'message': 'SSE live stream connected'})}\n\n"
            
            while True:
                # Wait for any broadcast event in the queue
                event_data = await queue.get()
                yield f"data: {json.dumps(event_data)}\n\n"
                queue.task_done()
        except asyncio.CancelledError:
            print("SSE Client disconnected.")
        finally:
            unsubscribe(queue)

    return StreamingResponse(event_generator(), media_type="text/event-stream")

# --- BACKGROUND AUTO-SIMULATION DAEMON ---

AUTO_SIMULATOR_TASK = None
IS_AUTO_SIMULATING = False

async def auto_simulation_loop(db_session_factory):
    global IS_AUTO_SIMULATING
    print("[AUTO SIMULATOR] Background retail simulation loop started!")
    while IS_AUTO_SIMULATING:
        await asyncio.sleep(90) # Tick exactly every 90 seconds to mimic realistic retail store pacing
        db = next(db_session_factory())
        try:
            # 85% chance of purchase, 15% chance of replenishment
            if random.random() < 0.85:
                product_ids = [p[0] for p in db.query(Product.product_id).all()]
                if product_ids:
                    product_id = random.choice(product_ids)
                    res = simulate_purchase(db, product_id)
                    broadcast_alert({
                        "event": "sale",
                        "data": res
                    })
                    print(f"[AUTO SIMULATOR] Sale broadcasted for SKU #{product_id}")
            else:
                product_ids = [p[0] for p in db.query(Product.product_id).all()]
                if product_ids:
                    product_id = random.choice(product_ids)
                    res = simulate_replenishment(db, product_id, 50)
                    broadcast_alert({
                        "event": "restock",
                        "data": res
                    })
                    print(f"[AUTO SIMULATOR] Restock broadcasted for SKU #{product_id}")
        except Exception as e:
            print(f"[AUTO SIMULATOR] Error in simulation loop: {e}")
        finally:
            db.close()

@router.post("/toggle-auto")
async def toggle_auto_simulation(enable: bool):
    global IS_AUTO_SIMULATING, AUTO_SIMULATOR_TASK
    if enable:
        if IS_AUTO_SIMULATING:
            return {"status": "already_running"}
        IS_AUTO_SIMULATING = True
        
        from backend.data_layer.database.connection import SessionLocal
        def db_factory():
            yield SessionLocal()
            
        AUTO_SIMULATOR_TASK = asyncio.create_task(auto_simulation_loop(db_factory))
        return {"status": "started", "auto_simulation": True}
    else:
        IS_AUTO_SIMULATING = False
        if AUTO_SIMULATOR_TASK:
            AUTO_SIMULATOR_TASK.cancel()
            AUTO_SIMULATOR_TASK = None
        return {"status": "stopped", "auto_simulation": False}

@router.get("/status-auto")
def get_auto_simulation_status():
    global IS_AUTO_SIMULATING
    return {
        "is_running": IS_AUTO_SIMULATING
    }
