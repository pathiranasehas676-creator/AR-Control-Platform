from pydantic import BaseModel
from typing import Optional, List, Dict, Any

class Job(BaseModel):
    id: str
    place: str
    mode: str
    status: str
    user_id: Optional[str] = None
    created_at: str
    result: Optional[Dict[str, Any]] = None

class UserQuota(BaseModel):
    user_id: str
    count: int
    last_reset: str
