import json
import logging
import os
import time

# Global singleton fallback store for local dev
_mem_cache = {}
_redis_available = None # None = untested, True = connected, False = using dict

class CogniCache:
    def __init__(self, ttl_seconds=600):
        """
        Optimized Cache Layer:
        - Strict 200ms connection timeout for Redis.
        - Module-level persistent fallback to avoid Redis dependency in dev.
        """
        global _redis_available
        self.ttl = ttl_seconds
        self.redis_client = None
        
        # Check connection once at startup
        if _redis_available is None:
            redis_url = os.getenv("REDIS_URL", "redis://localhost:6379/0")
            try:
                import redis
                self.redis_client = redis.from_url(
                    redis_url,
                    decode_responses=True,
                    socket_connect_timeout=0.2,
                    socket_timeout=0.5
                )
                self.redis_client.ping()
                _redis_available = True
                logging.info(f"Redis cache connected successfully at {redis_url}")
            except Exception as e:
                _redis_available = False
                self.redis_client = None
                if "localhost:6379" in redis_url:
                    logging.info(f"Redis unavailable at {redis_url} ({e}). Falling back to memory cache.")
                else:
                    logging.warning(f"Redis unavailable at {redis_url} ({e}). Falling back to memory cache.")
        elif _redis_available is True:
            # Re-initialize if already known to be available
            redis_url = os.getenv("REDIS_URL", "redis://localhost:6379/0")
            try:
                import redis
                self.redis_client = redis.from_url(redis_url, decode_responses=True)
            except ImportError:
                _redis_available = False

    def get(self, key_id: str):
        """Retrieve pre-computed intelligence gracefully."""
        key = f"market_cache:{key_id}"
        
        if _redis_available:
            try:
                data = self.redis_client.get(key)
                return json.loads(data) if data else None
            except Exception:
                pass 
        
        # In-memory retrieval with TTL check
        if key in _mem_cache:
            entry = _mem_cache[key]
            if time.time() < entry['expiry']:
                return entry['data']
            else:
                del _mem_cache[key]
        return None

    def set(self, key_id: str, data: dict, ttl: int = None):
        """Store the intelligence report."""
        key = f"market_cache:{key_id}"
        expiry_ttl = ttl or self.ttl
        
        if _redis_available:
            try:
                self.redis_client.setex(key, expiry_ttl, json.dumps(data))
                return
            except Exception:
                pass
        
        # Memory fallback
        _mem_cache[key] = {
            'data': data,
            'expiry': time.time() + expiry_ttl
        }

    def delete(self, key_id: str):
        key = f"market_cache:{key_id}"
        if _redis_available:
            try:
                self.redis_client.delete(key)
            except Exception:
                pass
        if key in _mem_cache:
            del _mem_cache[key]

# Unified dependency instance
market_cache = CogniCache()