"""
V3: OrchestratorV2 — rewired to use services directly.
No longer depends on legacy agents/ folder or neural_memory.
Uses: text_service, voice_service, model_service, cache.
"""
import os
import sys
import asyncio
import uuid

from backend.services.text_service  import generate_story
from backend.services.voice_service import voice_service
from backend.services.model_service import fetch_model
from backend.cache import get_cached_result, set_cached_result

class OrchestratorV2:
    def __init__(self, place: str, mode: str, user_id: str = "default_user", language: str = "english"):
        self.place    = place
        self.mode     = mode
        self.user_id  = user_id
        self.language = language
        self.job_id   = str(uuid.uuid4())

    async def run(self) -> dict:
        # Existing non-streaming logic for caching and Celery
        from backend.services.text_service import generate_story_static
        cached = get_cached_result(self.place, self.mode, self.language)
        if cached:
            return {**cached, "job_id": self.job_id, "status": "completed", "is_cached": True}

        text_content = await generate_story_static(self.place, self.mode, self.language)
        voice_task = asyncio.create_task(voice_service.generate(text_content, self.job_id, self.mode, self.language))
        model_task = asyncio.create_task(fetch_model(self.place))
        voice_file, model_path = await asyncio.gather(voice_task, model_task)

        result_data = {
            "place": self.place, "mode": self.mode, "language": self.language,
            "story": text_content, "audio_url": f"/static/audio/{voice_file}",
            "model_url": f"/static/{model_path}" if not model_path.startswith("http") else model_path,
        }
        set_cached_result(self.place, self.mode, self.language, result_data)
        return {"job_id": self.job_id, "status": "completed", "is_cached": False, **result_data}

    async def run_stream(self):
        """Advanced: Yields text chunks AND audio chunks as they arrive."""
        from backend.services.voice_service import split_into_sentences
        
        full_text = ""
        current_sentence_buffer = ""
        sentence_count = 0
        audio_tasks = []

        stream = await generate_story(self.place, self.mode, self.language, user_id=self.user_id)
        
        if hasattr(stream, "__aiter__"):
            async for chunk in stream:
                if chunk.text:
                    text_delta = chunk.text
                    full_text += text_delta
                    current_sentence_buffer += text_delta
                    yield {"type": "text_chunk", "content": text_delta}

                    # Check if we have a complete sentence in the buffer
                    if any(p in text_delta for p in [".", "!", "?", "\n"]):
                        sentences = split_into_sentences(current_sentence_buffer)
                        # If we have at least one full sentence, process it
                        while len(sentences) > 1:
                            sentence = sentences.pop(0)
                            # Start voice synthesis in background
                            task = asyncio.create_task(
                                self._stream_audio_chunk(sentence, sentence_count)
                            )
                            audio_tasks.append(task)
                            sentence_count += 1
                        
                        # Keep the last (potentially incomplete) part in buffer
                        current_sentence_buffer = sentences[0] if sentences else ""
        else:
            full_text = stream
            yield {"type": "text_chunk", "content": full_text}
            # Fallback: synthesize everything as one chunk
            task = asyncio.create_task(self._stream_audio_chunk(full_text, 0))
            audio_tasks.append(task)

        # Process any remaining text in buffer at the end
        if current_sentence_buffer.strip():
            task = asyncio.create_task(self._stream_audio_chunk(current_sentence_buffer, sentence_count))
            audio_tasks.append(task)

        # 2. Parallel model task
        model_task = asyncio.create_task(fetch_model(self.place))
        
        # We don't wait for audio_tasks to finish here, we want them to yield as they finish
        # but we need to ensure they are all started.
        
        model_path = await model_task
        
        # Wait for all audio chunks to be yielded (they yield themselves via the websocket or we collect them here)
        # Actually, in a generator, we should gather them and yield them.
        for t in audio_tasks:
            result = await t
            if result:
                yield result

        yield {
            "type":      "final_result",
            "model_url":  f"/static/{model_path}" if not model_path.startswith("http") else model_path,
            "full_text":  full_text,
            "audio_url":  "" # Chunks were already sent, keeping for legacy compatibility
        }

    async def _stream_audio_chunk(self, text: str, index: int):
        """Helper to generate a single audio chunk and return a yieldable dict."""
        try:
            filename = await voice_service.generate(text, self.job_id, self.mode, self.language, sentence_index=index)
            return {
                "type": "audio_chunk",
                "index": index,
                "url": f"/static/audio/{filename}",
                "text": text
            }
        except Exception as e:
            print(f"[OrchestratorV2] Audio chunk {index} failed: {e}")
            return None
