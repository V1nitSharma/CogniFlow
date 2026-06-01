from pydantic import BaseModel, Field, ConfigDict
import datetime

class SalesCreate(BaseModel):
    product_id: int
    quantity_sold: int = Field(gt=0, description="Quantity must be greater than zero")
    unit_price: float = Field(ge=0, description="Price cannot be negative")
    category: str
    date: datetime.date = Field(default_factory=datetime.date.today)

    model_config = ConfigDict(from_attributes=True)