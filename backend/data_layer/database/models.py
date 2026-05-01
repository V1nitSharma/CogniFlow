from sqlalchemy import Column, Integer, Float, String, Date, JSON, DateTime, ForeignKey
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
    region = Column(String, nullable=True)

class Product(Base):
    __tablename__ = "products"

    product_id = Column(Integer, primary_key=True, index=True)
    product_name = Column(String)
    aisle_id = Column(Integer)
    department_id = Column(Integer)
    stock_level = Column(Integer, default=0)
    reorder_point = Column(Integer, default=10)
    supplier_id = Column(String, nullable=True)

class ProductFeatures(Base):
    __tablename__ = "features"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.product_id", ondelete="CASCADE", onupdate="CASCADE"), unique=True, index=True)
    avg_daily_sales = Column(Float)
    last_rolling_avg = Column(Float)
    total_revenue = Column(Float)
    metadata_tags = Column(JSON)  # Stores AI insights/trends
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
class ForecastHistory(Base):
    __tablename__ = "forecast_history"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.product_id", ondelete="CASCADE"), index=True)
    forecast_date = Column(Date)
    forecasted_qty = Column(Float)
    actual_qty = Column(Float, nullable=True) # Filled later when actuals arrive
    drift_score = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class SchemaRegistry(Base):
    __tablename__ = "schema_registry"

    id = Column(Integer, primary_key=True, index=True)
    table_name = Column(String, index=True)
    column_name = Column(String) # Physical column in CSV/DB
    mapped_to = Column(String, index=True) # Logical name (e.g., "product_id")
    dtype = Column(String, default="String")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class PipelineRun(Base):
    __tablename__ = "pipeline_runs"

    id = Column(Integer, primary_key=True, index=True)
    pipeline_id = Column(String, index=True) # UUID
    duration_ms = Column(Integer)
    status = Column(String) # "success", "error", "partial"
    error_log = Column(String, nullable=True) # Full traceback if status is "error"
    report = Column(JSON) # Detailed agent-level report
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class ForecastFeedback(Base):
    __tablename__ = "forecast_feedback"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, index=True)
    forecast_date = Column(Date)
    predicted_qty = Column(Float)
    actual_qty = Column(Float)
    mape = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())