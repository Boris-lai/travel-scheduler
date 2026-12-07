"""測試裡常用的小工具"""


def signup(client, email="test@example.com", password="password123", name="測試"):
    """註冊（註冊完就是登入的狀態，client 會記住登入的 cookie）"""
    resp = client.post(
        "/api/signup", json={"email": email, "password": password, "name": name}
    )
    assert resp.status_code == 201
    return resp.json()
