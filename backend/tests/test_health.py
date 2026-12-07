def test_health_ok(client):
    """資料庫、Redis 都正常：回 200 和 ok"""
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}
