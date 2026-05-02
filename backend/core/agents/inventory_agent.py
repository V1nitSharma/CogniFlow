from backend.utils.agent_status import agent_state_store
import time
from sqlalchemy.orm import Session

class InventoryAgent:
    def __init__(self):
        self.stock_threshold = 1.0 # 1 unit per day baseline

    def get_decision(self, forecasted_demand: float, historical_avg: float, run_id=None, db: Session = None):
        start_time = time.time()
        agent_state_store.update("Inventory", "running")
        
        adjusted = False
        import json
        import uuid
        from backend.data_layer.database.models import AgentMemory, AgentMessage

        if db:
            msg = db.query(AgentMessage).filter(
                AgentMessage.from_agent == "Demand",
                AgentMessage.to_agent == "Inventory"
            ).order_by(AgentMessage.created_at.desc()).first()
            if msg and msg.payload:
                confidence = msg.payload.get("confidence", 1.0)
                if confidence < 0.75:
                    adjusted = True

        # Context-Aware Intelligence Matrix
        if historical_avg == 0 and forecasted_demand > 0:
            action = "NEW PRODUCT / ALLOCATE INITIAL STOCK"
            reason = f"No historical data available but forecast indicates demand of {forecasted_demand}. Allocating initial stock."
        elif forecasted_demand > historical_avg * 1.5 and historical_avg > 0:
            action = "INCREASE STOCK (SURGE ALERT)"
            reason = f"Forecasted demand ({forecasted_demand}) is significantly higher than historical average ({historical_avg}). Expecting a surge!"
        elif forecasted_demand < historical_avg * 0.5 and historical_avg > 0:
            action = "REDUCE STOCK / DISCOUNT"
            reason = f"Demand is dropping below average ({historical_avg}). Avoid overstocking."
        else:
            action = "MAINTAIN LEVEL (NORMAL)"
            reason = "Demand is following normal historical baselines."

        base_restock_qty = round(forecasted_demand * 7)
        if adjusted:
            restock_qty = round(base_restock_qty * 1.2)
            reason += f" (Safety stock boosted by 20% due to low forecast confidence < 0.75)"
        else:
            restock_qty = base_restock_qty

        duration_ms = int((time.time() - start_time) * 1000)
        agent_state_store.update("Inventory", "idle", duration_ms)

        if db:
            run_id_val = uuid.UUID(run_id) if isinstance(run_id, str) else (run_id if run_id else uuid.uuid4())
            memory_entry = AgentMemory(
                agent_name="Inventory",
                run_id=run_id_val,
                input_summary=json.dumps({"forecasted_demand": forecasted_demand, "historical_avg": historical_avg}),
                output_summary=json.dumps({"decision": action, "restock_qty": restock_qty, "adjusted": adjusted}),
                confidence_score=1.0,
                was_correct=True,
                correction_note=f"Inventory decision calculated. Adjusted safety stock: {adjusted}"
            )
            db.add(memory_entry)
            db.commit()

        return {
            "decision": action,
            "reason": reason,
            "restock_qty": restock_qty,
            "profit_leak": {
                "stockout_risk_value": round(max(0, (forecasted_demand - historical_avg) * 15.0), 2),
                "overstock_loss_value": round(max(0, (historical_avg - forecasted_demand) * 5.0), 2)
            }
        }