"""
V3: RAG Service — Retrieval-Augmented Generation
Prevents AI hallucinations by grounding the LLM in verified historical facts.

Setup:
    pip install langchain-community chromadb sentence-transformers

Seed data:
    python -c "from services.rag_service import rag_service; rag_service.seed_sri_lanka_data()"
"""
import os
import sys
import asyncio
import requests

# Optional RAG and AI imports
try:
    from langchain_community.vectorstores import Chroma
    from langchain_community.embeddings import OllamaEmbeddings
    from langchain_core.documents import Document
    import chromadb
    import google.generativeai as genai
    from backend.database import get_next_active_key, SessionLocal, UserMemory
    HAS_RAG = True
except ImportError:
    Chroma = None
    OllamaEmbeddings = None
    Document = None
    chromadb = None
    genai = None
    def get_next_active_key(provider): return None
    HAS_RAG = False

try:
    import rust_core
    HAS_RUST = True
except ImportError:
    HAS_RUST = False

# Ar is 2 levels up from backend/services
root_path = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

VECTOR_STORE_DIR = os.path.join(root_path, "data", "vector_store")

VECTOR_STORE_DIR = os.path.join(root_path, "data", "vector_store")
os.makedirs(VECTOR_STORE_DIR, exist_ok=True)

# ─── Verified Sri Lanka Heritage Data ────────────────────────────────────────
HERITAGE_DATA: dict[str, list[str]] = {
    "Sigiriya": [
        "Sigiriya (Lion Rock) is an ancient rock fortress in Sri Lanka built by King Kashyapa I (477–495 CE).",
        "Sigiriya rises approximately 200 meters above the surrounding plain in the Matale District.",
        "Sigiriya was designated a UNESCO World Heritage Site in 1982.",
        "The site features the famous frescoes painted on the western face, depicting celestial maidens (Apsaras).",
        "The Mirror Wall of Sigiriya was once so highly polished that the king could see his reflection in it.",
        "The Lion's Paw entrance — two massive carved lion paws — guard the final ascent to the summit.",
        "Sigiriya served as a royal palace and fortress for 18 years before becoming a Buddhist monastery.",
        "The water gardens of Sigiriya are among the oldest landscaped gardens in the world.",
        "After Kashyapa's defeat in 495 CE, Sigiriya was converted to a Buddhist monastery until the 14th century.",
    ],
    "Polonnaruwa": [
        "Polonnaruwa was the medieval capital of Sri Lanka from the 11th to 13th centuries CE.",
        "The city reached its peak during the reign of King Parakramabahu I (1153–1186 CE).",
        "Polonnaruwa is a UNESCO World Heritage Site designated in 1982.",
        "The Gal Vihara rock temple features four magnificent Buddha statues carved from a single granite face.",
        "The Parakrama Samudra (Sea of Parakrama) is a massive ancient irrigation reservoir covering 2,400 hectares.",
        "Polonnaruwa contains the Vatadage — a circular relic house with four Buddha statues facing the four directions.",
        "The Rankoth Vehera stupa in Polonnaruwa is 54 meters high, the fourth largest in Sri Lanka.",
        "Polonnaruwa replaced Anuradhapura as the capital after the Chola invasion in the 10th century.",
    ],
    "Kandy": [
        "Kandy (Maha Nuwara) was the last royal capital of Sri Lanka, and fell to the British in 1815.",
        "The Temple of the Tooth Relic (Sri Dalada Maligawa) in Kandy houses a tooth relic of the Buddha.",
        "Kandy and the Temple of the Tooth were designated a UNESCO World Heritage Site in 1988.",
        "The Esala Perahera is an annual Buddhist festival in Kandy and one of Asia's longest-running festivals.",
        "Kandy Lake (Kiri Muhuda) was built in 1807 by the last Sri Lankan king, Sri Vikrama Rajasinha.",
        "The Kandyan Kingdom was established in the 15th century and was never conquered by Portuguese or Dutch.",
        "The Royal Palace of Kandy, located adjacent to the Temple of the Tooth, dates to the 18th century.",
    ],
    "Anuradhapura": [
        "Anuradhapura was the ancient capital of Sri Lanka for over 1,300 years (4th century BCE to 10th century CE).",
        "Anuradhapura is a UNESCO World Heritage Site designated in 1982.",
        "The Sri Maha Bodhi in Anuradhapura is a sacred fig tree grown from a cutting of the original Bodhi Tree in India.",
        "The Sri Maha Bodhi, planted in 288 BCE, is the oldest historically documented tree in the world.",
        "Ruvanvelisaya Dagoba in Anuradhapura was built by King Dutugemunu (161–137 BCE) and stands 55 meters tall.",
        "The Jetavanaramaya stupa in Anuradhapura was once the third largest structure in the ancient world.",
        "Anuradhapura's Thuparamaya was the first stupa built in Sri Lanka after the introduction of Buddhism (3rd century BCE).",
        "The Twin Ponds (Kuttam Pokuna) in Anuradhapura are 9th-century bathing pools with an elaborate purification system.",
    ],
    "Galle": [
        "Galle Fort was built by the Portuguese in 1588 and extensively fortified by the Dutch in the 17th century.",
        "The Galle Fort is a UNESCO World Heritage Site designated in 1988.",
        "The fort walls of Galle extend over 1.3 km and are up to 2 meters thick in some sections.",
        "Galle was a major port city for the Portuguese, Dutch, and British colonial empires.",
        "The Dutch Reformed Church inside Galle Fort dates to 1755 and is still in use today.",
        "Galle has the most complete surviving fortification built by Europeans in South and Southeast Asia.",
        "The lighthouse inside Galle Fort was built by the British in 1938 and stands 26.5 meters tall.",
    ],
    "Dambulla": [
        "The Dambulla Cave Temple is the largest and best-preserved cave temple complex in Sri Lanka.",
        "Dambulla was designated a UNESCO World Heritage Site in 1991.",
        "The cave complex contains over 150 Buddha statues and wall paintings covering an area of 2,100 square meters.",
        "The Dambulla caves have been a place of worship for over 2,000 years.",
        "King Valagamba (89–77 BCE) took refuge in the Dambulla caves and later commissioned the temple.",
        "The five caves of Dambulla include the Cave of the Divine King, the Cave of the Great Kings, and others.",
        "The Dambulla Golden Temple, at the base of the rock, was built in the 12th century.",
    ],
}

# ─── RAG Service Class ───────────────────────────────────────────────────────

class RAGService:
    def __init__(self):
        self.vector_store    = None
        self.embeddings      = None
        self.transient_memory = {} # session_id -> [places visited]

    def _get_db(self):
        """Lazy-load vector DB to avoid startup crash if chromadb not installed."""
        if self.vector_store is not None:
            return self.vector_store
        try:
            if HAS_RAG and Chroma is not None and OllamaEmbeddings is not None:
                self.embeddings = OllamaEmbeddings(model="nomic-embed-text")
                self.vector_store = Chroma(
                    persist_directory=VECTOR_STORE_DIR,
                    embedding_function=self.embeddings,
                    collection_name="sri_lanka_heritage"
                )
                return self.vector_store
            else:
                raise ImportError("RAG dependencies (langchain/chromadb) not installed")
        except Exception as e:
            print(f"[RAG] ChromaDB load failed: {e}")
            return None

    def seed_sri_lanka_data(self):
        """Seed vector DB with verified historical facts. Run once."""
        try:
            if HAS_RAG and Document is not None and chromadb is not None:
                docs = []
                for place, facts in HERITAGE_DATA.items():
                    for fact in facts:
                        docs.append(Document(
                            page_content=fact,
                            metadata={"place": place, "source": "verified_heritage_data"}
                        ))

                # Use ChromaDB default embedding
                client = chromadb.PersistentClient(path=VECTOR_STORE_DIR)
                col    = client.get_or_create_collection("sri_lanka_heritage")
                col.add(
                    documents=[d.page_content for d in docs],
                    metadatas=[d.metadata      for d in docs],
                    ids=[f"doc_{i}" for i in range(len(docs))]
                )
                print(f"[RAG] Seeded {len(docs)} facts for {len(HERITAGE_DATA)} places. ✅")
            else:
                raise ImportError("RAG dependencies (langchain/chromadb) not installed")
        except Exception as e:
            print(f"[RAG] Seeding failed: {e}")

    async def get_context(self, place: str, mode: str, k: int = 4) -> str:
        """
        Retrieve top-k verified facts for a place.
        Returns static facts if ChromaDB unavailable.
        """
        try:
            if HAS_RAG and chromadb is not None:
                client  = chromadb.PersistentClient(path=VECTOR_STORE_DIR)
                col     = client.get_or_create_collection("sri_lanka_heritage")
                results = col.query(
                    query_texts=[f"{place} history facts"],
                    n_results=k,
                    where={"place": place} if col.count() > 0 else None
                )
                docs = results["documents"][0] if (results and results.get("documents")) else []
                if docs:
                    context = "\n".join(f"- {d}" for d in docs)
                    print(f"[RAG] Retrieved {len(docs)} facts for {place} ✅")
                    return context
            else:
                # If HAS_RAG is False or chromadb is None, this block is executed
                # and we should fall back to static context.
                pass # No explicit raise, just proceed to fallback
        except Exception as e:
            print(f"[RAG] ChromaDB query failed: {e}")
        return self._static_context(place)

    def get_user_context(self, user_id: str, limit: int = 5) -> str:
        """Fetch previously visited places and key facts for this specific user."""
        try:
            with SessionLocal() as db:
                past_memories = db.query(UserMemory).filter(UserMemory.user_id == user_id).order_by(UserMemory.created_at.desc()).limit(limit).all()
                if not past_memories:
                    return ""
                
                places = list(set([m.place for m in past_memories]))
                facts  = [m.fact for m in past_memories if m.fact]
                
                context = f"USER HISTORY: User previously visited: {', '.join(places)}."
                if facts:
                    context += f" Important context from past visits: {'; '.join(facts[:3])}."
                return context
        except Exception as e:
            print(f"[RAG] Failed to fetch user memory: {e}")
            return ""

    def record_user_memory(self, user_id: str, place: str, fact: str = ""):
        """Record a visit or an AI-generated fact for a user persistently."""
        try:
            with SessionLocal() as db:
                memory = UserMemory(user_id=user_id, place=place, fact=fact)
                db.add(memory)
                db.commit()
                print(f"[RAG] Recorded memory for user {user_id} at {place} ✅")
        except Exception as e:
            print(f"[RAG] Failed to record user memory: {e}")

    async def generate_grounded_script(self, place: str, mode: str, language: str = "english", user_id: str | None = None) -> str:
        """
        Advanced: Retrieves facts AND synthesizes them into a grounded narrative.
        This moves the synthesis logic into the RAG layer for higher fidelity.
        """
        context = await self.get_context(place, mode)
        
        # --- Persistent User Memory (Phase 2 Upgrade) ---
        session_context = ""
        if user_id:
            session_context = self.get_user_context(user_id)
            # Log current visit
            self.record_user_memory(user_id, place)
        elif HAS_RAG:
            # Fallback to session memory if no user_id (anonymous)
            session_id = "anon" 
            if session_id not in self.transient_memory:
                self.transient_memory[session_id] = []
            
            # Use cast or type ignore to avoid Pyre2 list mutation issues
            mem_list = self.transient_memory[session_id]
            if isinstance(mem_list, list) and place not in mem_list:
                mem_list.append(place)
            visited = ", ".join(mem_list)
            session_context = f"SESSION HISTORY: User visited: {visited}."

        # 1. Check for Gemini Key
        db_key = get_next_active_key("gemini")
        api_key = db_key["key_value"] if db_key else os.getenv("GEMINI_API_KEY")
        
        if HAS_RAG and genai and api_key:
            try:
                print(f"[RAG] Synthesizing grounded script for {place} using Gemini...")
                genai.configure(api_key=api_key)
                model = genai.GenerativeModel("gemini-1.5-flash")
                
                prompt = (
                    f"You are a heritage expert and AR scriptwriter.\n"
                    f"DATA SOURCE: Verified historical facts from Sri Lanka Vector-Store.\n"
                    f"FACTS:\n{context}\n\n"
                    f"TASK: Synthesize these facts into a single cohesive narrative paragraph for {place}.\n"
                    f"{session_context}\n"
                    f"TARGET AUDIENCE: {mode.title()}\n"
                    f"LANGUAGE: {language.title()}\n"
                    f"CONSTRAINT: Do not invent facts. Stay strictly within the data provided. Under 100 words."
                )
                
                response = await asyncio.to_thread(model.generate_content, prompt)
                return response.text.strip()
            except Exception as e:
                print(f"[RAG] Gemini synthesis failed: {e}")

        # 2. Fallback: Ollama Local Synthesis (if Gemini fails or no key)
        try:
            print(f"[RAG] Falling back to Ollama synthesis for {place}...")
            # Simple sync call to Ollama (via requests or custom helper)
            import requests # Assuming requests is available
            ollama_url = os.getenv("OLLAMA_URL", "http://localhost:11434/api/generate")
            prompt = f"Summarize these facts about {place} into a professional narrative for a {mode}: {context}"
            resp = await asyncio.to_thread(
                requests.post, 
                ollama_url, 
                json={"model": "llama3", "prompt": prompt, "stream": False},
                timeout=30
            )
            if resp.status_code == 200:
                return resp.json().get("response", "").strip()
        except Exception as e:
            print(f"[RAG] Ollama synthesis failed: {e}")

        # 3. Final Fallback: Return raw context (Legacy behavior)
        return context

    def _static_context(self, place: str) -> str:
        """Fallback: return facts using Rust-based keyword search if vector DB unavailable."""
        # GetAll documents from heritage data
        all_docs = []
        for facts in HERITAGE_DATA.values():
            all_docs.extend(facts)

        if HAS_RUST and hasattr(rust_core, "search_heritage_rust"):
            try:
                # Use high-performance Rust keyword search
                results = rust_core.search_heritage_rust(place, all_docs, 4)
                if results:
                    print(f"[RAG] Retrieved {len(results)} facts for {place} using Rust-Search ✅")
                    return "\n".join(f"- {r}" for r in results)
            except Exception as e:
                print(f"[RAG] Rust search failed: {e}")

        # Final Python fallback: exact match slice
        maybe_facts = HERITAGE_DATA.get(place) or HERITAGE_DATA.get(place.title())
        facts: list[str] = maybe_facts if maybe_facts is not None else []
        if not facts:
            return f"{place} is a heritage site in Sri Lanka with significant historical importance."
        subset = [facts[i] for i in range(len(facts)) if i < 4]
        return "\n".join(f"- {f}" for f in subset)


rag_service = RAGService()
