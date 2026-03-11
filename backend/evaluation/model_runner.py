"""
Model runner: interfaces with Ollama HTTP API for LLM inference.
Supports both local and cloud models.
"""
import os
import time
import httpx
from dotenv import load_dotenv

load_dotenv()

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")


async def list_available_models() -> list[dict]:
    """Fetch all available models from Ollama (local + cloud)."""
    models = []
    async with httpx.AsyncClient(timeout=30.0) as client:
        try:
            resp = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            if resp.status_code == 200:
                data = resp.json()
                for m in data.get("models", []):
                    model_name = m.get("name", "")
                    model_type = "cloud" if "cloud" in model_name.lower() else "local"
                    models.append({
                        "name": model_name,
                        "type": model_type,
                        "size": m.get("size", 0),
                        "parameter_size": m.get("details", {}).get("parameter_size", ""),
                        "family": m.get("details", {}).get("family", ""),
                        "quantization": m.get("details", {}).get("quantization_level", ""),
                    })
        except httpx.ConnectError:
            print("⚠️ Could not connect to Ollama. Is it running?")
        except Exception as e:
            print(f"⚠️ Error fetching models: {e}")
    return models


async def run_inference(model_name: str, prompt: str, system_prompt: str = None) -> dict:
    """
    Run inference on a model via Ollama's /api/generate endpoint.
    Returns the response text, timing info, and token count.
    """
    payload = {
        "model": model_name,
        "prompt": prompt,
        "stream": False,
    }
    if system_prompt:
        payload["system"] = system_prompt

    start_time = time.time()

    async with httpx.AsyncClient(timeout=300.0) as client:
        try:
            resp = await client.post(f"{OLLAMA_BASE_URL}/api/generate", json=payload)
            elapsed_ms = int((time.time() - start_time) * 1000)

            if resp.status_code == 200:
                data = resp.json()
                return {
                    "success": True,
                    "response_text": data.get("response", ""),
                    "response_time_ms": elapsed_ms,
                    "token_count": data.get("eval_count", 0),
                    "model": model_name,
                }
            else:
                return {
                    "success": False,
                    "error": f"Ollama returned status {resp.status_code}: {resp.text}",
                    "response_time_ms": elapsed_ms,
                    "model": model_name,
                }
        except httpx.ConnectError:
            return {
                "success": False,
                "error": "Could not connect to Ollama. Is it running on " + OLLAMA_BASE_URL + "?",
                "response_time_ms": 0,
                "model": model_name,
            }
        except httpx.ReadTimeout:
            elapsed_ms = int((time.time() - start_time) * 1000)
            return {
                "success": False,
                "error": "Request timed out after 300 seconds.",
                "response_time_ms": elapsed_ms,
                "model": model_name,
            }
        except Exception as e:
            elapsed_ms = int((time.time() - start_time) * 1000)
            return {
                "success": False,
                "error": str(e),
                "response_time_ms": elapsed_ms,
                "model": model_name,
            }


async def check_ollama_status() -> dict:
    """Check if Ollama is running and responsive."""
    async with httpx.AsyncClient(timeout=5.0) as client:
        try:
            resp = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            if resp.status_code == 200:
                data = resp.json()
                return {
                    "status": "online",
                    "model_count": len(data.get("models", [])),
                    "url": OLLAMA_BASE_URL,
                }
        except Exception:
            pass
    return {"status": "offline", "model_count": 0, "url": OLLAMA_BASE_URL}
