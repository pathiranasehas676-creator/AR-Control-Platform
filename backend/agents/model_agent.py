import os
import asyncio
from typing import Optional

class ModelAgent:
    def __init__(self):
        self.tripo_api_key = os.getenv("TRIPO_API_KEY")
        self.models = {
            "Sigiriya": "models/sigiriya.glb",
            "Kandy": "models/kandy.glb",
            "Galle": "models/galle.glb",
            "Anuradhapura": "models/ruwanwelisaya.glb"
        }

    async def generate(self, place: str) -> str:
        # Future: Call Tripo AI API here
        if self.tripo_api_key:
            print(f"[ModelAgent] Premium 3D asset generation initialized for {place}.")
            await asyncio.sleep(1) # Mock delay
            return "premium_asset.glb"

        # Lookup
        await asyncio.sleep(0.2)
        model_path = next((path for name, path in self.models.items() if name.lower() == place.lower()), "models/default_avatar.glb")
        print(f"[ModelAgent] Selected model: {model_path}")
        return model_path

model_agent = ModelAgent()
