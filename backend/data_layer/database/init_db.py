from backend.data_layer.database.connection import engine, Base
from backend.data_layer.database.models import Sales

def init_db():
    print("Creating tables in PostgreSQL...")
    Base.metadata.create_all(bind=engine)
    print("Tables created successfully!")

if __name__ == "__main__":
    init_db()