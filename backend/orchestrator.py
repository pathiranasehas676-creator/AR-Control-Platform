import asyncio
from typing import Dict, Any
from .services.text_service import text_service
from .services.voice_service import voice_service
from .services.model_service import model_service
from .database import update_job_status

class AIOrchestrator:
    def __init__(self):
        self.api_keys = ["KEY_A", "KEY_B", "KEY_C"]
        self.current_key_index = 0

    def rotate_key(self):
        self.current_key_index = (self.current_key_index + 1) % len(self.api_keys)
        print(f"[Orchestrator] Rotated to API key index {self.current_key_index}")

    async def run_mastermind_flow(self, job_id: str, place: str, mode: str = "tourist") -> Dict[str, Any]:
        """
        The Core AI Pipeline (Mastermind Flow):
        1. Generate Text (Wait for completion)
        2. Generate Voice + 3D Model in Parallel
        """
        print(f"--- [Mastermind] Starting Flow for {job_id}: {place} ({mode}) ---")
        
        try:
            # Step 1: Text Generation (Sequential - needed for Voice)
            description = await text_service.generate(place, mode)
            print(f"[Orchestrator] Text generated for {job_id}")

            # Step 2: Voice and Model Generation in Parallel
            voice_task = asyncio.create_task(voice_service.generate(description, job_id))
            model_task = asyncio.create_task(model_service.generate(place))
            
            audio_filename, model_path = await asyncio.gather(voice_task, model_task)
            
            print(f"[Orchestrator] Parallel tasks completed for {job_id}")

            return {
                "text": description,
                "audioUrl": f"/static/audio/{audio_filename}",
                "modelUrl": f"/static/{model_path}",
                "status": "completed"
            }
        except Exception as e:
            print(f"[Orchestrator] Error in flow: {e}")
            self.rotate_key()
            return {
                "status": "failed",
                "error": str(e)
            }

orchestrator = AIOrchestrator()
