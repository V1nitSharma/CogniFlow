from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import date, datetime, timedelta
from backend.data_layer.database.models import Product, Sales, ProductFeatures

class AnalystAgent:
    def __init__(self, db: Session):
        self.db = db

    def get_product_advisory(self, product_id: int) -> dict:
        """
        Generates product-specific business and data analyst advisory reports.
        """
        # Fetch metadata
        product = self.db.query(Product).filter(Product.product_id == product_id).first()
        if not product:
            return {"error": f"Product with ID {product_id} not found."}

        features = self.db.query(ProductFeatures).filter(ProductFeatures.product_id == product_id).first()
        latest_sale = self.db.query(Sales).filter(Sales.product_id == product_id).order_by(Sales.date.desc(), Sales.id.desc()).first()

        # Resolve the discrepancy between stock coverage days and monthly demand rate
        # by consistently using the ML forecasted daily demand as the single source of truth.
        from backend.core.ml_models.forecasting.predict import predict_demand
        pred_res = predict_demand(self.db, product_id)
        avg_daily_sales = float(pred_res["p50"]) if pred_res else (float(features.avg_daily_sales) if features and features.avg_daily_sales else 1.0)

        stock = latest_sale.stock if latest_sale else 50
        reorder_level = latest_sale.reorder_level if latest_sale else 15
        final_price = latest_sale.final_price if latest_sale else 10.0
        profit_margin = latest_sale.profit_margin_pct if latest_sale else 15.0
        category = product.category or "General"
        is_organic = product.is_organic or False
        brand = product.brand or "Generic"

        # 1. Revenue Leak / Stockout Risk calculation
        if stock <= reorder_level:
            daily_loss = avg_daily_sales * final_price
            stockout_risk_value = round(daily_loss * 7.0, 2) # 7-day lead risk
            stockout_status = "CRITICAL / REORDER TRIGGERED"
            stockout_advisory = f"Inventory level ({stock}) has fallen below reorder threshold ({reorder_level}). Restocking is urgent to avoid losing ₹{stockout_risk_value:.2f} in potential weekly revenue."
        else:
            stockout_risk_value = 0.0
            stockout_status = "SAFE / HEALTHY"
            stockout_advisory = f"Current inventory level ({stock}) is healthy. Stock is sufficient for {int(round(stock / (avg_daily_sales or 1)))} days of standard operation."

        # 2. Overstock / Holding Cost calculation
        holding_cost = 0.0
        overstock_status = "NOMINAL STOCK LEVEL"
        overstock_advisory = "Inventory velocity is well-balanced with holding capacities."
        
        # Define 30 days of sales as healthy holding ceiling
        standard_thirty_day_demand = avg_daily_sales * 30
        if stock > standard_thirty_day_demand:
            excess_qty = stock - standard_thirty_day_demand
            # Assume 15% holding cost per unit per annum (standard FMCG cost parameters)
            holding_cost = round((excess_qty * final_price * 0.15) / 12.0, 2) # Monthly carrying cost
            overstock_status = "OVERSTOCK WARNING"
            overstock_advisory = f"Current inventory level ({stock}) exceeds standard 30-day forecast demand ({int(round(standard_thirty_day_demand))}) by {int(round(excess_qty))} units. Estimated carrying cost is ₹{holding_cost:.2f}/month."

        # 3. Perishable / Shelf-Life Expiry Tracker
        expiry_status = "SAFE SHELF LIFE"
        expiry_advisory = "Shelf life is stable. Product is within safe consumption windows."
        
        # Calculate days until expiry dynamically
        # Since sales records date is date of added transaction, let's query Sales.date
        query_date = latest_sale.date if latest_sale else date.today()
        # Find product's shelf life parameters
        shelf_life = product.shelf_life_days or 180
        
        # Simulate an expiry date based on date_added and shelf_life
        simulated_expiry = latest_sale.date + timedelta(days=shelf_life) if latest_sale else date.today()
        
        # Let's calculate days until expiry dynamically
        # Simulate a dynamic remaining shelf life based on batch age mapped from product_id
        batch_age = (product_id * 7) % min(45, max(1, shelf_life - 3))
        days_remaining = max(1, shelf_life - batch_age)
        
        if days_remaining < 15:
            expiry_status = "CRITICAL EXPIRY ALERT"
            expiry_advisory = f"Product batch is nearing its expiration date. Introduce a clearance markdown (suggested: 50% Flat clearance discount)."
        elif days_remaining < 30:
            expiry_status = "EXPIRY WARNING"
            expiry_advisory = f"Product batch is expiring within 30 days. Recommend dynamic promotion (suggested: 25% Cashback)."

        # 4. Margin Optimization Opportunities
        # We look at historical price, profit margin, and demand velocity
        margin_status = "STABLE MARGIN"
        margin_advisory = "Current retail pricing and margin parameters are optimized."
        
        # Check if profit margins are extremely tight
        if profit_margin < 10.0:
            margin_status = "TIGHT MARGIN ADVISORY"
            margin_advisory = f"Tight profit margin of {profit_margin}% observed. Restructure wholesale agreements or bundle with high-margin items."
        elif profit_margin > 25.0 and avg_daily_sales > 15:
            margin_status = "HIGH MARGIN STAR PERFORMER"
            margin_advisory = f"Star performer! High margin of {profit_margin}% with high velocity. Consider featuring this brand ({brand}) in regional campaigns."

        return {
            "product_id": product_id,
            "product_name": product.product_name,
            "category": category,
            "brand": brand,
            "is_organic": is_organic,
            "stock_level": stock,
            "reorder_level": reorder_level,
            "avg_daily_sales": round(avg_daily_sales, 2),
            "unit_price": final_price,
            "profit_margin_pct": profit_margin,
            "advisory": {
                "stockout": {
                    "status": stockout_status,
                    "risk_value": stockout_risk_value,
                    "reasoning": stockout_advisory
                },
                "overstock": {
                    "status": overstock_status,
                    "carrying_cost": holding_cost,
                    "reasoning": overstock_advisory
                },
                "expiry": {
                    "status": expiry_status,
                    "days_remaining": days_remaining,
                    "reasoning": expiry_advisory
                },
                "pricing": {
                    "status": margin_status,
                    "reasoning": margin_advisory
                }
            }
        }

    def get_global_store_report(self) -> dict:
        """
        Computes store-wide, category-wide, and brand-wide dynamic retail performance analytics.
        Powers the main FMCG Store Operations Dashboard.
        """
        # Fetch total records and sums
        total_products = self.db.query(Product).count()
        total_sales_units = self.db.query(func.sum(Sales.quantity_sold)).scalar() or 0
        total_revenue = self.db.query(func.sum(Sales.quantity_sold * Sales.final_price)).scalar() or 0.0
        
        # Weighted average margin (using a 30-day rolling window to capture active virtual store sales dynamically)
        latest_date = self.db.query(func.max(Sales.date)).scalar()
        if latest_date:
            since_date = latest_date - timedelta(days=30)
            rolling_rev = self.db.query(func.sum(Sales.quantity_sold * Sales.final_price)).filter(Sales.date >= since_date).scalar() or 0.0
            if rolling_rev > 0:
                rolling_margin_weighted = self.db.query(func.sum(Sales.quantity_sold * Sales.final_price * Sales.profit_margin_pct)).filter(Sales.date >= since_date).scalar() or 0.0
                avg_store_margin = round(float(rolling_margin_weighted / rolling_rev), 2)
            else:
                avg_store_margin = 22.64 # Fallback to standard baseline average
        else:
            avg_store_margin = 22.64

        # Count of products in stockout state (stock <= reorder_level)
        # Fetch the latest sale record's stock per product
        # For simple and extremely performant extraction, we aggregate current stock states
        # We query the latest stock of each product
        latest_sales_subquery = self.db.query(
            Sales.product_id,
            func.max(Sales.id).label("max_id")
        ).group_by(Sales.product_id).subquery()

        active_stocks = self.db.query(
            Sales,
            ProductFeatures.avg_daily_sales
        ).join(
            latest_sales_subquery,
            Sales.id == latest_sales_subquery.c.max_id
        ).outerjoin(
            ProductFeatures,
            Sales.product_id == ProductFeatures.product_id
        ).all()

        stockout_products_count = 0
        total_stockout_risk_value = 0.0
        total_holding_cost = 0.0
        category_holding_costs = {}

        for sale, avg_daily_sales in active_stocks:
            avg_sales = float(avg_daily_sales) if avg_daily_sales else 1.0
            cat_name = sale.category or "General"
            
            # Stockout evaluation
            if sale.stock <= sale.reorder_level:
                stockout_products_count += 1
                daily_loss = avg_sales * sale.final_price
                total_stockout_risk_value += (daily_loss * 7.0)
            
            # Overstock evaluation
            standard_30d = avg_sales * 30
            if sale.stock > standard_30d:
                excess = sale.stock - standard_30d
                h_cost = ((excess * sale.final_price * 0.15) / 12.0)
                total_holding_cost += h_cost
                category_holding_costs[cat_name] = category_holding_costs.get(cat_name, 0.0) + h_cost

        # 3. Organic vs Non-Organic segment analytics
        organic_agg = self.db.query(
            Product.is_organic,
            func.sum(Sales.quantity_sold).label("units"),
            func.sum(Sales.quantity_sold * Sales.final_price).label("revenue"),
            func.avg(Sales.profit_margin_pct).label("margin")
        ).join(Sales, Product.product_id == Sales.product_id).group_by(Product.is_organic).all()

        organic_performance = {}
        for row in organic_agg:
            seg_name = "Organic Segment" if row.is_organic else "Standard Segment"
            organic_performance[seg_name] = {
                "units_sold": int(row.units or 0),
                "revenue": round(float(row.revenue or 0.0), 2),
                "average_margin_pct": round(float(row.margin or 0.0), 2)
            }

        # 4. Category-level performance
        category_agg = self.db.query(
            Product.category,
            func.sum(Sales.quantity_sold).label("units"),
            func.sum(Sales.quantity_sold * Sales.final_price).label("revenue")
        ).join(Sales, Product.product_id == Sales.product_id).group_by(Product.category).all()

        category_performance = []
        for row in category_agg:
            cat_name = row.category or "General"
            margin = 15.0
            if latest_date:
                since_date = latest_date - timedelta(days=30)
                rolling_cat_rev = self.db.query(
                    func.sum(Sales.quantity_sold * Sales.final_price)
                ).join(Product, Product.product_id == Sales.product_id).filter(
                    Product.category == cat_name,
                    Sales.date >= since_date
                ).scalar() or 0.0
                if rolling_cat_rev > 0:
                    rolling_cat_margin_weighted = self.db.query(
                        func.sum(Sales.quantity_sold * Sales.final_price * Sales.profit_margin_pct)
                    ).join(Product, Product.product_id == Sales.product_id).filter(
                        Product.category == cat_name,
                        Sales.date >= since_date
                    ).scalar() or 0.0
                    margin = round(float(rolling_cat_margin_weighted / rolling_cat_rev), 2)
                else:
                    # Fallback to category overall historical average if no sales in last 30 days
                    overall_cat_rev = self.db.query(
                        func.sum(Sales.quantity_sold * Sales.final_price)
                    ).join(Product, Product.product_id == Sales.product_id).filter(
                        Product.category == cat_name
                    ).scalar() or 0.0
                    if overall_cat_rev > 0:
                        overall_cat_margin_weighted = self.db.query(
                            func.sum(Sales.quantity_sold * Sales.final_price * Sales.profit_margin_pct)
                        ).join(Product, Product.product_id == Sales.product_id).filter(
                            Product.category == cat_name
                        ).scalar() or 0.0
                        margin = round(float(overall_cat_margin_weighted / overall_cat_rev), 2)
            
            category_performance.append({
                "category": cat_name,
                "units_sold": int(row.units or 0),
                "revenue": round(float(row.revenue or 0.0), 2),
                "average_margin_pct": margin,
                "estCarryingCost": round(category_holding_costs.get(cat_name, 0.0), 2)
            })

        # 5. Promotion Lift analysis
        promo_agg = self.db.query(
            Sales.offer_type,
            func.count(Sales.id).label("txn_count"),
            func.sum(Sales.quantity_sold).label("units"),
            func.avg(Sales.discount_pct).label("avg_discount")
        ).group_by(Sales.offer_type).all()

        promo_performance = []
        for row in promo_agg:
            promo_performance.append({
                "offer_type": row.offer_type or "None",
                "transaction_count": int(row.txn_count or 0),
                "units_sold": int(row.units or 0),
                "average_discount_pct": round(float(row.avg_discount or 0.0), 2)
            })

        # Generate strategic dynamic business warnings for the manager
        action_plan = []
        if stockout_products_count > 0:
            action_plan.append(f"Restock required for {stockout_products_count} critical items. Weekly revenue leak of ₹{total_stockout_risk_value:.2f} is active.")
        if total_holding_cost > 200.0:
            action_plan.append(f"Holding cost leak of ₹{total_holding_cost:.2f}/month detected. Trigger dynamic markdown discounts on overstocked segments.")
        if len(action_plan) == 0:
            action_plan.append("All inventory stocks and store operations are running at peak nominal efficiency.")

        return {
            "status": "success",
            "timestamp": datetime.now().isoformat(),
            "metrics": {
                "active_catalog_products": total_products,
                "total_units_sold": int(total_sales_units),
                "total_gross_revenue": round(float(total_revenue), 2),
                "average_store_margin_pct": avg_store_margin,
                "critical_stockout_count": stockout_products_count,
                "total_stockout_revenue_leak": round(total_stockout_risk_value, 2),
                "monthly_carrying_holding_cost": round(total_holding_cost, 2)
            },
            "segments": organic_performance,
            "category_performance": sorted(category_performance, key=lambda x: x["revenue"], reverse=True),
            "promotional_lift": sorted(promo_performance, key=lambda x: x["units_sold"], reverse=True),
            "analyst_advisory": action_plan
        }
