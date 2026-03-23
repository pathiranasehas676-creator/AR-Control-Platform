import os
import sys

# Ensure project root is in path
current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(current_dir)
if current_dir not in sys.path: sys.path.append(current_dir)
if parent_dir not in sys.path: sys.path.append(parent_dir)

import httpx
import asyncio
import json
from typing import Optional

# Optional imports
try:
    from services.logger import vortex_logger
except (ImportError, ModuleNotFoundError):
    from backend.services.logger import vortex_logger

try:
    from TTS.api import TTS
    HAS_TTS = True
except ImportError:
    TTS = None
    HAS_TTS = False

class VoiceAgent:
    def __init__(self):
        self.output_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static", "audio")
        os.makedirs(self.output_dir, exist_ok=True)
        self.xi_api_key = os.getenv("ELEVENLABS_API_KEY")
        self.xi_voice_id = os.getenv("ELEVENLABS_VOICE_ID", "21m00Tcm4TlvDq8ikWAM")
        
        self.tts_model = None
        if TTS:
            try:
                self.tts_model = TTS(model_name="tts_models/en/ljspeech/tacotron2-DDC", progress=False)
            except Exception: pass

    async def generate_premium(self, text: str, file_path: str) -> bool:
        xi_api_key = os.getenv("ELEVENLABS_API_KEY")
        xi_voice_id = os.getenv("ELEVENLABS_VOICE_ID", "21m00Tcm4TlvDq8ikWAM")
        if not xi_api_key: return False
        async with httpx.AsyncClient() as client:
            try:
                url = f"https://api.elevenlabs.io/v1/text-to-speech/{xi_voice_id}"
                headers = {"Accept": "audio/mpeg", "Content-Type": "application/json", "xi-api-key": xi_api_key}
                data = {"text": text, "model_id": "eleven_monolingual_v1", "voice_settings": {"stability": 0.5, "similarity_boost": 0.5}}
                response = await client.post(url, json=data, headers=headers)
                if response.status_code == 200:
                    with open(file_path, "wb") as f: f.write(response.content)
                    return True
            except Exception as e:
                print(f"[VoiceAgent] ElevenLabs Error: {e}")
        return False

    def _generate_visemes(self, text: str, output_path: str):
        """Simulates high-fidelity viseme data generation for Unity lip-sync."""
        words = text.split()
        visemes = []
        current_time = 0.0
        
        for word in words:
            # Mock viseme map: [time, viseme_index]
            # In a real system, use Rhubarb or Azure Speech Visemes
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
