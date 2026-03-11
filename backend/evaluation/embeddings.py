"""
Embedding-based semantic similarity using sentence-transformers.
Uses all-MiniLM-L6-v2 (lightweight, ~80MB, runs on CPU).
"""
import numpy as np
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity

# Lazy-loaded singleton
_model = None


def _get_model():
    global _model
    if _model is None:
        print("📦 Loading sentence-transformer model (all-MiniLM-L6-v2)...")
        _model = SentenceTransformer("all-MiniLM-L6-v2")
        print("✅ Embedding model loaded.")
    return _model


def compute_embedding(text: str) -> np.ndarray:
    """Compute embedding vector for a single text."""
    model = _get_model()
    return model.encode([text])[0]


def compute_similarity(text_a: str, text_b: str) -> float:
    """
    Compute cosine similarity between two texts.
    Returns a float between 0 and 1.
    """
    if not text_a or not text_b:
        return 0.0

    model = _get_model()
    embeddings = model.encode([text_a, text_b])
    sim = cosine_similarity([embeddings[0]], [embeddings[1]])[0][0]
    return float(max(0.0, min(1.0, sim)))


def compute_batch_similarity(reference: str, candidates: list[str]) -> list[float]:
    """
    Compute cosine similarity of multiple candidates against a single reference.
    Returns list of similarity scores.
    """
    if not reference or not candidates:
        return [0.0] * len(candidates)

    model = _get_model()
    ref_emb = model.encode([reference])
    cand_embs = model.encode(candidates)
    sims = cosine_similarity(ref_emb, cand_embs)[0]
    return [float(max(0.0, min(1.0, s))) for s in sims]
