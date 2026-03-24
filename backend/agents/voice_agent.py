import os
import sys

import httpx
import asyncio
import json
from typing import Optional

from backend.database import get_next_active_key, mark_key_exhausted
from backend.services.logger import vortex_logger

try:
    import rust_core
    HAS_RUST = True
except ImportError:
    HAS_RUST = False

# Ar is 2 levels up from backend/agents
root_path = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Coqui TTS is removed as it is incompatible with Python 3.13
TTS = None
HAS_TTS = False

class VoiceAgent:
    def __init__(self):
        self.output_dir = os.path.join(root_path, "static", "audio")
        os.makedirs(self.output_dir, exist_ok=True)
        self.xi_api_key = os.getenv("ELEVENLABS_API_KEY")
        self.xi_voice_id = os.getenv("ELEVENLABS_VOICE_ID", "21m00Tcm4TlvDq8ikWAM")
        
        self.tts_model = None

    async def generate_premium(self, text: str, file_path: str) -> bool:
        # Attempt rotation up to 3 times
        for _ in range(3):
            db_key = get_next_active_key("elevenlabs")
            current_key = db_key["key_value"] if db_key else os.getenv("ELEVENLABS_API_KEY")
            xi_voice_id = os.getenv("ELEVENLABS_VOICE_ID", "21m00Tcm4TlvDq8ikWAM")
            
            if not current_key:
                return False
                
            async with httpx.AsyncClient() as client:
                try:
                    url = f"https://api.elevenlabs.io/v1/text-to-speech/{xi_voice_id}"
                    headers = {
                        "Accept": "audio/mpeg", 
                        "Content-Type": "application/json", 
                        "xi-api-key": current_key
                    }
                    data = {
                        "text": text, 
                        "model_id": "eleven_monolingual_v1", 
                        "voice_settings": {"stability": 0.5, "similarity_boost": 0.5}
                    }
                    response = await client.post(url, json=data, headers=headers)
                    
                    if response.status_code == 200:
                        with open(file_path, "wb") as f: 
                            f.write(response.content)
                        return True
                    
                    # Handle rate limits or quota exhaustion
                    if response.status_code == 429 or "quota" in response.text.lower():
                        print(f"[VoiceAgent] ElevenLabs Key {db_key['name'] if db_key else 'ENV'} exhausted. Rotating...")
                        if db_key:
                            mark_key_exhausted(db_key["id"])
                        continue # Try next key
                    else:
                        print(f"[VoiceAgent] ElevenLabs non-retryable error: {response.status_code} - {response.text}")
                        return False
                        
                except Exception as e:
                    print(f"[VoiceAgent] ElevenLabs exception: {e}")
                    return False
        return False

    def _generate_visemes(self, text: str, output_path: str):
        """Generates viseme data for Unity lip-sync. Uses Rust for high performance if available."""
        if HAS_RUST:
            try:
                # Use high-performance Rust implementation
                visemes_json = rust_core.generate_visemes_rust(text)
                with open(output_path, "w") as f:
                    f.write(f'{{"visemes": {visemes_json}}}')
                return
            except Exception as e:
                print(f"[VoiceAgent] Rust viseme generation failed: {e}")

        # Fallback to Python mock logic
        words = text.split()
        visemes = []
        current_time = 0.0
        for word in words:
            duration = len(word) * 0.1
            visemes.append({"time": current_time, "value": "A"}) 
            visemes.append({"time": current_time + (duration/2), "value": "O"})
            current_time += duration
            
        with open(output_path, "w") as f:
            json.dump({"visemes": visemes}, f)

    async def generate(self, text: str, job_id: str) -> str:
        vortex_logger.log(f"Voice Synthesis & Viseme Sync started for Job {job_id}", "AI_VOICE")
        filename = f"audio_{job_id}.mp3"
        file_path = os.path.join(self.output_dir, filename)
        viseme_file = f"audio_{job_id}_visemes.json"
        viseme_path = os.path.join(self.output_dir, viseme_file)

        # Generate visemes in parallel
        self._generate_visemes(text, viseme_path)

        if await self.generate_premium(text, file_path):
            return filename

        # Fallback
        filename_wav = f"audio_{job_id}.wav"
        file_path_wav = os.path.join(self.output_dir, filename_wav)
        
        # Local variable assignment ensures type safety for strict linters
        tts = self.tts_model
        if tts is not None:
            try:
                await asyncio.to_thread(tts.tts_to_file, text=text, file_path=file_path_wav)
                return filename_wav
            except Exception: pass
        
        return "default_narration.wav"

voice_agent = VoiceAgent()
