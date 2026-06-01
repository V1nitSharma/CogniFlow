import pytest
import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.data_layer.database.connection import Base, get_db
from dotenv import load_dotenv

load_dotenv()

# Use the test database created earlier
ORIGINAL_DB_URL = os.getenv("DATABASE_URL")
TEST_DATABASE_URL = ORIGINAL_DB_URL.rsplit('/', 1)[0] + "/cogniflow_test"

engine = create_engine(TEST_DATABASE_URL)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    """Create all tables in the test database once per session."""
    Base.metadata.create_all(bind=engine)
    yield
    # We could drop all tables here, but often we leave them for inspection 
    # unless it's a very clean environment.
    # Base.metadata.drop_all(bind=engine)

@pytest.fixture
def db():
    """Provide a clean database session for each test, rolling back changes."""
    connection = engine.connect()
    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)
    
    yield session
    
    session.close()
    transaction.rollback()
    connection.close()

@pytest.fixture
def client(db):
    """Provide a TestClient with the dependency overridden to use the test DB."""
    def override_get_db():
        try:
            yield db
        finally:
            pass # Session management is handled by the 'db' fixture
            
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
