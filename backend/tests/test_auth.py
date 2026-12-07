from helpers import signup


def test_signup_then_logged_in(client):
    """註冊完就是登入的狀態：/api/me 拿得到自己"""
    signup(client, email="boris@example.com")
    resp = client.get("/api/me")
    assert resp.json()["email"] == "boris@example.com"


def test_signup_same_email_twice(client):
    """同一個 Email 不能註冊兩次（大小寫不同也算同一個）"""
    signup(client, email="boris@example.com")
    resp = client.post(
        "/api/signup",
        json={"email": "Boris@Example.com",
              "password": "password123", "name": "B"},
    )
    assert resp.status_code == 409


def test_login_wrong_password(client):
    """密碼錯、Email 不存在：都回 401，而且訊息一樣（不讓別人試出誰有註冊）"""
    signup(client, email="boris@example.com")
    client.post("/api/logout")

    wrong_password = client.post(
        "/api/login", json={"email": "boris@example.com", "password": "wrong-password"}
    )
    no_such_user = client.post(
        "/api/login", json={"email": "nobody@example.com", "password": "password123"}
    )
    assert wrong_password.status_code == 401
    assert no_such_user.status_code == 401
    assert wrong_password.json() == no_such_user.json()


def test_logout(client):
    """登出之後，/api/me 回 null"""
    signup(client)
    client.post("/api/logout")
    assert client.get("/api/me").json() is None
