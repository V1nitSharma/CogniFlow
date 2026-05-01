from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import logging
from backend.api.router import api_router
from backend.utils.agent_status import agent_state_store
from backend.core.security import get_api_key
from fastapi import Depends

import logging
from logging.handlers import RotatingFileHandler

# Configure Logging
log_formatter = logging.Formatter("%(asctime)s [%(levelname)s] %(name)s: %(message)s")
log_file = "cogniflow_system.log"

# Stream Handler (Console)
stream_handler = logging.StreamHandler()
stream_handler.setFormatter(log_formatter)

# File Handler (Persistent)
file_handler = RotatingFileHandler(log_file, maxBytes=10*1024*1024, backupCount=5)
file_handler.setFormatter(log_formatter)

logging.basicConfig(
    level=logging.INFO,
    handlers=[stream_handler, file_handler]
)
logger = logging.getLogger(__name__)

app = FastAPI(title="CogniFlow Retail Intelligence")

import os
from dotenv import load_dotenv

load_dotenv()

ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")

# Enable CORS for React Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS, 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*", "X-API-Key"],
)

# WebSocket for real-time agent status
@app.websocket("/ws/agent-status")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    agent_state_store.subscribers.append(websocket)
    try:
        # Send initial state
        await websocket.send_json(agent_state_store.get_all())
        while True:
            await websocket.receive_text() # Keep alive
    except WebSocketDisconnect:
        agent_state_store.subscribers.remove(websocket)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        if websocket in agent_state_store.subscribers:
            agent_state_store.subscribers.remove(websocket)

@app.get("/api/agent-status")
async def get_agent_status():
    """REST fallback for status polling."""
    return agent_state_store.get_all()

# Include all our future routes with security
app.include_router(api_router, prefix="/api", dependencies=[Depends(get_api_key)])

@app.get("/")
async def root():
    return {
        "message": "CogniFlow API is online",
        "status": "Ready",
        "phase": 2.5
    }