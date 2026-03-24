import os
import sys

# This script verifies that all backend modules can be imported using absolute paths
# Run with PYTHONPATH=.

def check_imp(name, code):
    try:
        print(f"Checking {name}...", end=" ", flush=True)
        exec(code)
        print("✅")
        return True
    except Exception as e:
        print(f"❌\nERROR in {name}: {e}")
        import traceback
        traceback.print_exc()
        return False

print("--- Backend Import Smoke Test ---")
success = True
success &= check_imp("database", "from backend.database import get_db")
success &= check_imp("cache", "from backend.cache import get_cached_result")
success &= check_imp("schemas", "from backend.schemas import APIKeyCreate")
success &= check_imp("services.logger", "from backend.services.logger import vortex_logger")
success &= check_imp("services.text_service", "from backend.services.text_service import generate_story")
success &= check_imp("services.voice_service", "from backend.services.voice_service import voice_service")
success &= check_imp("services.model_service", "from backend.services.model_service import fetch_model")
success &= check_imp("services.rag_service", "from backend.services.rag_service import rag_service")
success &= check_imp("agents.text_agent", "from backend.agents.text_agent import text_agent")
success &= check_imp("agents.voice_agent", "from backend.agents.voice_agent import voice_agent")
success &= check_imp("orchestrator", "from backend.orchestrator_v2 import OrchestratorV2")
success &= check_imp("auth", "from backend.auth import get_current_user")
success &= check_imp("tasks", "import backend.tasks")
success &= check_imp("main", "from backend.main import app")

if not success:
    print("\n❌ SOME IMPORTS FAILED!")
    sys.exit(1)
print("\n🚀 ALL BACKEND IMPORTS SUCCESSFUL!")
