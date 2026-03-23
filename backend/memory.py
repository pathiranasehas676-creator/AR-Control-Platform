import json
import os

MEMORY_FILE = "neural_memory.json"

class NeuralMemory:
    def __init__(self):
        from typing import Dict, Any
        self.memory: Dict[str, Any] = self._load()

    def _load(self):
        if not os.path.exists(MEMORY_FILE):
            return {"sessions": {}}
        try:
            with open(MEMORY_FILE, "r") as f:
                return json.load(f)
        except:
            return {"sessions": {}}

    def _save(self):
        with open(MEMORY_FILE, "w") as f:
            json.dump(self.memory, f, indent=4)

    def get_context(self, user_id: str) -> str:
        """Retrieves past interactions as a string context for the LLM."""
        sessions = self.memory.get("sessions", {})
        session = sessions.get(user_id, [])
        if not session:
            return "This is the first interaction with this user."
        
        # Take last 3 interactions
        history_items = session[-3:]
        history = "\n".join([f"- User visited {m.get('place')} in {m.get('mode')} mode." for m in history_items])
        return f"Past interactions with this user:\n{history}"

    def update_memory(self, user_id: str, place: str, mode: str):
        """Saves a new interaction to the user's history."""
        if "sessions" not in self.memory:
            self.memory["sessions"] = {}
        
        if user_id not in self.memory["sessions"]:
            self.memory["sessions"][user_id] = []
        
        self.memory["sessions"][user_id].append({
            "place": place,
            "mode": mode
        })
        self._save()

neural_memory = NeuralMemory()
