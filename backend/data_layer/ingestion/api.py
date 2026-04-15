from sqlalchemy.orm import Session
from backend.data_layer.database.models import Sales
from datetime import date

def ingest_sale_record(db: Session, data: dict):
    new_sale = Sales(
        product_id=data['product_id'],
        date=data.get('date', date.today()),
        quantity_sold=data['quantity_sold'],
        unit_price=data['unit_price'],
        category=data['category']
    )
    db.add(new_sale)
    db.commit()
    db.refresh(new_sale)
    return new_sale