import sys
import os

print(f"Python Version: {sys.version}")
print(f"Executible Path: {sys.executable}")

import importlib

def check_module(name):
    try:
        mod = importlib.import_module(name)
        print(f"✅ {name} module found! (Version: {getattr(mod, '__version__', 'unknown')})")
    except ImportError:
        print(f"❌ {name} module NOT found.")

for mod in ["redis", "celery", "httpx", "fastapi", "sqlalchemy", "pydantic", "chromadb", "langchain", "openai"]:
    check_module(mod)

import platform
print(f"Platform: {platform.platform()}")
