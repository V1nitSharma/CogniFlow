from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.data_layer.database.models import Sales, Product
from backend.core.ml_models.recommendation.gnn_model import GNNManager
import os
import logging

logger = logging.getLogger(__name__)
GNN_MODEL_PATH = "models/gnn_model.pt"

def get_recommendations(db: Session, product_id: int, top_n: int = 3) -> dict:
    """
    Tries GNN-based recommendations first, falls back to SQL date-matching co-occurrence graph simulation, and finally to category popularity.
    """
    strategy = "Popularity Baseline"
    recommended_ids = []
    
    # 1. Attempt Real GNN-based recommendation
    if os.path.exists(GNN_MODEL_PATH):
        try:
            gnn_manager = GNNManager(model_path=GNN_MODEL_PATH)
            recommended_ids = gnn_manager.get_recommendations(product_id, top_n=top_n)
            if recommended_ids:
                strategy = "Graph Neural Network Traversal"
                logger.info(f"GNN successfully computed recommendations for Product {product_id}: {recommended_ids}")
        except Exception as e:
            logger.error(f"Failed to execute GNN recommendation: {e}")
            recommended_ids = []

    # 2. Fallback: Dynamic Simulation of Graph Traversal (Collaborative Filtering / Date-Matching Co-occurrence)
    if not recommended_ids:
        try:
            target_sales = db.query(Sales.date).filter(Sales.product_id == product_id).distinct().limit(20).all()
            if target_sales:
                target_dates = [s[0] for s in target_sales]
                # Find other products bought on these same dates (co-occurrence graph), ensure higher count
                co_bought = db.query(
                    Sales.product_id, func.count(Sales.product_id).label('co_count')
                ).filter(
                    Sales.date.in_(target_dates),
                    Sales.product_id != product_id
                ).group_by(Sales.product_id).having(func.count(Sales.product_id) > 1).order_by(func.count(Sales.product_id).desc()).limit(top_n).all()
                
                if co_bought:
                    recommended_ids = [r[0] for r in co_bought]
                    strategy = "SQL Co-occurrence (Simulated Graph Traversal)"
                    logger.info(f"SQL co-occurrence fallback computed recommendations for Product {product_id}: {recommended_ids}")
        except Exception as e:
            logger.error(f"SQL Co-occurrence Fallback Error: {e}")

    # 3. Fallback: Category Popularity
    if not recommended_ids:
        try:
            target_sale = db.query(Sales).filter(Sales.product_id == product_id).first()
            if target_sale and target_sale.category:
                target_cat = target_sale.category
                popular_in_cat = db.query(
                    Sales.product_id
                ).filter(
                    Sales.category == target_cat,
                    Sales.product_id != product_id
                ).group_by(Sales.product_id).limit(top_n).all()
                recommended_ids = [r[0] for r in popular_in_cat]
                strategy = "Category Popularity"
        except Exception as e:
            logger.error(f"Category Popularity Fallback Error: {e}")

    # 4. Global best sellers fallback
    if len(recommended_ids) < top_n:
        try:
            needed = top_n - len(recommended_ids)
            fallback = db.query(Sales.product_id).filter(Sales.product_id != product_id).limit(needed).all()
            recommended_ids.extend([r[0] for r in fallback])
        except Exception as e:
            logger.error(f"Global Best Sellers Fallback Error: {e}")

    # Map ID list back to full Product objects
    results = []
    if recommended_ids:
        # Cast to integers since DB uses int
        int_ids = []
        for rid in recommended_ids:
            try:
                int_ids.append(int(rid))
            except ValueError:
                pass
                
        products = db.query(Product).filter(Product.product_id.in_(int_ids)).all()
        
        # Order products by the recommended_ids list order
        prod_map = {p.product_id: p for p in products}
        
        for rid in int_ids:
            if rid in prod_map:
                p = prod_map[rid]
                sale_record = db.query(Sales).filter(Sales.product_id == p.product_id).first()
                unit_price = float(sale_record.unit_price) if sale_record and sale_record.unit_price else 10.0
                results.append({
                    "product_id": p.product_id,
                    "product_name": p.product_name,
                    "unit_price": unit_price
                })

    return {"recommendations": results, "strategy": strategy}
