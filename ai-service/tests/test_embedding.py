from fastapi.testclient import TestClient

from app.core.config import settings
from app.main import app

client = TestClient(app)
HEADERS = {"X-API-Key": settings.ai_service_api_key}


def test_health_check():
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "UP"


def test_text_embedding_and_similarity():
    r1 = client.post("/api/v1/embeddings/text", json={"text": "White wireless earbuds"}, headers=HEADERS)
    r2 = client.post("/api/v1/embeddings/text", json={"text": "White wireless earbuds"}, headers=HEADERS)
    assert r1.status_code == 200
    v1 = r1.json()["embedding"]
    v2 = r2.json()["embedding"]
    assert len(v1) == 384

    sim = client.post(
        "/api/v1/embeddings/similarity",
        json={"vector_a": v1, "vector_b": v2},
        headers=HEADERS,
    )
    assert sim.status_code == 200
    assert sim.json()["normalized_score"] == 100.0
