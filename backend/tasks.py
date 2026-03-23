"""
V2: Celery Task Queue for AI pipeline.
Keeps backend responsive — heavy AI tasks run in separate workers.

Start worker: celery -A tasks worker --loglevel=info --concurrency=4
Redis required: docker run -d -p 6379:6379 redis
"""
import os
import sys
import asyncio

current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path: sys.path.append(current_dir)

from celery import Celery, Task

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")
celery_app = Celery("ar_tasks", broker=REDIS_URL, backend=REDIS_URL)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    task_track_started=True,
    worker_max_tasks_per_child=50,
    # ─── V3: Priority Queues ────────────────────────────────────────────────
    task_queues={
        "high_priority": {"exchange": "high_priority", "routing_key": "high_priority"},
        "default":        {"exchange": "default", "routing_key": "default"},
    },
    task_default_queue="default",
)

# Moved to top-level to satisfy type checkers
from database import update_job_result, update_job_status
from orchestrator_v2 import OrchestratorV2

@celery_app.task(
    bind=True,
    name="tasks.run_ar_pipeline",
    max_retries=3,
    autoretry_for=(Exception,),
    retry_backoff=True,          # Exponential backoff (1s, 2s, 4s...)
    retry_backoff_max=60,
    retry_jitter=True,
)
def run_ar_pipeline(self, job_id: str, place: str, mode: str, language: str):
    """V3: Heavy AI pipeline with priority & retry support."""

    update_job_status(job_id, "processing")
    try:
        # Wrap the Orchestrator (which handles text/voice/model)
        orchestrator = OrchestratorV2(place, mode, language=language)
        result_data  = asyncio.run(orchestrator.run())

        update_job_result(job_id, result_data)
        return {"status": "completed", "job_id": job_id, "is_cached": result_data.get("is_cached", False)}

    except Exception as exc:
        print(f"[Queue] Task failed for {job_id}: {exc}")
        update_job_status(job_id, "failed", error=str(exc))
        raise
