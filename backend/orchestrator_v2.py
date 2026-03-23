"""
V3: OrchestratorV2 — rewired to use services directly.
No longer depends on legacy agents/ folder or neural_memory.
Uses: text_service, voice_service, model_service, cache.
"""
import os
import sys
import asyncio
import uuid

current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir  = os.path.dirname(current_dir)
if current_dir not in sys.path: sys.path.append(current_dir)
if parent_dir  not in sys.path: sys.path.append(parent_dir)

# Import services and cache
from services.text_service  import generate_story
from services.voice_service import voice_service
from services.model_service import fetch_model
from cache import get_cached_result, set_cached_result

class OrchestratorV2:
    def __init__(self, place: str, mode: str, user_id: str = "default_user", language: str = "english"):
        self.place    = place
        self.mode     = mode
        self.user_id  = user_id
        self.language = language
        self.job_id   = str(uuid.uuid4())

    async def run(self) -> dict:
        # 1. Redis cache check
        cached = get_cached_result(self.place, self.mode, self.language)
        if cached:
            print(f"[OrchestratorV2] Cache hit ⚡ {self.place}/{self.mode}/{self.language}")
            return {**cached, "job_id": self.job_id, "status": "completed", "is_cached": True}

        # 2. Generate text (RAG-grounded)
        text_content = await generate_story(self.place, self.mode, self.language)

        # 3. Generate audio + 3D model in parallel
        voice_task = asyncio.create_task(
            voice_service.generate(text_content, self.job_id, self.mode, self.language)
        )
        model_task = asyncio.create_task(fetch_model(self.place))
        voice_file, model_path = await asyncio.gather(voice_task, model_task)

        # 4. Build result
        result_data = {
            "place":    self.place,
            "mode":     self.mode,
            "language": self.language,
            "story":    text_content,
            "audio_url": f"/static/audio/{voice_file}",
            "model_url": f"/static/{model_path}" if not model_path.startswith("http") else model_path,
        }

        # 5. Cache for next request
        set_cached_result(self.place, self.mode, self.language, result_data)

        return {
            "job_id":    self.job_id,
            "status":    "completed",
            "is_cached": False,
            **result_data,
        }
