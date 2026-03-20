import os
import asyncio
import json
import uuid
from typing import Optional

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import httpx
from groq import AsyncGroq
import uvicorn

# --- CONFIGURATION ---
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
TRIPO_API_KEY = os.getenv("TRIPO_API_KEY") 

app = FastAPI(title="Antigravity AR History Engine")
groq_client = AsyncGroq(api_key=GROQ_API_KEY)

# --- MODELS (Matched with Unity DataModels.cs) ---
class GenerationRequest(BaseModel):
    place: str 

class HistoricalResponse(BaseModel):
    jobId: str
    narrative: str
    voiceUrl: str
    modelUrl: str
    status: str

# --- AI WORKERS ---

async def generate_narrative(place: str) -> dict:
    prompt = (
        f"Generate a historical story for {place}. "
        "Return JSON with keys: 'narrative', 'visual_prompt', 'audio_script'."
    )
    
    completion = await groq_client.chat.completions.create(
        messages=[{"role": "user", "content": prompt}],
        model="llama3-70b-8192",
        response_format={"type": "json_object"}
    )
    return json.loads(completion.choices[0].message.content)

async def generate_3d_tripo(prompt: str) -> str:
    if not TRIPO_API_KEY:
        await asyncio.sleep(1)
        return "https://models.tripo3d.ai/sample.glb" 
    return "https://models.tripo3d.ai/sample_generated.glb"

# --- API ENDPOINTS ---

@app.get("/")
async def root():
    return {"status": "online", "message": "Antigravity God-Tier Backend is running!"}

@app.post("/api/generate", response_model=HistoricalResponse)
async def start_generation(req: GenerationRequest):
    job_id = str(uuid.uuid4())
    
    # 1. Intelligence Phase
    intel = await generate_narrative(req.place)
    
    # 2. Asset Generation
    model_url = await generate_3d_tripo(intel.get("visual_prompt", "ancient building"))
    voice_url = f"http://localhost:8000/static/assets/voice_{job_id}.wav"
    
    return HistoricalResponse(
        jobId=job_id,
        narrative=intel.get("narrative", "History loading..."),
        voiceUrl=voice_url,
        modelUrl=model_url,
        status="completed"
    )

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
