from pydantic import BaseModel, Field, ConfigDict
import datetime

from typing import Optional

class SalesCreate(BaseModel):
    product_id: int
    product_name: Optional[str] = None
    category: str
    price: float = Field(alias="unit_price", ge=0, description="Price cannot be negative", default=0.0)
    quantity_sold: int = Field(gt=0, description="Quantity must be greater than zero", default=1)
    stock_level: Optional[int] = None
    reorder_point: Optional[int] = None
    date: datetime.date = Field(default_factory=datetime.date.today)
    region: Optional[str] = None
    supplier_id: Optional[str] = None

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

class PipelineRequest(BaseModel):
    product_id: int = Field(gt=0)
    granularity: str = Field(pattern="^(daily|weekly|monthly)$", default="daily")

class CSVMapping(BaseModel):
    mapping: dict[str, str]
