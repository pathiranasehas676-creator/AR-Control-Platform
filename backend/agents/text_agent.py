import os
import sys

# Ensure project root is in path
current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(current_dir)
if current_dir not in sys.path: sys.path.append(current_dir)
if parent_dir not in sys.path: sys.path.append(parent_dir)

import httpx
import asyncio
from typing import Optional

try:
    from services.logger import vortex_logger
except (ImportError, ModuleNotFoundError):
    from backend.services.logger import vortex_logger

class TextAgent:
    def __init__(self, ollama_url: str = "http://localhost:11434/api/generate"):
        self.ollama_url = ollama_url
        self.openai_key = os.getenv("OPENAI_API_KEY")

    async def generate(self, place: str, mode: str = "tourist", context: str = "") -> str:
        vortex_logger.log(f"Text Generation started for {place} ({mode})", "AI_TEXT")
        # God-Tier System Meta-Prompt
        system_instruction = (
            "You are a World-Class AR Narrative Agent. "
            "Inject emotion tags like [SMILE], [AWE], [SOLEMN] at the start of sentences where appropriate. "
            f"Mode: {mode}. Location: {place}. "
            f"History Context: {context}. Always reference past visits if they exist."
        )

        prompts = {
            "child": f"Tell a magical story about {place}. Use [SMILE] and [WONDER] tags.",
            "student": f"Provide an advanced scholarly analysis of {place}. Use [AUTHORITY] and [AWE] tags.",
            "tourist": f"Narrate a professional historical story of {place}. Use [SMILE] and [STORYTELLER] tags."
        }
        user_prompt = prompts.get(mode.lower(), prompts["tourist"])

        # Try Premium OpenAI first
        openai_key = os.getenv("OPENAI_API_KEY")
        async with httpx.AsyncClient() as client:
            if openai_key:
                try:
                    response = await client.post(
                        "https://api.openai.com/v1/chat/completions",
                        headers={"Authorization": f"Bearer {openai_key}"},
                        json={
                            "model": "gpt-4o",
                            "messages": [
                                {"role": "system", "content": system_instruction},
                                {"role": "user", "content": user_prompt}
                            ],
                            "temperature": 0.7
                        },
                        timeout=15.0
                    )
                    if response.status_code == 200:
                        return response.json()["choices"][0]["message"]["content"]
                except Exception as e:
                    print(f"[TextAgent] OpenAI Error: {e}")

            # Fallback to local Ollama
            try:
                full_prompt = f"{system_instruction}\n\nTask: {user_prompt}"
                response = await client.post(
                    self.ollama_url, 
                    json={"model": "llama3", "prompt": full_prompt, "stream": False},
                    timeout=30.0
                )
                if response.status_code == 200:
                    return response.json().get("response", "No response from AI.")
            except Exception as e:
                print(f"[TextAgent] Ollama Error: {e}")

        return f"[AWE] The history of {place} is filled with ancient secrets."

text_agent = TextAgent()
