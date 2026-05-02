from backend.data_layer.database.connection import engine
from sqlalchemy import text
from backend.data_layer.database.models import Base

with engine.connect() as conn:
    conn.execute(text('DROP TABLE IF EXISTS forecast_feedback CASCADE'))
    conn.commit()

Base.metadata.create_all(engine)
print('Table forecast_feedback dropped and recreated successfully.')
