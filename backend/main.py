from fastapi import Depends, FastAPI
from sqlalchemy import text
from sqlalchemy.orm import Session

from core.database import get_db
from core.redis import redis_client
from router import auth, destinations, itinerary, legs, search, trips, places, share


app = FastAPI()

app.include_router(auth.router)
app.include_router(destinations.router)
app.include_router(search.router)
app.include_router(trips.router)
app.include_router(itinerary.router)
app.include_router(places.router)
app.include_router(legs.router)
app.include_router(share.router)

# 給監控（UptimeRobot）用：資料庫、Redis 都連得上，才回 ok。
# 任何一個連不上就會出錯（500），監控就知道網站有問題。
# 放在 /api 底下：從外面經過 Nginx → 前端 → 後端，整條路都會被檢查到


@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("select 1"))
    redis_client.pint()
    return {"status": "ok"}
