"""
V3: Pydantic strict request/response schemas + RBAC role definitions.
"""
from __future__ import annotations
import os
import sys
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
    place:            str
    mode:             AllowedMode     = "tourist"
    language:         AllowedLanguage = "english"
    device_id:        Optional[str]   = None
    # V4: AR Trigger fields
    trigger_type:     Optional[str]   = "none"   # none | gps | image
    gps_lat:          Optional[float] = None
    gps_lon:          Optional[float] = None
    gps_radius:       Optional[float] = 100.0
    image_marker_id:  Optional[str]   = None

    @field_validator("place")
    @classmethod
    def validate_place(cls, v: str) -> str:
        normalized = v.strip().title()
        if normalized not in ALLOWED_PLACES:
            raise ValueError(
                f"Unknown place '{v}'. Allowed: {', '.join(sorted(ALLOWED_PLACES))}"
            )
        return normalized

    @field_validator("trigger_type")
    @classmethod
    def validate_trigger_type(cls, v: str) -> str:
        allowed = {"none", "gps", "image"}
        if v not in allowed:
            raise ValueError(f"trigger_type must be one of: {allowed}")
        return v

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
    id:               str
    place:            str
    mode:             str
    language:         str
    status:           str
    cache_key:        Optional[str]   = None
    created_at:       str
    result:           Optional[dict]  = None
    error_msg:        Optional[str]   = None
    # V4: AR Trigger fields
    trigger_type:     Optional[str]   = "none"
    gps_lat:          Optional[float] = None
    gps_lon:          Optional[float] = None
    gps_radius:       Optional[float] = 100.0
    image_marker_id:  Optional[str]   = None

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
    provider: str = "openai"
    description: Optional[str] = None
    status: Optional[str] = "active"

class APIKeyResponse(BaseModel):
    id: str
    name: str
    provider: str
    key_value: str
    status: str
    description: Optional[str]
    last_used: Optional[str] = None
    exhausted_at: Optional[str] = None
    created_at: str
    updated_at: str
