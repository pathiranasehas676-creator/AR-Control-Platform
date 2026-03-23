import os
import sys

current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path: sys.path.append(current_dir)

from datetime import datetime
from typing import Any, Dict, List, Optional, Union, Tuple

from sqlalchemy import (
    create_engine, Column, String, DateTime, JSON,
    ForeignKey, Integer, Boolean, Text, Float
)
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship

DB_URL = os.getenv("DATABASE_URL", "sqlite:///./mastermind.db")

# PostgreSQL connect_args differ from SQLite
connect_args = {"check_same_thread": False} if DB_URL.startswith("sqlite") else {}
Base = declarative_base()
engine = create_engine(DB_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# ─── Models ────────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"
    id             = Column(String, primary_key=True, index=True)
    username       = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    role           = Column(String, default="admin")
    created_at     = Column(DateTime, default=datetime.utcnow)
    jobs           = relationship("Job", back_populates="owner")

    def __init__(self, **kwargs: Any):
        super().__init__(**kwargs)

class Job(Base):
    __tablename__ = "jobs"
    id             = Column(String, primary_key=True, index=True)
    place          = Column(String)
    mode           = Column(String)
    language       = Column(String, default="english")   # V2: language field
    status         = Column(String, default="pending")
    cache_key      = Column(String, nullable=True, index=True)  # V2: cache_key
    user_id        = Column(String, ForeignKey("users.id"))
    device_id      = Column(String, nullable=True)              # V2: Unity device ID
    created_at     = Column(DateTime, default=datetime.utcnow)
    updated_at     = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    result         = Column(JSON, nullable=True)
    error_msg      = Column(Text, nullable=True)
    owner          = relationship("User", back_populates="jobs")

    def __init__(self, **kwargs: Any):
        super().__init__(**kwargs)

class CuratedAsset(Base):
    """V2: Admin-verified 3D models for specific places."""
    __tablename__ = "curated_assets"
    id            = Column(Integer, primary_key=True, autoincrement=True)
    place         = Column(String, index=True, nullable=False)
    model_path    = Column(String)
    thumbnail     = Column(String, nullable=True)
    is_verified   = Column(Boolean, default=False)
    uploaded_by   = Column(String, ForeignKey("users.id"))
    created_at    = Column(DateTime, default=datetime.utcnow)

    def __init__(self, **kwargs: Any):
        super().__init__(**kwargs)

class AIAsset(Base):
    """V3: Asset intelligence — tracks quality score and usage per model."""
    __tablename__ = "ai_assets"
    id            = Column(Integer, primary_key=True, autoincrement=True)
    place         = Column(String, index=True, nullable=False)
    model_type    = Column(String, default="sketchfab")  # curated|ai_generated|sketchfab
    model_path    = Column(String, nullable=False)
    quality_score = Column(Float, default=0.5)    # 0.0–1.0
    usage_count   = Column(Integer, default=0)
    last_used     = Column(DateTime, nullable=True)
    created_at    = Column(DateTime, default=datetime.utcnow)

    def __init__(self, **kwargs: Any):
        super().__init__(**kwargs)

class SpatialAnchor(Base):
    """V3: Persistent AR anchors for multi-session experiences."""
    __tablename__ = "spatial_anchors"
    id            = Column(Integer, primary_key=True, autoincrement=True)
    job_id        = Column(String, ForeignKey("jobs.id"), nullable=True)
    place         = Column(String, index=True)
    anchor_id     = Column(String, nullable=False)
    pos_x         = Column(Float)
    pos_y         = Column(Float)
    pos_z         = Column(Float)
    rot_x         = Column(Float)
    rot_y         = Column(Float)
    rot_z         = Column(Float)
    rot_w         = Column(Float)
    created_at    = Column(DateTime, default=datetime.utcnow)

    def __init__(self, **kwargs: Any):
        super().__init__(**kwargs)

class APIKey(Base):
    """V3: Manage system API keys dynamically."""
    __tablename__ = "api_keys"
    id            = Column(String, primary_key=True, index=True)
    name          = Column(String, unique=True, index=True, nullable=False)
    key_value     = Column(String, nullable=False)
    description   = Column(String, nullable=True)
    created_at    = Column(DateTime, default=datetime.utcnow)
    updated_at    = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def __init__(self, **kwargs: Any):
        super().__init__(**kwargs)

# Create all tables
Base.metadata.create_all(bind=engine)

# ─── DB Session ─────────────────────────────────────────────────────────────

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ─── Helper Functions ────────────────────────────────────────────────────────

def _make_cache_key(place: str, mode: str, language: str) -> str:
    return f"{place.lower().replace(' ', '_')}_{mode}_{language}"

def find_cached_job(place: str, mode: str, language: str) -> dict | None:
    """V2: Return existing completed job if cache_key matches — skip AI."""
    db = SessionLocal()
    try:
        key = _make_cache_key(place, mode, language)
        job = (
            db.query(Job)
            .filter(Job.cache_key == key, Job.status == "completed")
            .order_by(Job.created_at.desc())
            .first()
        )
        result = get_job(job.id) if job else None
    finally:
        db.close()
    return result

def add_job(job_data: dict) -> None:
    db = SessionLocal()
    try:
        place    = job_data.get("place", "")
        mode     = job_data.get("mode", "tourist")
        language = job_data.get("language", "english")
        new_job = Job(
            id=job_data["id"],
            place=place,
            mode=mode,
            language=language,
            status=job_data.get("status", "pending"),
            cache_key=_make_cache_key(place, mode, language),
            user_id=job_data.get("user_id", "system"),
            device_id=job_data.get("device_id"),
            created_at=datetime.fromisoformat(job_data["created_at"])
                if isinstance(job_data.get("created_at"), str)
                else datetime.utcnow(),
            result=job_data.get("result"),
        )
        db.add(new_job)
        db.commit()
    finally:
        db.close()

def get_job(job_id: str) -> Optional[Dict[str, Any]]:
    db = SessionLocal()
    try:
        job = db.query(Job).filter(Job.id == job_id).first()
        if not job:
            result = None
        else:
            result = {
                "id":         job.id,
                "place":      job.place,
                "mode":       job.mode,
                "language":   job.language,
                "status":     job.status,
                "cache_key":  job.cache_key,
                "user_id":    job.user_id,
                "created_at": job.created_at.isoformat(),
                "result":     job.result,
                "error_msg":  job.error_msg,
            }
    finally:
        db.close()
    return result

def update_job_result(job_id: str, result: dict) -> None:
    db = SessionLocal()
    try:
        job = db.query(Job).filter(Job.id == job_id).first()
        if job:
            job.result    = result
            job.status    = "completed"
            job.updated_at = datetime.utcnow()
            db.commit()
    finally:
        db.close()

def update_job_status(job_id: str, status: str, error: Optional[str] = None) -> None:
    db = SessionLocal()
    try:
        job = db.query(Job).filter(Job.id == job_id).first()
        if job:
            job.status     = status
            job.updated_at = datetime.utcnow()
            if error: job.error_msg = error
            db.commit()
    finally:
        db.close()

def load_db() -> Dict[str, Any]:
    db = SessionLocal()
    try:
        jobs = db.query(Job).order_by(Job.created_at.desc()).all()
        result = {"jobs": [get_job(j.id) for j in jobs]}
    finally:
        db.close()
    return result

def get_latest_completed_job() -> dict | None:
    db = SessionLocal()
    try:
        job = (
            db.query(Job)
            .filter(Job.status == "completed")
            .order_by(Job.created_at.desc())
            .first()
        )
        result = get_job(job.id) if job else None
    finally:
        db.close()
    return result

def get_best_asset(place: str) -> str | None:
    """V3: Return highest quality+usage asset path for a place."""
    db = SessionLocal()
    try:
        asset = (
            db.query(AIAsset)
            .filter(AIAsset.place.ilike(place))
            .order_by(AIAsset.quality_score.desc(), AIAsset.usage_count.desc())
            .first()
        )
        if asset:
            asset.usage_count += 1
            asset.last_used = datetime.utcnow()
            db.commit()
            result = asset.model_path
        else:
            result = None
    finally:
        db.close()
    return result

def register_asset(place: str, model_path: str, model_type: str = "sketchfab", quality: float = 0.5) -> None:
    """V3: Register a new asset in the ai_assets intelligence table."""
    db = SessionLocal()
    try:
        existing = db.query(AIAsset).filter(
            AIAsset.place.ilike(place), AIAsset.model_path == model_path
        ).first()
        if not existing:
            db.add(AIAsset(
                place=place.title(), model_type=model_type,
                model_path=model_path, quality_score=quality
            ))
            db.commit()
    finally:
        db.close()

def get_curated_model(place: str) -> str | None:
    """V2: Return verified curated model path for a place, or None."""
    db = SessionLocal()
    try:
        asset = (
            db.query(CuratedAsset)
            .filter(
                CuratedAsset.place.ilike(place),
                CuratedAsset.is_verified == True
            )
            .first()
        )
        result = asset.model_path if asset else None
    finally:
        db.close()
    return result

def save_spatial_anchor(anchor_data: dict) -> bool:
    """V3: Store a spatial anchor from Unity."""
    db = SessionLocal()
    try:
        anchor = SpatialAnchor(
            job_id=anchor_data.get("job_id"),
            place=anchor_data.get("place"),
            anchor_id=anchor_data.get("anchor_id"),
            pos_x=anchor_data.get("pos_x"),
            pos_y=anchor_data.get("pos_y"),
            pos_z=anchor_data.get("pos_z"),
            rot_x=anchor_data.get("rot_x"),
            rot_y=anchor_data.get("rot_y"),
            rot_z=anchor_data.get("rot_z"),
            rot_w=anchor_data.get("rot_w")
        )
        db.add(anchor)
        db.commit()
        result = True
    finally:
        db.close()
    return result

def get_spatial_anchors(place: str) -> List[Dict[str, Any]]:
    """V3: Load all anchors for a specific place."""
    db = SessionLocal()
    try:
        anchors = db.query(SpatialAnchor).filter(SpatialAnchor.place.ilike(place)).all()
        result = [
            {
                "anchor_id": a.anchor_id,
                "pos": {"x": a.pos_x, "y": a.pos_y, "z": a.pos_z},
                "rot": {"x": a.rot_x, "y": a.rot_y, "z": a.rot_z, "w": a.rot_w}
            }
            for a in anchors
        ]
    finally:
        db.close()
    return result

# ─── API Key Helpers ─────────────────────────────────────────────────────────

def add_api_key(name: str, value: str, description: str = "") -> str:
    db = SessionLocal()
    try:
        key_id = f"key_{int(datetime.utcnow().timestamp())}"
        new_key = APIKey(
            id=key_id,
            name=name,
            key_value=value,
            description=description
        )
        db.add(new_key)
        db.commit()
        return key_id
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

def get_all_api_keys() -> List[Dict[str, Any]]:
    db = SessionLocal()
    try:
        keys = db.query(APIKey).all()
        return [
            {
                "id": k.id,
                "name": k.name,
                "key_value": k.key_value,
                "description": k.description,
                "created_at": k.created_at.isoformat(),
                "updated_at": k.updated_at.isoformat()
            }
            for k in keys
        ]
    except Exception:
        raise
    finally:
        db.close()

def update_api_key(key_id: str, name: str, value: str, description: str) -> bool:
    db = SessionLocal()
    try:
        key = db.query(APIKey).filter(APIKey.id == key_id).first()
        if key:
            key.name = name
            if value:
                key.key_value = value
            key.description = description
            db.commit()
            return True
        return False
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

def delete_api_key(key_id: str) -> bool:
    db = SessionLocal()
    try:
        key = db.query(APIKey).filter(APIKey.id == key_id).first()
        if key:
            db.delete(key)
            db.commit()
            return True
        return False
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

def get_api_key_by_name(name: str) -> str | None:
    db = SessionLocal()
    try:
        key = db.query(APIKey).filter(APIKey.name == name).first()
        return key.key_value if key else None
    finally:
        db.close()

