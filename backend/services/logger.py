import os
import time
from collections import deque

# A simple in-memory log buffer for real-time feed
class VortexLogger:
    def __init__(self, max_logs=100):
        self.logs = deque(maxlen=max_logs)

    def log(self, message, level="INFO"):
        timestamp = time.strftime("%H:%M:%S")
        entry = {
            "time": timestamp,
            "level": level,
            "message": message
        }
        self.logs.append(entry)
        print(f"[{level}] {message}")

    def get_logs(self):
        return list(self.logs)

vortex_logger = VortexLogger()
