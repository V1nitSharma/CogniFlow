class InventoryAgent:
    def __init__(self):
        self.stock_threshold = 1.0 # 1 unit per day baseline

    def get_decision(self, forecasted_demand: float):
        if forecasted_demand > 1.5:
            action = "INCREASE STOCK"
            reason = "Forecast indicates high upcoming demand."
        elif forecasted_demand < 0.5:
            action = "REDUCE STOCK / DISCOUNT"
            reason = "Low demand expected; avoid overstocking."
        else:
            action = "MAINTAIN LEVEL"
            reason = "Demand is stable."

        return {
            "decision": action,
            "reason": reason,
            "restock_qty": round(forecasted_demand * 7) # Weekly buffer
        }