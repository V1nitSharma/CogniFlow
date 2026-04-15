from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.data_layer.database.models import Sales

def get_recommendations(db: Session, product_id: int, top_n: int = 3) -> list:
    """
    A simple, fast recommendation engine for the MVP.
    Logic: Finds the top-selling products in the EXACT SAME category as the target product.
    If it cannot find enough, it backfills with the overall global best sellers.
    """
    # 1. Look up the category of the target product
    target_sale = db.query(Sales).filter(Sales.product_id == product_id).first()
    
    recommended_ids = []
    
    # 2. Get top-selling products in that same category
    if target_sale and target_sale.category:
        target_cat = target_sale.category
        
        popular_in_cat = db.query(
            Sales.product_id,
            func.sum(Sales.quantity_sold).label('total_qty')
        ).filter(
            Sales.category == target_cat,
            Sales.product_id != product_id
        ).group_by(
            Sales.product_id
        ).order_by(
            func.sum(Sales.quantity_sold).desc()
        ).limit(top_n).all()
        
        recommended_ids = [r.product_id for r in popular_in_cat]

    # 3. Fallback: If we don't have enough recommendations, get global top sellers
    if len(recommended_ids) < top_n:
        needed = top_n - len(recommended_ids)
        
        query = db.query(
            Sales.product_id,
            func.sum(Sales.quantity_sold).label('total_qty')
        ).filter(Sales.product_id != product_id)
        
        # Exclude IDs we already plan to recommend
        if recommended_ids:
            query = query.filter(~Sales.product_id.in_(recommended_ids))
            
        fallback = query.group_by(
            Sales.product_id
        ).order_by(
            func.sum(Sales.quantity_sold).desc()
        ).limit(needed).all()
        
        recommended_ids.extend([r.product_id for r in fallback])

    return recommended_ids
