import json
import logging

class CogniCache:
    def __init__(self, ttl_seconds=600):
        """
        Production-grade Redis Cache initialized for scaling across multiple Uvicorn workers.
        Falls back gracefully to a high-performance in-memory local RAM dictionary cache
        if a local Redis server is not running on port 6379.
        """
        self.ttl = ttl_seconds
        self.redis_client = None
        self.memory_cache = {}  # Ultra-fast local memory RAM cache fallback
        try:
            import redis
            client = redis.Redis(host='127.0.0.1', port=6379, db=0, decode_responses=True, socket_connect_timeout=1, socket_timeout=1)
            client.ping()  # Actually test the connection NOW
            self.redis_client = client
            logging.info("Redis cache connected successfully.")
        except Exception as e:
            logging.warning(f"Redis unavailable ({e}). Gracefully fell back to dynamic high-speed In-Memory Local RAM caching.")
            self.redis_client = None

    def get(self, product_id: int):
        """Retrieve pre-computed intelligence gracefully."""
        if not self.redis_client:
            return self.memory_cache.get(product_id)
        try:
            data = self.redis_client.get(f"market_cache:product:{product_id}")
            return json.loads(data) if data else self.memory_cache.get(product_id)
        except Exception:
            return self.memory_cache.get(product_id)

    def set(self, product_id: int, data: dict):
        """Store the intelligence report with native Redis TTL or in RAM fallback."""
        self.memory_cache[product_id] = data
        if not self.redis_client:
            return
        try:
            self.redis_client.setex(f"market_cache:product:{product_id}", self.ttl, json.dumps(data))
        except Exception:
            pass

    def delete(self, product_id: int):
        """Evict pre-computed intelligence from RAM and Redis."""
        if product_id in self.memory_cache:
            del self.memory_cache[product_id]
        if not self.redis_client:
            return
        try:
            self.redis_client.delete(f"market_cache:product:{product_id}")
        except Exception:
            pass

# Unified dependency instance
market_cache = CogniCache()