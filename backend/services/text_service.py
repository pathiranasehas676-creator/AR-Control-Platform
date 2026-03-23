"""
V3: Text Service — RAG-grounded + Gemini fallback chain
Priority: OpenAI → Gemini → Ollama (all grounded with RAG context)
"""
import os
import sys
import asyncio
import requests

current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir  = os.path.dirname(current_dir)
if parent_dir  not in sys.path: sys.path.append(parent_dir)
if current_dir not in sys.path: sys.path.append(current_dir)

OPENAI_KEY = os.getenv("OPENAI_API_KEY", "")
GEMINI_KEY = os.getenv("GEMINI_API_KEY", "")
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
    if not OPENAI_KEY:
        return None
    try:
        resp = await asyncio.to_thread(
            requests.post,
            "https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {OPENAI_KEY}"},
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
    except Exception as e:
        print(f"[TextService] OpenAI error: {e}")
    return None

async def _gemini(prompt: str) -> str | None:
    if not GEMINI_KEY:
        return None
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_KEY)
        model    = genai.GenerativeModel("gemini-2.0-flash")
        response = await asyncio.to_thread(model.generate_content, prompt)
        return response.text.strip()
    except Exception as e:
        print(f"[TextService] Gemini error: {e}")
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

# ─── Main Function ────────────────────────────────────────────────────────────

async def generate_story(place: str, mode: str = "tourist", language: str = "english") -> str:
    # 1. Get RAG context (verified historical facts)
    try:
        from services.rag_service import rag_service
        rag_context = await rag_service.get_context(place, mode)
    except Exception:
        try:
            from rag_service import rag_service
            rag_context = await rag_service.get_context(place, mode)
        except Exception:
            rag_context = ""

    prompt = _build_prompt(place, mode, language, rag_context)

    # 2. Provider chain: OpenAI → Gemini → Ollama
    for provider_fn, name in [(_openai, "OpenAI"), (_gemini, "Gemini"), (None, "Ollama")]:
        if provider_fn:
            result = await provider_fn(prompt)
        else:
            result = await _ollama(prompt)

        if result:
            print(f"[TextService] {name} ✅ (RAG={'yes' if rag_context else 'no'}) [{mode}/{language}]")
            return result

    return f"Welcome to {place}, a UNESCO World Heritage Site in Sri Lanka."

# Legacy class wrapper for backward compat with orchestrator_v2
class TextService:
    async def generate(self, place: str, mode: str = "tourist", language: str = "english") -> str:
        return await generate_story(place, mode, language)

text_service = TextService()
