import hashlib
import math
import numpy as np


def deterministic_mock_vector(seed_text: str, dim: int) -> list[float]:
    """Generate a reproducible L2-normalized vector for fast local dev & CI testing."""
    digest = hashlib.sha256(seed_text.encode("utf-8")).digest()
    seed = int.from_bytes(digest[:8], "big")
    rng = np.random.default_rng(seed)
    vec = rng.standard_normal(dim)
    norm = np.linalg.norm(vec)
    if norm == 0:
        return [0.0] * dim
    return (vec / norm).astype(float).tolist()


def cosine_similarity(vec_a: list[float], vec_b: list[float]) -> tuple[float, float]:
    """Return (raw cosine similarity [-1, 1], normalized score [0, 100])."""
    if len(vec_a) != len(vec_b) or len(vec_a) == 0:
        raise ValueError("Vectors must be non-empty and have identical dimensions")

    a = np.asarray(vec_a, dtype=np.float64)
    b = np.asarray(vec_b, dtype=np.float64)
    denom = float(np.linalg.norm(a) * np.linalg.norm(b))
    if math.isclose(denom, 0.0):
        return 0.0, 0.0

    cos = float(np.clip(np.dot(a, b) / denom, -1.0, 1.0))
    normalized = round(((cos + 1.0) / 2.0) * 100.0, 2)
    return round(cos, 6), normalized
