"""
V3: Text Service — RAG-grounded + Gemini fallback chain
Priority: OpenAI → Gemini → Ollama (all grounded with RAG context)
"""
import os
import sys
import asyncio
import requests

from backend.database import get_next_active_key, mark_key_exhausted

try:
    import google.generativeai as genai
except ImportError:
    genai = None

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434/api/generate")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3")

# ─── Prompt Builder ───────────────────────────────────────────────────────────

_MODE_PROMPTS = {
    "tourist": (
        "Write a professional, engaging historical overview for a curious traveler. "
        "Be vivid and inspiring. Keep it under 100 words."
    ),
    "student": (
        "Write an academic analysis focusing on historical significance, architecture, "
        "and cultural impact. Include key dates and rulers. Under 120 words."
    ),
    "child": (
        "Write a magical, enchanting story for a 7-year-old. Use simple words, "
        "lots of wonder and fun facts. Under 80 words."
    ),
}

_LANG_INSTRUCTION = {
    "english": "Respond in English.",
    "sinhala": "Respond in Sinhala (සිංහල භාෂාව).",
    "tamil":   "Respond in Tamil (தமிழ் மொழி).",
}

def _build_prompt(place: str, mode: str, language: str, rag_context: str) -> str:
    style    = _MODE_PROMPTS.get(mode, _MODE_PROMPTS["tourist"])
    lang_ins = _LANG_INSTRUCTION.get(language, _LANG_INSTRUCTION["english"])

    if rag_context:
        return (
            f"You are a knowledgeable AR tour guide for Sri Lanka heritage sites.\n\n"
            f"VERIFIED HISTORICAL FACTS (use only these — do not add anything else):\n"
            f"{rag_context}\n\n"
            f"TASK: {style}\n"
            f"PLACE: {place}\n"
            f"{lang_ins}"
        )
    else:
        # Fallback: no RAG context
        return (
            f"You are a knowledgeable AR tour guide. "
            f"Write about {place}, Sri Lanka. {style} {lang_ins}"
        )

# ─── Provider Implementations ─────────────────────────────────────────────────

async def _openai(prompt: str) -> str | None:
    # Attempt up to 3 different keys
    for _ in range(3):
        db_key = get_next_active_key("openai")
        current_key = db_key["key_value"] if db_key else os.getenv("OPENAI_API_KEY")
        
        if not current_key:
            return None
            
        try:
            resp = await asyncio.to_thread(
                requests.post,
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {current_key}"},
                json={
                    "model":       "gpt-4o",
                    "messages":    [{"role": "user", "content": prompt}],
                    "temperature": 0.65,
                    "max_tokens":  180,
                },
                timeout=20,
            )
            
            if resp.status_code == 200:
                return resp.json()["choices"][0]["message"]["content"].strip()
            
            # Handle rate limits or quota exhaustion
            if resp.status_code == 429 or (resp.status_code == 400 and "quota" in resp.text.lower()):
                print(f"[TextService] OpenAI Key {db_key['name'] if db_key else 'ENV'} exhausted. Rotating...")
                if db_key:
                    mark_key_exhausted(db_key["id"])
                continue # Try next key
            else:
                print(f"[TextService] OpenAI non-retryable error: {resp.status_code} - {resp.text}")
                return None
                
        except Exception as e:
            print(f"[TextService] OpenAI exception: {e}")
            return None
    return None

async def _gemini(prompt: str, stream: bool = False):
    for _ in range(3):
        db_key = get_next_active_key("gemini")
        current_key = db_key["key_value"] if db_key else os.getenv("GEMINI_API_KEY")
        
        if not current_key:
            return None
            
        try:
            if genai is None:
                raise ImportError("google-generativeai not installed")
            genai.configure(api_key=current_key)
            model = genai.GenerativeModel("gemini-1.5-flash")
            
            if stream:
                # Returns an async iterator
                response = await asyncio.to_thread(model.generate_content, prompt, stream=True)
                return response # This is a response object that can be iterated
            else:
                response = await asyncio.to_thread(model.generate_content, prompt)
                return response.text.strip()
        except Exception as e:
            error_str = str(e).lower()
            if "429" in error_str or "quota" in error_str or "limit" in error_str:
                print(f"[TextService] Gemini Key {db_key['name'] if db_key else 'ENV'} exhausted. Rotating...")
                if db_key:
                    mark_key_exhausted(db_key["id"])
                continue
            print(f"[TextService] Gemini non-retryable error: {e}")
            return None
    return None

async def _ollama(prompt: str) -> str:
    try:
        resp = await asyncio.to_thread(
            requests.post,
            OLLAMA_URL,
            json={"model": OLLAMA_MODEL, "prompt": prompt, "stream": False},
            timeout=45,
        )
        if resp.status_code == 200:
            return resp.json().get("response", "").strip()
    except Exception as e:
        print(f"[TextService] Ollama error: {e}")
    return "This is one of Sri Lanka's most significant heritage sites."

async def generate_story(place: str, mode: str = "tourist", language: str = "english",
                         user_id: str | None = None, session_id: str | None = None):
    """
    V4 Multi-Layer Fallback Chain:
    RAG Script → Gemini Stream → Gemini Static → OpenAI → Ollama → Hardcoded
    """
    # 1. Use Advanced RAG Script Generation (with optional session memory)
    grounded_script = None
    try:
        from backend.services.rag_service import rag_service
        grounded_script = await rag_service.generate_grounded_script(
            place, mode, language, user_id=user_id
        )
    except Exception as e:
        print(f"[TextService] RAG Script generation failed: {e}")

    # 2. Build synthesis prompt
    if grounded_script:
        prompt = (
            f"You are a professional AR narrator. Below is a grounded historical script for {place}.\n"
            f"SCRIPT:\n{grounded_script}\n\n"
            f"TASK: Convert this script into a fluid, engaging narration. Preserve all factual data.\n"
            f"LANGUAGE: {language.title()}\n"
            f"STYLE: {mode.title()}"
        )
    else:
        prompt = _build_prompt(place, mode, language, "")

    # 3. Try Gemini stream
    result = await _gemini(prompt, stream=True)
    if result:
        return result

    # 4. Try Gemini static (non-streaming)
    result = await _gemini(prompt, stream=False)
    if result:
        return result

    # 5. Try OpenAI
    result = await _openai(prompt)
    if result:
        return result

    # 6. Try Ollama (local Llama model)
    result = await _ollama(prompt)
    if result and "heritage site" not in result:  # not the hardcoded fallback string
        return result

    # 7. Use RAG script as-is (already grounded)
    if grounded_script:
        return grounded_script

    # 8. Absolute hardcoded fallback
    return f"Welcome to {place}, a UNESCO World Heritage Site in Sri Lanka, known for its rich history and magnificent architecture."


async def generate_story_static(place: str, mode: str = "tourist", language: str = "english",
                                session_id: str | None = None) -> str:
    """V4: Static story generation with multi-layer fallback."""
    try:
        from backend.services.rag_service import rag_service
        result = await rag_service.generate_grounded_script(place, mode, language)
        if result:
            return result
    except Exception:
        pass

    # Fallback chain: OpenAI → Gemini (static) → Ollama → Hardcoded
    prompt = _build_prompt(place, mode, language, "")

    result = await _openai(prompt)
    if result:
        return result

    result = await _gemini(prompt, stream=False)
    if result and isinstance(result, str):
        return result

    result = await _ollama(prompt)
    if result:
        return result


    return f"Welcome to {place}, a UNESCO World Heritage Site in Sri Lanka."


# Legacy class wrapper for backward compat with orchestrator_v2
class TextService:
    async def generate(self, place: str, mode: str = "tourist", language: str = "english",
                       session_id: str | None = None):
        return await generate_story(place, mode, language, session_id)

text_service = TextService()
