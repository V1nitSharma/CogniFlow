import math

def sanitize_for_json(data):
    """
    Recursively replaces NaN, Inf, and -Inf with JSON-compliant values (0.0 or None).
    FastAPI and SQLAlchemy's JSON serializers crash on these values.
    """
    if isinstance(data, dict):
        return {k: sanitize_for_json(v) for k, v in data.items()}
    elif isinstance(data, list):
        return [sanitize_for_json(v) for v in data]
    elif isinstance(data, float):
        if math.isnan(data) or math.isinf(data):
            return 0.0
        return data
    else:
        return data
