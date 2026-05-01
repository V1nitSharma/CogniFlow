import time
import asyncio
import json
from typing import Dict, Any, List
import logging

logger = logging.getLogger(__name__)

class AgentStateStore:
    def __init__(self):
        self.states: Dict[str, Dict[str, Any]] = {
            "Scout": {"status": "idle", "last_run_ms": 0, "error": None},
            "Demand": {"status": "idle", "last_run_ms": 0, "error": None},
            "Inventory": {"status": "idle", "last_run_ms": 0, "error": None},
            "Recommendation": {"status": "idle", "last_run_ms": 0, "error": None},
            "Anomaly": {"status": "idle", "last_run_ms": 0, "error": None},
        }
        self.subscribers: List[Any] = [] # List of WebSocket connections

    def update(self, name: str, status: str, duration_ms: int = 0, error: str = None):
        if name not in self.states:
            self.states[name] = {}
        
        self.states[name].update({
            "status": status,
            "last_run_ms": duration_ms,
            "error": error,
            "updated_at": time.time()
        })
        
        logger.info(f"Agent {name} updated to {status}")
        self.broadcast()

    def broadcast(self):
        """Broadcast state to all connected WebSockets."""
        payload = json.dumps(self.states)
        for ws in self.subscribers:
            try:
                # This assumes an async environment (FastAPI)
                asyncio.create_task(ws.send_text(payload))
            except Exception as e:
                logger.error(f"Failed to broadcast to WS: {e}")

    def get_all(self):
        return self.states

agent_state_store = AgentStateStore()
