"""
V2: Hybrid 3D Model Service
Priority: Curated (admin-verified) → Sketchfab → Placeholder
"""
import os
import sys
import httpx
import asyncio

from backend.database import get_best_asset, register_asset, get_curated_model
from backend.services.asset_optimizer import asset_optimizer

# Ar is 1 level up from backend
root_path = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

STATIC_DIR    = os.path.join(root_path, "static", "models")
MESHY_API_KEY = os.getenv("MESHY_API_KEY", "")
SKETCHFAB_KEY = os.getenv("SKETCHFAB_API_KEY", "")

# Hardcoded curated fallback map (for common Sri Lanka sites)
CURATED_FALLBACK = {
    "sigiriya":    "sigiriya.glb",
    "polonnaruwa": "polonnaruwa.glb",
    "kandy":       "kandy.glb",
    "anuradhapura": "anuradhapura.glb",
    "galle":       "galle.glb",
}

async def fetch_model(place: str) -> str:
    """
    V3 Architecture:
    1. Check AIAsset intelligence table for best existing model (curated or high-score AI)
    2. Check local curated fallback map
    3. Try AI 3D Generation (Meshy API)
    4. Try Search (Sketchfab API)
    5. Return placeholder
    """

    # 1. Asset Intelligence (DB search)
    existing_asset = get_best_asset(place)
    if existing_asset and os.path.exists(existing_asset):
        return existing_asset

    # 2. Admin Curated Fallback
    curated_path = get_curated_model(place)
    if curated_path and os.path.exists(curated_path):
        register_asset(place, curated_path, "curated", 1.0)
        return curated_path

    # Local hardcoded mapping
    slug = place.lower().strip()
    if slug in CURATED_FALLBACK:
        local_path = os.path.join(STATIC_DIR, CURATED_FALLBACK[slug])
        if os.path.exists(local_path):
            register_asset(place, local_path, "curated", 1.0)
            return local_path

    # 3. AI 3D Generation (Meshy)
    if MESHY_API_KEY:
        try:
            ai_path = await _generate_with_meshy(place)
            if ai_path:
                register_asset(place, ai_path, "ai_generated", 0.9)
                return ai_path
        except Exception as e:
            print(f"Meshy generation failed: {e}")

    # 4. Sketchfab API fallback
    if SKETCHFAB_KEY:
        try:
            sketchfab_path = await _fetch_from_sketchfab(place)
            if sketchfab_path:
                register_asset(place, sketchfab_path, "sketchfab", 0.6)
                return sketchfab_path
        except Exception:
            pass

    # 5. Last resort: placeholder model
    placeholder = os.path.join(STATIC_DIR, "placeholder.glb")
    return placeholder if os.path.exists(placeholder) else ""

async def _generate_with_meshy(place: str) -> str | None:
    """Generate a 3D model using Meshy AI text-to-3d API."""
    url = "https://api.meshy.ai/v1/text-to-3d"
    headers = {"Authorization": f"Bearer {MESHY_API_KEY}"}
    payload = {
        "prompt": f"A highly detailed 3D structure of {place}, historical monument, realistic architecture, optimized for AR",
        "mode": "preview", # 'preview' is faster for real-time
        "art_style": "realistic"
    }

    async with httpx.AsyncClient(timeout=30) as client:
        # Create Task
        res = await client.post(url, headers=headers, json=payload)
        task_id = res.json().get("result")
        if not task_id: return None

        # Poll for completion (max 60s for preview)
        for _ in range(12): 
            await asyncio.sleep(5)
            status_res = await client.get(f"{url}/{task_id}", headers=headers)
            task_data = status_res.json()
            if task_data.get("status") == "SUCCEEDED":
                model_url = task_data.get("model_urls", {}).get("glb")
                if not model_url: break

                # Download
                os.makedirs(STATIC_DIR, exist_ok=True)
                output_path = os.path.join(STATIC_DIR, f"ai_{place.lower().replace(' ', '_')}.glb")
                glb_data = await client.get(model_url)
                with open(output_path, "wb") as f:
                    f.write(glb_data.content)
                
                # --- Optimize ---
                opt_path = await asset_optimizer.compress_glb(output_path)
                return opt_path
            
            if task_data.get("status") == "FAILED":
                break

    return None

async def _fetch_from_sketchfab(place: str) -> str:
    search_url = "https://api.sketchfab.com/v3/models"
    headers    = {"Authorization": f"Token {SKETCHFAB_KEY}"}
    params     = {"q": place, "downloadable": True, "count": 1}

    async with httpx.AsyncClient(timeout=20) as client:
        res = await client.get(search_url, headers=headers, params=params)
        results = res.json().get("results", [])
        if not results:
            raise ValueError(f"No Sketchfab model found for {place}")

        model_uid    = results[0]["uid"]
        download_res = await client.get(
            f"{search_url}/{model_uid}/download", headers=headers
        )
        glb_url = download_res.json().get("gltf", {}).get("url")
        if not glb_url:
            raise ValueError("No GLB download URL")

        # Download the model
        os.makedirs(STATIC_DIR, exist_ok=True)
        safe_name   = place.lower().replace(" ", "_")
        output_path = os.path.join(STATIC_DIR, f"{safe_name}.glb")

        glb_data = await client.get(glb_url)
        with open(output_path, "wb") as f:
            f.write(glb_data.content)

        # --- Optimize ---
        opt_path = await asset_optimizer.compress_glb(output_path)
        return opt_path
