from pydantic import BaseModel, Field
import datetime

class SalesCreate(BaseModel):
    product_id: int
    quantity_sold: int
    unit_price: float
    category: str
    date: datetime.date = Field(default_factory=datetime.date.today)

    class Config:
        from_attributes = True