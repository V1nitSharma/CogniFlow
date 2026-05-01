from backend.utils.agent_status import agent_state_store
import time

class InventoryAgent:
    def __init__(self):
        self.stock_threshold = 1.0 # 1 unit per day baseline

    def get_decision(self, forecasted_demand: float, historical_avg: float):
        start_time = time.time()
        agent_state_store.update("Inventory", "running")
        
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

        duration_ms = int((time.time() - start_time) * 1000)
        agent_state_store.update("Inventory", "idle", duration_ms)

        return {
            "decision": action,
            "reason": reason,
            "restock_qty": round(forecasted_demand * 7), # Weekly buffer
            "profit_leak": {
                "stockout_risk_value": round(max(0, (forecasted_demand - historical_avg) * 15.0), 2),
                "overstock_loss_value": round(max(0, (historical_avg - forecasted_demand) * 5.0), 2)
            }
        }