from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_local_analysis_without_key(monkeypatch):
    monkeypatch.setenv("LLM_API_KEY", "")
    response = client.post("/analyze", json={
        "code": "def add(a, b):\n    return a + b",
        "language": "python",
        "mode": "review"
    })
    assert response.status_code == 200
    assert response.json()["provider"] == "local"
