import os
from cryptography.fernet import Fernet

# Simple Encryption Layer for API Keys at Rest
# In a real production setup, the VORTEX_SECRET_KEY should be stored in a proper Secret Manager (AWS Secrets Manager, GCP Secret Manager, etc.)

_SECRET_KEY = os.getenv("VORTEX_ENCRYPTION_KEY")

if not _SECRET_KEY:
    # Generate a key for local development if not provided
    # WARNING: This will change on every restart unless provided in .env
    _SECRET_KEY = Fernet.generate_key().decode()
    print(f"DEBUG: Using generated VORTEX_ENCRYPTION_KEY: {_SECRET_KEY}")

fernet = Fernet(_SECRET_KEY.encode())

def encrypt_key(plain_text: str) -> str:
    """Encrypts a plain text API key."""
    if not plain_text:
        return ""
    return fernet.encrypt(plain_text.encode()).decode()

def decrypt_key(encrypted_text: str) -> str:
    """Decrypts an encrypted API key."""
    if not encrypted_text:
        return ""
    try:
        return fernet.decrypt(encrypted_text.encode()).decode()
    except Exception as e:
        print(f"ERROR: Decryption failed: {e}")
        return "DECRYPTION_ERROR"
