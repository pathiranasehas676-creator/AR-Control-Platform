"""
V3: Redis Cache Layer
- Instant repeat responses for same place/mode/language
- 24-hour TTL
- Graceful fallback if Redis not running
"""
import os
import sys
import json
from typing import Optional

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")
CACHE_TTL = int(os.getenv("CACHE_TTL_SECONDS", str(60 * 60 * 24)))  # 24h

def _get_redis():
    try:
        import redis
        r = redis.from_url(REDIS_URL, decode_responses=True, socket_timeout=1)
        r.ping()
        return r
    except Exception:
        return None   # Redis unavailable — silently skip caching

def _cache_key(place: str, mode: str, language: str) -> str:
    return f"ar:{place.lower().replace(' ', '_')}:{mode}:{language}"

def get_cached_result(place: str, mode: str, language: str) -> Optional[dict]:
    """Return cached AR result if available. Returns None on miss or Redis down."""
    r = _get_redis()
    if r is None:
        return None
    try:
        data = r.get(_cache_key(place, mode, language))
        if data:
            print(f"[Cache] HIT ⚡ {place}/{mode}/{language}")
            return json.loads(data)
    except Exception as e:
        print(f"[Cache] Read error: {e}")
    return None

def set_cached_result(place: str, mode: str, language: str, result: dict) -> bool:
    """Cache an AR result. Returns True on success."""
    r = _get_redis()
    if r is None:
        return False
    try:
        r.setex(_cache_key(place, mode, language), CACHE_TTL, json.dumps(result))
        print(f"[Cache] SET ✅ {place}/{mode}/{language} (TTL={CACHE_TTL}s)")
        return True
    except Exception as e:
        print(f"[Cache] Write error: {e}")
        return False

def invalidate_cache(place: str, mode: Optional[str] = None, language: Optional[str] = None):
    """Invalidate cache for a place (all modes/languages if not specified)."""
    r = _get_redis()
    if r is None:
        return
    try:
        if mode and language:
            r.delete(_cache_key(place, mode, language))
        else:
            pattern = f"ar:{place.lower().replace(' ', '_')}:*"
            keys    = r.keys(pattern)
            if keys:
                r.delete(*keys)
                print(f"[Cache] Invalidated {len(keys)} keys for {place}")
    except Exception as e:
        print(f"[Cache] Invalidation error: {e}")
