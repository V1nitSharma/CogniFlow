import time

class CogniCache:
    def __init__(self, ttl_seconds=600):
        """
        ttl_seconds: How long (in seconds) the data stays 'fresh'.
        Default is 10 minutes.
        """
        self.store = {}
        self.ttl = ttl_seconds

    def get(self, product_id: int):
        """Retrieve data if it exists and hasn't expired."""
        if product_id in self.store:
            data, timestamp = self.store[product_id]
            # Check if the time elapsed is less than the TTL
            if time.time() - timestamp < self.ttl:
                return data
            else:
                # Remove expired data from memory
                del self.store[product_id]
        return None

    def set(self, product_id: int, data: dict):
        """Store the intelligence report with a current timestamp."""
        self.store[product_id] = (data, time.time())

# We create one global instance to use across the whole app
market_cache = CogniCache()