"""
V3: Pydantic strict request/response schemas + RBAC role definitions.
"""
from __future__ import annotations
from typing import Literal, Optional
from pydantic import BaseModel, field_validator

# ─── Allowed values ───────────────────────────────────────────────────────────
ALLOWED_PLACES = {
    "Sigiriya", "Polonnaruwa", "Kandy",
    "Anuradhapura", "Galle", "Dambulla"
}
AllowedMode     = Literal["tourist", "student", "child"]
AllowedLanguage = Literal["english", "sinhala", "tamil"]

# ─── Requests ─────────────────────────────────────────────────────────────────

class GenerateRequest(BaseModel):
    place:     str
    mode:      AllowedMode     = "tourist"
    language:  AllowedLanguage = "english"
    device_id: Optional[str]  = None

    @field_validator("place")
    @classmethod
    def validate_place(cls, v: str) -> str:
        normalized = v.strip().title()
        if normalized not in ALLOWED_PLACES:
            raise ValueError(
                f"Unknown place '{v}'. Allowed: {', '.join(sorted(ALLOWED_PLACES))}"
            )
        return normalized

class TokenRefreshRequest(BaseModel):
    pass   # Auth provided via header

# ─── Responses ────────────────────────────────────────────────────────────────

class ARSceneResult(BaseModel):
    place:     str
    mode:      str
    language:  str
    story:     str
    audio_url: str
    model_url: str

class GenerateLiveResponse(BaseModel):
    job_id:     str
    status:     str
    cached:     bool
    stream_url: Optional[str] = None
    result:     Optional[ARSceneResult] = None

class JobStatusResponse(BaseModel):
    id:         str
    place:      str
    mode:       str
    language:   str
    status:     str
    cache_key:  Optional[str] = None
    created_at: str
    result:     Optional[dict] = None
    error_msg:  Optional[str] = None

class StatsResponse(BaseModel):
    total:     int
    active:    int
    completed: int
    users:     int

# ─── RBAC roles ───────────────────────────────────────────────────────────────

class UserRole:
    ADMIN  = "admin"   # Full access — create/delete/config
    VIEWER = "viewer"  # Read-only — stats/jobs
    DEVICE = "device"  # Unity app — /generate-live only

# ─── API Key Schemas ────────────────────────────────────────────────────────
class APIKeyCreate(BaseModel):
    name: str
    key_value: str
    description: Optional[str] = None

class APIKeyResponse(BaseModel):
    id: str
    name: str
    key_value: str
    description: Optional[str] = None
    created_at: str
    updated_at: str
