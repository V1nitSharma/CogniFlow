from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional

class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://postgres:cogniflow_mp@localhost:5432/cogniflow"
    PORT: int = 8000
    DEBUG: bool = True
    
    # ML Model Paths
    XGB_MODEL_PATH: str = "backend/core/ml_models/forecasting/model.joblib"
    TFT_CHECKPOINT_PATH: str = "models/tft_model.ckpt"
    
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
