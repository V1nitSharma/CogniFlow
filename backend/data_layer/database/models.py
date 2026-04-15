from sqlalchemy import Column, Integer, Float, String, Date, JSON, DateTime, ForeignKey
from sqlalchemy.sql import func
from .connection import Base

class Sales(Base):
    __tablename__ = "sales"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, index=True)
    date = Column(Date)
    quantity_sold = Column(Integer, default=1)
    unit_price = Column(Float)
    category = Column(String)

class Product(Base):
    __tablename__ = "products"

    product_id = Column(Integer, primary_key=True, index=True)
    product_name = Column(String)
    aisle_id = Column(Integer)
    department_id = Column(Integer)

class ProductFeatures(Base):
    __tablename__ = "features"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, unique=True, index=True)
    avg_daily_sales = Column(Float)
    last_rolling_avg = Column(Float)
    total_revenue = Column(Float)
    metadata_tags = Column(JSON)  # Stores AI insights/trends
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())