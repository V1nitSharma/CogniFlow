from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import logging
from backend.api.router import api_router

# Configure Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[logging.StreamHandler()]
)
logger = logging.getLogger(__name__)

app = FastAPI(title="CogniFlow: Agentic Retail Intelligence")

# Enable CORS for React Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include all our future routes (Forecasting, Inventory, etc.)
app.include_router(api_router, prefix="/api")

@app.on_event("startup")
async def startup_event():
    from backend.api.routes.realtime import toggle_auto_simulation
    print("[STARTUP] Initializing automatic background sales simulation...")
    await toggle_auto_simulation(True)

@app.get("/")
async def root():
    return {
        "message": "CogniFlow API is online",
        "status": "Ready",
        "phase": 2
    }