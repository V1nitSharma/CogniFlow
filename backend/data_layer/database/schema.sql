-- CogniFlow Database Schema

-- 1. Sales Table (The raw transactional data)
CREATE TABLE IF NOT EXISTS sales (
    id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL,
    order_id INTEGER,
    date DATE,
    day_of_week INTEGER,
    hour_of_day INTEGER,
    days_since_prior NUMERIC(10, 2),
    quantity_sold INTEGER DEFAULT 1,
    unit_price NUMERIC(10, 2),
    category VARCHAR(255)
);

-- 2. Products Table (Optional metadata)
CREATE TABLE IF NOT EXISTS products (
    product_id INTEGER PRIMARY KEY,
    product_name VARCHAR(255),
    aisle_id INTEGER,
    department_id INTEGER
);

-- 3. Features Table (Where the Scout Agent will store precomputed data)
CREATE TABLE IF NOT EXISTS features (
    id SERIAL PRIMARY KEY,
    product_id INTEGER UNIQUE NOT NULL,
    avg_daily_sales NUMERIC(12, 4),
    last_rolling_avg NUMERIC(12, 4),
    total_revenue NUMERIC(15, 2),
    metadata_tags JSONB,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indices for performance (Phase 9 prep)
CREATE INDEX IF NOT EXISTS idx_sales_product_id ON sales(product_id);
CREATE INDEX IF NOT EXISTS idx_sales_order_id ON sales(order_id);
CREATE INDEX IF NOT EXISTS idx_sales_category ON sales(category);
CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(date);
CREATE INDEX IF NOT EXISTS idx_features_product_id ON features(product_id);