from fastapi import FastAPI
from backend.api.router import api_router

app = FastAPI(title="CogniFlow Retail Intelligence")

# Include all our future routes (Forecasting, Inventory, etc.)
app.include_router(api_router)

@app.get("/")
async def root():
    return {
        "message": "CogniFlow API is online",
        "status": "Ready",
        "phase": 2
    }