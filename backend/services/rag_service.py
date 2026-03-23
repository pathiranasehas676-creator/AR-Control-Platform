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

root_path = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if root_path not in sys.path:
    sys.path.append(root_path)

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
        self._vectordb = None

    def _get_db(self):
        """Lazy-load vector DB to avoid startup crash if chromadb not installed."""
        if self._vectordb is not None:
            return self._vectordb
        try:
            from langchain_community.vectorstores import Chroma
            from langchain_community.embeddings import OllamaEmbeddings
            embeddings = OllamaEmbeddings(model="nomic-embed-text")
            self._vectordb = Chroma(
                persist_directory=VECTOR_STORE_DIR,
                embedding_function=embeddings,
                collection_name="sri_lanka_heritage"
            )
            return self._vectordb
        except Exception as e:
            print(f"[RAG] ChromaDB load failed: {e}")
            return None

    def seed_sri_lanka_data(self):
        """Seed vector DB with verified historical facts. Run once."""
        try:
            from langchain_community.vectorstores import Chroma
            from langchain_core.documents import Document       # langchain 1.x+

            docs = []
            for place, facts in HERITAGE_DATA.items():
                for fact in facts:
                    docs.append(Document(
                        page_content=fact,
                        metadata={"place": place, "source": "verified_heritage_data"}
                    ))

            # Use ChromaDB default embedding (no Ollama required for seeding)
            import chromadb
            client = chromadb.PersistentClient(path=VECTOR_STORE_DIR)
            col    = client.get_or_create_collection("sri_lanka_heritage")
            col.add(
                documents=[d.page_content for d in docs],
                metadatas=[d.metadata      for d in docs],
                ids=[f"doc_{i}" for i in range(len(docs))]
            )
            print(f"[RAG] Seeded {len(docs)} facts for {len(HERITAGE_DATA)} places. ✅")
        except Exception as e:
            print(f"[RAG] Seeding failed: {e}")

    async def get_context(self, place: str, mode: str, k: int = 4) -> str:
        """
        Retrieve top-k verified facts for a place.
        Returns static facts if ChromaDB unavailable.
        """
        try:
            import chromadb
            client  = chromadb.PersistentClient(path=VECTOR_STORE_DIR)
            col     = client.get_or_create_collection("sri_lanka_heritage")
            results = col.query(
                query_texts=[f"{place} history facts"],
                n_results=k,
                where={"place": place} if col.count() > 0 else None
            )
            docs = results["documents"][0] if results["documents"] else []
            if docs:
                context = "\n".join(f"- {d}" for d in docs)
                print(f"[RAG] Retrieved {len(docs)} facts for {place} ✅")
                return context
        except Exception as e:
            print(f"[RAG] ChromaDB query failed: {e}")
        return self._static_context(place)

    def _static_context(self, place: str) -> str:
        """Fallback: return hardcoded facts if vector DB unavailable."""
        # Extremely explicit for the type checker
        maybe_facts = HERITAGE_DATA.get(place) or HERITAGE_DATA.get(place.title())
        facts: list[str] = maybe_facts if maybe_facts is not None else []
        
        if not facts:
            return f"{place} is a heritage site in Sri Lanka with significant historical importance."
            
        # Use a safe subset
        subset = [facts[i] for i in range(len(facts)) if i < 4]
        return "\n".join(f"- {f}" for f in subset)


rag_service = RAGService()
