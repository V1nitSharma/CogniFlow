class InventoryAgent:
    def __init__(self):
        self.stock_threshold = 1.0 # 1 unit per day baseline

    def get_decision(self, forecasted_demand: float, historical_avg: float, unit_price: float = 10.0, profit_margin_pct: float = 15.0, current_stock: float = 50.0, granularity: str = 'daily'):
        # 1. Scale the forecasted daily rate depending on the granularity
        if granularity == 'monthly':
            daily_rate = forecasted_demand / 30.0
        elif granularity == 'weekly':
            daily_rate = forecasted_demand / 7.0
        else:
            daily_rate = forecasted_demand
        
        # 2. Dynamic Safety Stock (Buffer Protocol)
        # Consistent with DemandAgent's 20% target inventory parameter
        safety_stock = forecasted_demand * 0.20
        
        # 3. Base Reorder Point / Target Stock Level for the current granularity timeframe
        reorder_point = forecasted_demand * 1.20
        
        # 4. Actionable Delta calculations (Multi-Timeframe replenishment requirements)
        # Bringing stock level to Target Stock Level across daily, weekly, and monthly demands
        daily_immediate = max(0, int(round((daily_rate * 1.20) - current_stock)))
        restock_weekly = max(0, int(round(((daily_rate * 7.0) * 1.20) - current_stock)))
        restock_monthly = max(0, int(round(((daily_rate * 30.0) * 1.20) - current_stock)))

        # Context-Aware Intelligence Matrix (Sensitive Surge/Decline Detection & Stockout Safety)
        if current_stock == 0:
            action = "CRITICAL REORDER / STOCKOUT"
            lead_time = 7
            reason = f"Shelf is empty (0 units)! Immediate replenishment required."
            final_restock = round(reorder_point)
        elif current_stock <= safety_stock:
            action = "REORDER / SAFETY ALERT"
            lead_time = 7
            reason = f"Stock level ({int(current_stock)}) depleted below safety buffer ({int(round(safety_stock))}). Replenishment active."
            final_restock = round(reorder_point)
        elif historical_avg == 0 and forecasted_demand > 0:
            action = "NEW PRODUCT / ALLOCATE INITIAL STOCK"
            reason = f"No historical data. Initializing with {int(round(forecasted_demand))} unit demand forecast."
            final_restock = max(10, round(reorder_point * 1.5))
        elif forecasted_demand > historical_avg * 1.10:
            # Detects any growth above 10% as a Surge
            action = "SURGE / GROWTH ALERT"
            reason = f"Anticipated demand ({int(round(forecasted_demand))}) is trending above historical average ({int(round(historical_avg))}). Increasing safety buffer."
            final_restock = round(reorder_point * 1.15) # Buffer for growth
        elif forecasted_demand < historical_avg * 0.90:
            # Detects any decline below 10% as a Reduction need
            action = "REDUCE / OPTIMIZE STOCK"
            reason = f"Demand is cooling below average ({int(round(historical_avg))}). Reducing restock to prevent overstock loss."
            final_restock = round(reorder_point * 0.85) # Leaner restock
        else:
            # Steady State
            action = "MAINTAIN LEVEL (STABLE)"
            lead_time = 7
            reason = f"Demand following baseline."
            final_restock = round(reorder_point)

        # Dynamic FMCG Profit Leak Calculations
        # 1. Stockout Risk Leak = lost profit margin over a 7-day restocking window
        stockout_vol_diff = max(0.0, forecasted_demand - historical_avg)
        stockout_risk = round(stockout_vol_diff * 7.0 * unit_price * (profit_margin_pct / 100.0), 2)

        # 2. Overstock Carrying Cost Leak = cost of excess inventory over standard 30-day demand
        # (15% per annum holding cost parameter, computed monthly)
        # Based on actual physical stock excess to be highly realistic
        standard_30d = forecasted_demand * 30.0
        excess_stock = max(0.0, current_stock - standard_30d)
        overstock_holding_cost = round((excess_stock * unit_price * 0.15) / 12.0, 2)

        return {
            "decision": action,
            "reason": reason,
            "restock_qty": int(restock_monthly if granularity == 'monthly' else (restock_weekly if granularity == 'weekly' else daily_immediate)),
            "buffer_stock": int(round(safety_stock)),
            "multi_verdict": {
                "daily": int(daily_immediate),
                "weekly": int(restock_weekly),
                "monthly": int(restock_monthly)
            },
            "profit_leak": {
                "stockout_risk_value": stockout_risk,
                "overstock_loss_value": overstock_holding_cost
            }
        }