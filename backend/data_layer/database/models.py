from sqlalchemy import Column, Integer, Float, String, Date, JSON, DateTime, ForeignKey, Boolean
from sqlalchemy.sql import func
from .connection import Base

class Sales(Base):
    __tablename__ = "sales"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.product_id", ondelete="CASCADE", onupdate="CASCADE"), index=True)
    order_id = Column(Integer, index=True) # Added for GNN (grouping products by order)
    date = Column(Date)
    day_of_week = Column(Integer) # Added for TFT temporal context
    hour_of_day = Column(Integer) # Added for TFT temporal context
    days_since_prior = Column(Float) # Added for TFT temporal context
    quantity_sold = Column(Integer, default=1)
    unit_price = Column(Float)
    category = Column(String)
    
    # New FMCG columns
    discount_pct = Column(Float, default=0.0)
    final_price = Column(Float)
    rating = Column(Float)
    num_reviews = Column(Integer, default=0)
    delivery_time_min = Column(Integer)
    city = Column(String)
    seller = Column(String)
    offer_type = Column(String)
    delivery_status = Column(String)
    stock = Column(Integer, default=0)
    reorder_level = Column(Integer, default=0)
    profit_margin_pct = Column(Float, default=0.0)

class Product(Base):
    __tablename__ = "products"

    product_id = Column(Integer, primary_key=True, index=True)
    product_name = Column(String)
    aisle_id = Column(Integer, nullable=True)
    department_id = Column(Integer, nullable=True)
    
    # New FMCG columns
    category = Column(String)
    brand = Column(String)
    is_organic = Column(Boolean, default=False)
    packaging_type = Column(String)
    weight_g = Column(Integer)
    shelf_life_days = Column(Integer)

class ProductFeatures(Base):
    __tablename__ = "features"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.product_id", ondelete="CASCADE", onupdate="CASCADE"), unique=True, index=True)
    avg_daily_sales = Column(Float)
    last_rolling_avg = Column(Float)
    total_revenue = Column(Float)
    unit_price = Column(Float) # Added for revenue calculations
    metadata_tags = Column(JSON)  # Stores AI insights/trends
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    google_id = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    name = Column(String)
    picture = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())