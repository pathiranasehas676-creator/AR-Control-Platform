import os
import sys
import time
import json
import asyncio
from datetime import datetime, timedelta
from typing import Dict, Optional

from fastapi import FastAPI, Form, HTTPException, Depends, BackgroundTasks, status, UploadFile, File, Request, WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.responses import StreamingResponse, JSONResponse
from sqlalchemy.orm import Session
import shutil

# Ar is 1 level up from backend/main.py
current_dir = os.path.dirname(os.path.abspath(__file__))

from backend.database import (
    get_db, User, Job, add_job, get_job, update_job_result,
    update_job_status, load_db, get_latest_completed_job,
    find_cached_job, SessionLocal, AIAsset, get_best_asset,
    save_spatial_anchor, get_spatial_anchors,
    get_all_api_keys, add_api_key, update_api_key, delete_api_key,
    get_api_key_by_name, get_next_active_key, mark_key_exhausted, reset_provider_keys, toggle_api_key_status
)
from backend.orchestrator_v2 import OrchestratorV2
from backend.auth import authenticate_user, create_access_token, get_password_hash, get_current_user
from backend.tasks import run_ar_pipeline
from backend.services.logger import vortex_logger
from backend.schemas import APIKeyCreate, APIKeyResponse
from backend.ws_manager import manager as ws_manager

app = FastAPI(title="Spatial OS — AR Experience Generator V3")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Static files ─────────────────────────────────────────────────────────────
STATIC_DIR = os.path.join(current_dir, "static")
os.makedirs(os.path.join(STATIC_DIR, "models"), exist_ok=True)
os.makedirs(os.path.join(STATIC_DIR, "audio"),  exist_ok=True)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

# ── V2: In-memory rate limiter (requests per user per window) ─────────────────
_rate_store: Dict[str, list] = {}
_RATE_WINDOW = 60  # 1 minute window
_MAX_REQUESTS_PER_WINDOW = 5 # 5 requests per minute

# Global metrics
_total_requests_served = 0
_start_time = time.time()

def _check_rate_limit(user_id: str):
    global _total_requests_served
    _total_requests_served += 1
    
    now = time.time()
    user_requests = _rate_store.get(user_id, [])
    
    # Filter out requests older than the window
    user_requests = [req for req in user_requests if now - req < _RATE_WINDOW]
    
    if len(user_requests) >= _MAX_REQUESTS_PER_WINDOW:
        remaining = int(_RATE_WINDOW - (now - user_requests[0]))
        raise HTTPException(429, f"Rate limit exceeded. Please wait {remaining}s.")
    
    user_requests.append(now)
    _rate_store[user_id] = user_requests
    _rate_store[user_id] = now

# ── V2: Role guard ───────────────────────────────────────────────────────────
def require_admin(current_user: User = Depends(get_current_user)):
    if isinstance(current_user, str):
        return current_user   # user_id string (legacy)
    if hasattr(current_user, "role") and current_user.role != "admin":
        raise HTTPException(403, "Admin access required.")
    return current_user

# ─────────────────────────────────────────────────────────────────────────────
# AUTH ENDPOINTS
# ─────────────────────────────────────────────────────────────────────────────

@app.post("/register")
async def register(
    username: str = Form(...),
    password: str = Form(...),
    db: Session = Depends(get_db)
):
    if db.query(User).filter(User.username == username).first():
        raise HTTPException(400, "Username already registered.")
    new_user = User(
        id=f"user_{int(time.time())}",
        username=username,
        hashed_password=get_password_hash(password)
    )
    db.add(new_user)
    db.commit()
    return {"message": "User created."}

@app.post("/token")
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    user = authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = create_access_token(data={"sub": user.username})
    return {"access_token": token, "token_type": "bearer"}

@app.post("/token/refresh")
async def refresh_token(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """V2: Issue a fresh token without re-login."""
    user = db.query(User).filter(User.id == current_user_id).first()
    if not user:
        raise HTTPException(401, "User not found.")
    new_token = create_access_token(
        data={"sub": user.username},
        expires_delta=timedelta(hours=24)
    )
    return {"access_token": new_token, "token_type": "bearer"}

# ─────────────────────────────────────────────────────────────────────────────
# V2: /generate-live  (User-specific, SSE-streamed)
# ─────────────────────────────────────────────────────────────────────────────

# ── V3: WebSocket Audio & Status Stream ───────────────────────────────────────

@app.websocket("/ws/stream/live")
async def stream_live_websocket(websocket: WebSocket):
    """V3: High-performance direct streaming (Text -> Audio -> Model)."""
    await websocket.accept()
    try:
        data = await websocket.receive_json()
        place = data.get("place")
        mode = data.get("mode", "tourist")
        language = data.get("language", "english")
        
        if not place:
            await websocket.send_json({"error": "Place is required"})
            await websocket.close()
            return

        orchestrator = OrchestratorV2(place, mode, language=language)
        
        async for chunk in orchestrator.run_stream():
            # Send each chunk (text or final result) to the client
            await websocket.send_json(chunk)
            
        await websocket.close()
    except WebSocketDisconnect:
        pass
    except Exception as e:
        vortex_logger.log(f"Live Stream Error: {e}", "ERROR")
        try:
            await websocket.send_json({"error": str(e)})
            await websocket.close()
        except:
            pass

@app.websocket("/ws/ar/{job_id}")
async def ar_websocket_endpoint(websocket: WebSocket, job_id: str):
    """V3: Real-time status + Audio chunk streaming for Unity."""
    await websocket.accept()
    try:
        last_status = None
        while True:
            job = get_job(job_id)
            if not job:
                await websocket.send_json({"status": "not_found"})
                break

            current_status = job["status"]
            if current_status != last_status:
                await websocket.send_json({"status": current_status, "job_id": job_id})
                last_status = current_status

            if current_status == "completed":
                # Send final result metadata
                await websocket.send_json({"status": "completed", "result": job["result"]})

                # Stream audio file in chunks if available
                audio_rel_path = job["result"].get("audio_url", "").replace("/static/", "")
                audio_abs_path = os.path.join(STATIC_DIR, audio_rel_path)

                if os.path.exists(audio_abs_path):
                    await websocket.send_json({"type": "audio_start", "format": "mp3"})
                    with open(audio_abs_path, "rb") as f:
                        while chunk := f.read(16384): # 16KB chunks
                            await websocket.send_bytes(chunk)
                    await websocket.send_json({"type": "audio_end"})
                break

            elif current_status == "failed":
                await websocket.send_json({"status": "failed", "error": job.get("error_msg", "Unknown error")})
                break

            await asyncio.sleep(1) # Poll DB for status
    except WebSocketDisconnect:
        vortex_logger.log(f"WebSocket disconnected for {job_id}", "WS")
    except Exception as e:
        vortex_logger.log(f"WS Error: {e}", "ERROR")
        await websocket.close()


@app.websocket("/ws/live-updates")
async def live_updates_websocket(websocket: WebSocket):
    """
    Global Dashboard Live Feed. All admin dashboard clients connect here.
    Broadcasts are triggered whenever a job is created, updated, or completed.
    """
    await ws_manager.connect(websocket)
    try:
        # Send initial ping to confirm connection
        await ws_manager.send_personal({"type": "connected", "message": "Live feed active"}, websocket)
        # Keep connection alive until client disconnects
        while True:
            await websocket.receive_text()  # wait for any client message (heartbeat/ping)
    except WebSocketDisconnect:
        await ws_manager.disconnect(websocket)
    except Exception:
        await ws_manager.disconnect(websocket)


@app.post("/generate-live")
async def generate_live(
    background_tasks: BackgroundTasks,
    place:            str           = Form(...),
    mode:             str           = Form("tourist"),
    language:         str           = Form("english"),
    device_id:        Optional[str] = Form(None),
    # V4: AR Trigger fields
    trigger_type:     Optional[str]   = Form("none"),
    gps_lat:          Optional[float] = Form(None),
    gps_lon:          Optional[float] = Form(None),
    gps_radius:       Optional[float] = Form(100.0),
    image_marker_id:  Optional[str]   = Form(None),
    current_user_id: str = Depends(get_current_user),
):
    """V4: User-specific live AR generation with trigger system + smart caching."""
    _check_rate_limit(current_user_id)

    # ── Smart cache: return instantly if same place/mode/language done before ──
    cached = find_cached_job(place, mode, language)
    if cached:
        vortex_logger.log(f"Cache hit: {place}/{mode}/{language} ⚡", "CACHE")
        return {
            "job_id":   cached["id"],
            "status":   "completed",
            "cached":   True,
            "result":   cached["result"],
            "stream_url": None,
        }

    job_id = f"job_{int(datetime.utcnow().timestamp() * 1000)}"
    job_data = {
        "id":              job_id,
        "place":           place,
        "mode":            mode,
        "language":        language,
        "status":          "pending",
        "user_id":         current_user_id,
        "device_id":       device_id,
        "trigger_type":    trigger_type or "none",
        "gps_lat":         gps_lat,
        "gps_lon":         gps_lon,
        "gps_radius":      gps_radius,
        "image_marker_id": image_marker_id,
        "created_at":      datetime.utcnow().isoformat(),
    }
    add_job(job_data)
    # ── Broadcast to all dashboard clients in real-time ──
    await ws_manager.broadcast({
        "type": "job_created",
        "job": {
            "id":           job_id,
            "place":        place,
            "mode":         mode,
            "language":     language,
            "status":       "pending",
            "trigger_type": trigger_type or "none",
            "created_at":   job_data["created_at"]
        }
    })

    # ── V3: Execute via Celery (High Priority) ──
    run_ar_pipeline.apply_async(
        args=[job_id, place, mode, language],
        queue="high_priority",
        routing_key="high_priority"
    )

    vortex_logger.log(f"Job {job_id} queued (HIGH): {place}/{mode}/{language}", "QUEUED")

    return {
        "job_id":     job_id,
        "status":     "processing",
        "cached":     False,
        "ws_url":     f"/ws/ar/{job_id}",
    }

@app.get("/stream/{job_id}")
async def stream_job_status(job_id: str):
    """V2: Server-Sent Events — Unity subscribes here to get real-time updates."""
    async def event_generator():
        for _ in range(120):  # max 2 minutes polling
            job = get_job(job_id)
            if not job:
                yield f"data: {json.dumps({'status': 'not_found'})}\n\n"
                break

            payload = {"status": job["status"], "job_id": job_id}
            if job["status"] == "completed":
                payload["result"] = job["result"]
                yield f"data: {json.dumps(payload)}\n\n"
                break
            elif job["status"] == "failed":
                payload["error"] = job.get("error_msg", "Unknown error")
                yield f"data: {json.dumps(payload)}\n\n"
                break
            else:
                yield f"data: {json.dumps(payload)}\n\n"

            await asyncio.sleep(1)

    return StreamingResponse(event_generator(), media_type="text/event-stream")

# ─────────────────────────────────────────────────────────────────────────────
# LEGACY: /generate  (Admin dashboard — kept for backward compat)
# ─────────────────────────────────────────────────────────────────────────────

@app.post("/generate")
async def generate(
    background_tasks: BackgroundTasks,
    place: str = Form(...),
    mode:  str = Form("tourist"),
    current_user_id: str = Depends(get_current_user),
):
    _check_rate_limit(f"admin_{current_user_id}")
    job_id = f"job_{int(datetime.utcnow().timestamp())}"
    add_job({
        "id": job_id, "place": place, "mode": mode, "language": "english",
        "status": "pending", "user_id": current_user_id,
        "created_at": datetime.utcnow().isoformat(),
    })
    # ── V3: Execute via Celery (Default Priority) ──
    run_ar_pipeline.delay(job_id, place, mode, "english")

    _rate_store[f"admin_{current_user_id}"] = time.time()
    return {"job_id": job_id, "status": "processing"}

# ─────────────────────────────────────────────────────────────────────────────
# JOBS / AR
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/job/{job_id}")
async def get_job_status(job_id: str):
    job = get_job(job_id)
    if not job:
        raise HTTPException(404, "Job not found.")
    return job

@app.get("/api/ar/latest")
async def get_latest_ar_scene():
    job = get_latest_completed_job()
    if not job:
        raise HTTPException(404, "No completed AR scenes found.")
    return job

# ─────────────────────────────────────────────────────────────────────────────
# ADMIN ENDPOINTS
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/admin/jobs")
async def list_jobs(current_user_id: str = Depends(require_admin)):
    return load_db().get("jobs", [])

@app.get("/admin/latest-job")
async def get_latest_job():
    """
    Unity Auto-Fetch: Returns the most recent completed AR job.
    Unity client polls this on startup to auto-load the latest scene.
    No auth required so Unity client can call without headers.
    """
    job = get_latest_completed_job()
    if not job:
        raise HTTPException(404, "No completed jobs found.")
    return job

@app.get("/admin/stats/live")
async def get_live_stats(current_user_id: str = Depends(require_admin)):
    """Live stats for dashboard overview panel."""
    db_data = load_db()
    jobs = db_data.get("jobs", [])
    total = len(jobs)
    completed = sum(1 for j in jobs if j.get("status") == "completed")
    processing = sum(1 for j in jobs if j.get("status") in ("pending", "processing"))
    failed = sum(1 for j in jobs if j.get("status") == "failed")
    keys = get_all_api_keys()
    active_keys = sum(1 for k in keys if k.get("status") == "active")
    return {
        "total_jobs": total,
        "completed": completed,
        "processing": processing,
        "failed": failed,
        "active_api_keys": active_keys,
        "total_api_keys": len(keys),
        "ws_clients": len(ws_manager.active_connections),
    }

@app.get("/admin/active-gps-triggers")
async def get_active_gps_triggers():
    """
    Unity GPS Sync: Returns all jobs that have GPS triggers configured.
    Unity GPSController calls this on startup to get server-assigned geofences.
    No auth required (Unity client runs unauthenticated).
    """
    db_data = load_db()
    jobs = db_data.get("jobs", [])
    gps_jobs = [
        {
            "id":           j.get("id"),
            "place":        j.get("place"),
            "mode":         j.get("mode"),
            "trigger_type": j.get("trigger_type"),
            "gps_lat":      j.get("gps_lat"),
            "gps_lon":      j.get("gps_lon"),
            "gps_radius":   j.get("gps_radius", 100),
        }
        for j in jobs
        if j.get("trigger_type") == "gps"
           and j.get("gps_lat") is not None
           and j.get("gps_lon") is not None
    ]
    return gps_jobs

@app.get("/admin/chart-data")
async def get_chart_data(current_user_id: str = Depends(require_admin)):
    """Returns time-series job data for dashboard charts (last 7 days)."""
    from collections import defaultdict
    db_data = load_db()
    jobs = db_data.get("jobs", [])
    
    # Group by day
    by_day: dict = defaultdict(lambda: {"completed": 0, "failed": 0, "pending": 0})
    for j in jobs:
        try:
            day = j.get("created_at", "")[:10]  # YYYY-MM-DD
            status = j.get("status", "pending")
            by_day[day][status if status in ("completed","failed","pending","processing") else "pending"] += 1
        except Exception:
            continue
    
    # Last 7 days sorted
    sorted_days = sorted(by_day.items())[-7:]
    return {
        "labels":    [d[0] for d in sorted_days],
        "completed": [d[1]["completed"] for d in sorted_days],
        "failed":    [d[1]["failed"]    for d in sorted_days],
        "pending":   [d[1]["pending"]   for d in sorted_days],
    }

@app.get("/jobs")
async def list_jobs_alias():
    return load_db().get("jobs", [])

@app.get("/admin/stats")
async def get_stats(db: Session = Depends(get_db)):
    total_jobs   = db.query(Job).count()
    active_jobs  = db.query(Job).filter(Job.status == "processing").count()
    total_users  = db.query(User).count()
    return {
        "total":     total_jobs,
        "active":    active_jobs,
        "completed": max(0, total_jobs - active_jobs),
        "users":     total_users,
    }

@app.get("/admin/assets")
async def list_assets(current_user_id: str = Depends(require_admin)):
    models_dir = os.path.join(STATIC_DIR, "models")
    assets = []
    if os.path.exists(models_dir):
        for f in os.listdir(models_dir):
            if f.endswith((".glb", ".usdz")):
                fp = os.path.join(models_dir, f)
                assets.append({
                    "name": f,
                    "url":  f"/static/models/{f}",
                    "size": os.path.getsize(fp),
                    "created_at": datetime.fromtimestamp(os.path.getctime(fp)).isoformat()
                })
    return assets

@app.post("/admin/assets/upload")
async def upload_asset(
    file: UploadFile = File(...),
    current_user_id: str = Depends(require_admin)
):
    if not file.filename.endswith((".glb", ".usdz")):
        raise HTTPException(400, "Only .glb and .usdz files are supported.")
    models_dir = os.path.join(STATIC_DIR, "models")
    os.makedirs(models_dir, exist_ok=True)
    file_path = os.path.join(models_dir, file.filename)
    with open(file_path, "wb") as buf:
        shutil.copyfileobj(file.file, buf)
    return {"filename": file.filename, "url": f"/static/models/{file.filename}", "status": "success"}

@app.get("/api/ar/assets/{place}")
async def get_assets_for_place(place: str):
    """Retrieve all known assets for a place (curated + generated)."""
    asset_path = get_best_asset(place)
    return {"place": place, "best_asset": asset_path}

@app.post("/api/ar/anchors")
async def save_anchor(data: dict):
    """Save a spatial anchor from Unity."""
    success = save_spatial_anchor(data)
    if not success:
        raise HTTPException(status_code=500, detail="Failed to save anchor")
    return {"status": "ok"}

@app.get("/api/ar/anchors/{place}")
async def get_anchors(place: str):
    """Load all anchors for a specific site."""
    anchors = get_spatial_anchors(place)
    return {"place": place, "anchors": anchors}

@app.get("/admin/users")
async def list_users(current_user_id: str = Depends(require_admin), db: Session = Depends(get_db)):
    users = db.query(User).all()
    return [{"id": u.id, "username": u.username, "role": getattr(u, "role", "admin")} for u in users]

@app.delete("/admin/users/{user_id}")
async def delete_user(
    user_id: str,
    current_user: str = Depends(require_admin),
    db: Session = Depends(get_db)
):
    if user_id == current_user:
        raise HTTPException(400, "Cannot delete your own account.")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found.")
    db.delete(user)
    db.commit()
    return {"status": "success"}

@app.get("/admin/config")
async def get_config(current_user_id: str = Depends(require_admin)):
    config_path = os.path.join(current_dir, "config.json")
    config = {}
    if os.path.exists(config_path):
        with open(config_path) as f:
            config = json.load(f)
    
    # Dynamic Key Rotation Overlay: Prefer DB rotated keys over file/env
    db_openai = get_next_active_key("openai")
    db_eleven = get_next_active_key("elevenlabs")
    
    openai_val = db_openai["key_value"] if db_openai else (config.get("openai_key") or os.getenv("OPENAI_API_KEY", ""))
    eleven_val = db_eleven["key_value"] if db_eleven else (config.get("elevenlabs_key") or os.getenv("ELEVENLABS_API_KEY", ""))
    
    return {
        "openai_key":     openai_val,
        "elevenlabs_key": eleven_val,
        "voice_id":       config.get("voice_id") or os.getenv("ELEVENLABS_VOICE_ID", ""),
        "language":       config.get("language", "english"),
        "ar_quality":     config.get("ar_quality", "high"),
    }

@app.post("/admin/config")
async def update_config(config: dict, current_user_id: str = Depends(require_admin)):
    config_path = os.path.join(current_dir, "config.json")
    with open(config_path, "w") as f:
        json.dump(config, f)
    for k, env_k in [("openai_key", "OPENAI_API_KEY"), ("elevenlabs_key", "ELEVENLABS_API_KEY")]:
        if k in config:
            os.environ[env_k] = config[k]
    vortex_logger.log("Config updated via Dashboard.", "CONFIG")
    return {"status": "success"}

@app.get("/admin/api-keys", response_model=list[APIKeyResponse])
async def list_api_keys(current_user_id: str = Depends(require_admin)):
    keys = get_all_api_keys()
    # Mask key values for security in listing
    for k in keys:
        val = k["key_value"]
        if len(val) > 8:
            k["key_value"] = val[:4] + "*" * (len(val) - 8) + val[-4:]
        else:
            k["key_value"] = "****"
    return keys

@app.post("/admin/api-keys")
async def create_key(data: APIKeyCreate, current_user_id: str = Depends(require_admin)):
    key_id = add_api_key(data.name, data.key_value, data.provider, data.description)
    return {"id": key_id, "status": "success"}

@app.put("/admin/api-keys/{key_id}")
async def update_key(key_id: str, data: APIKeyCreate, current_user_id: str = Depends(require_admin)):
    success = update_api_key(key_id, data.name, data.key_value, data.provider, data.description, data.status)
    if not success:
        raise HTTPException(404, "Key not found")
    return {"status": "success"}

@app.post("/admin/api-keys/{key_id}/toggle")
async def toggle_key(key_id: str, current_user_id: str = Depends(require_admin)):
    new_status = toggle_api_key_status(key_id)
    if not new_status:
        raise HTTPException(404, "Key not found")
    return {"status": "success", "new_status": new_status}

@app.post("/admin/api-keys/reset/{provider}")
async def reset_keys(provider: str, current_user_id: str = Depends(require_admin)):
    reset_provider_keys(provider)
    return {"status": "success"}

@app.delete("/admin/api-keys/{key_id}")
async def delete_key(key_id: str, current_user_id: str = Depends(require_admin)):
    success = delete_api_key(key_id)
    if not success:
        raise HTTPException(404, "Key not found")
    return {"status": "success"}

@app.get("/admin/logs")
async def get_logs(current_user_id: str = Depends(require_admin)):
    return vortex_logger.get_logs()

# ─────────────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=False)
