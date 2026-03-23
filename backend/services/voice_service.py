"""
V3: Emotion-Based + Language-Switching Voice Service (Python 3.13 compatible)
- Mode → voice emotion profile (ElevenLabs settings)
- Language → multi-language TTS support
- Priority: ElevenLabs → gTTS (Google) → pyttsx3 (offline) → placeholder
"""
import os
import sys
import asyncio
import requests

root_path = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if root_path not in sys.path:
    sys.path.append(root_path)

# gTTS — Google Text-to-Speech (free, needs internet, Python 3.13 OK)
try:
    from gtts import gTTS as GoogleTTS
except ImportError:
    GoogleTTS = None

# pyttsx3 — Offline TTS (pure Python, Python 3.13 OK)
try:
    import pyttsx3
except ImportError:
    pyttsx3 = None


# ─── V2: Emotion profiles per mode ──────────────────────────────────────────
VOICE_PROFILES = {
    "tourist":    {
        "style": "storytelling",
        "stability": 0.45,
        "similarity": 0.75,
        "speed": 1.0,
        "xi_voice_id": os.getenv("ELEVENLABS_VOICE_TOURIST", "21m00Tcm4TlvDq8ikWAM"),  # Rachel
    },
    "student":    {
        "style": "educational",
        "stability": 0.65,
        "similarity": 0.80,
        "speed": 0.88,
        "xi_voice_id": os.getenv("ELEVENLABS_VOICE_STUDENT", "AZnzlk1XvdvUeBnXmlld"),  # Domi
    },
    "child":      {
        "style": "enthusiastic",
        "stability": 0.35,
        "similarity": 0.70,
        "speed": 0.92,
        "xi_voice_id": os.getenv("ELEVENLABS_VOICE_CHILD", "EXAVITQu4vr4xnSDxMaL"),   # Bella
    },
}

# ─── V2: Language → gTTS lang code ──────────────────────────────────────────
LANGUAGE_GTTS_CODE = {
    "english": "en",
    "sinhala": "si",
    "tamil":   "ta",
}

class VoiceService:
    def __init__(self):
        self.output_dir = os.path.join(root_path, "static", "audio")
        os.makedirs(self.output_dir, exist_ok=True)
        self.xi_api_key = os.getenv("ELEVENLABS_API_KEY", "")

    async def _elevenlabs(self, text: str, file_path: str, profile: dict) -> bool:
        if not self.xi_api_key:
            return False
        try:
            url = f"https://api.elevenlabs.io/v1/text-to-speech/{profile['xi_voice_id']}"
            headers = {
                "Accept":       "audio/mpeg",
                "Content-Type": "application/json",
                "xi-api-key":   self.xi_api_key,
            }
            payload = {
                "text":       text,
                "model_id":   "eleven_monolingual_v1",
                "voice_settings": {
                    "stability":        profile["stability"],
                    "similarity_boost": profile["similarity"],
                },
            }
            response = await asyncio.to_thread(requests.post, url, json=payload, headers=headers)
            if response.status_code == 200:
                with open(file_path, "wb") as f:
                    f.write(response.content)
                return True
        except Exception as e:
            print(f"[VoiceService] ElevenLabs error: {e}")
        return False

    async def generate(self, text: str, job_id: str, mode: str = "tourist", language: str = "english") -> str:
        profile   = VOICE_PROFILES.get(mode, VOICE_PROFILES["tourist"])
        filename  = f"audio_{job_id}.mp3"
        filepath  = os.path.join(self.output_dir, filename)

        # 1. ElevenLabs (premium)
        if await self._elevenlabs(text, filepath, profile):
            print(f"[VoiceService] ElevenLabs ✅ ({mode}/{language})")
            return filename

        # 2. gTTS (Google TTS — free, needs internet)
        if GoogleTTS is not None:
            try:
                lang_code = LANGUAGE_GTTS_CODE.get(language, "en")
                mp3_name  = f"audio_{job_id}.mp3"
                mp3_path  = os.path.join(self.output_dir, mp3_name)
                def _run_gtts():
                    tts = GoogleTTS(text=text, lang=lang_code, slow=False)
                    tts.save(mp3_path)
                await asyncio.to_thread(_run_gtts)
                print(f"[VoiceService] gTTS ✅ ({language})")
                return mp3_name
            except Exception as e:
                print(f"[VoiceService] gTTS error: {e}")

        # 3. pyttsx3 (offline, no internet needed)
        if pyttsx3 is not None:
            try:
                wav_name = f"audio_{job_id}.wav"
                wav_path = os.path.join(self.output_dir, wav_name)
                def _run_pyttsx3():
                    engine = pyttsx3.init()
                    engine.setProperty("rate", int(175 * profile.get("speed", 1.0)))
                    engine.save_to_file(text, wav_path)
                    engine.runAndWait()
                await asyncio.to_thread(_run_pyttsx3)
                print(f"[VoiceService] pyttsx3 ✅ (offline)")
                return wav_name
            except Exception as e:
                print(f"[VoiceService] pyttsx3 error: {e}")

        # 4. Placeholder
        print("[VoiceService] All channels failed — returning placeholder")
        return "default_narration.wav"


voice_service = VoiceService()

# Standalone async function for use in orchestrator / celery tasks
async def generate_audio(place: str, mode: str = "tourist", language: str = "english") -> str:
    from services.text_service import generate_story
    job_id = f"{place.lower().replace(' ', '_')}_{mode}_{language}"
    # Note: caller passes pre-generated story text; here we need a unique ID
    # Actual text is generated by text_service; this just uses place as ID seed
    text = f"Welcome to {place}."   # fallback placeholder
    return await voice_service.generate(text, job_id, mode, language)
