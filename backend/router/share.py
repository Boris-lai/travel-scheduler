import secrets

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from core.database import get_db
from core.dependencies import get_editable_trip
from models import ItineraryItem, Trip
from schemas.share import ExploreTripOut, PublicSetting, SharedTripOut, ShareOut

router = APIRouter()

EXPLORE_LIMIT = 6  # 首頁最多放幾個行程
PREVIEW_STOPS = 4  # 每張卡片最多列幾站


@router.post("/api/trips/{trip_id}/share", response_model=ShareOut)
def share_trip(
    trip: Trip = Depends(get_editable_trip),  # 能編輯這個行程的人才能分享（原專案漏了這一關）
    db: Session = Depends(get_db),
):
    """產生分享連結"""
    if trip.share_token is None:
        trip.share_token = secrets.token_urlsafe(16)
        db.commit()
    # 已經分享過：回同一串，之前傳出去的連結繼續有效
    return {"share_token": trip.share_token}


@router.delete("/api/trips/{trip_id}/share", status_code=204)
def stop_sharing(
    trip: Trip = Depends(get_editable_trip), db: Session = Depends(get_db)
):
    """停止分享：亂碼清掉，傳出去的連結就打不開了"""
    trip.share_token = None
    # 探索的卡片是連到分享頁的，連結沒了，也要從探索收回。
    # 之後再分享，也不會自己又跑回探索：要再打開一次開關
    trip.is_public = False
    db.commit()


@router.put("/api/trips/{trip_id}/public", response_model=PublicSetting)
def set_public(
    payload: PublicSetting,
    trip: Trip = Depends(get_editable_trip),
    db: Session = Depends(get_db),
):
    """公開到探索的開關：打開、關掉都走這裡"""
    if payload.is_public:
        # 探索的卡片要連到分享頁，所以要先有分享連結
        if trip.share_token is None:
            raise HTTPException(status_code=400, detail="先產生分享連結，才能公開到探索")
        # 放在首頁給所有人看的東西，要有人負責：沒登入建立的行程不能公開
        if trip.user_id is None:
            raise HTTPException(status_code=403, detail="登入之後才能公開到探索")
    trip.is_public = payload.is_public
    db.commit()
    return {"is_public": trip.is_public}


@router.get("/api/share/{share_token}", response_model=SharedTripOut)
def get_shared_trip(share_token: str, db: Session = Depends(get_db)):
    """看分享的行程：不用登入、不用鑰匙，有連結就能看，但只能看"""
    trip = db.scalar(select(Trip).where(Trip.share_token == share_token))
    if trip is None:
        raise HTTPException(status_code=404, detail="找不到這個分享，可能已經停止分享了")

    stmt = (
        select(ItineraryItem)
        .where(ItineraryItem.trip_id == trip.id)
        .order_by(ItineraryItem.day_index, ItineraryItem.position)
    )
    return {
        "title": trip.title,
        "days": trip.days,
        "start_date": trip.start_date,
        "items": db.scalars(stmt).all(),
    }


@router.get("/api/explore", response_model=list[ExploreTripOut])
def list_explore(db: Session = Depends(get_db)):
    """首頁「其他人的路線」：不用登入。只拿公開、還在分享、至少排了一站的行程，新的在前面"""
    # 「這個行程至少有一站」：itinerary_items 裡找得到這個行程的任何一列
    has_stop = select(ItineraryItem.id).where(
        ItineraryItem.trip_id == Trip.id).exists()
    stmt = (
        select(Trip)
        .where(
            Trip.is_public.is_(True),
            Trip.share_token.is_not(None),  # 停止分享時已經收回了，這裡再擋一次
            has_stop,
        )
        .order_by(Trip.id.desc())
        .limit(EXPLORE_LIMIT)
    )

    cards = []
    for trip in db.scalars(stmt).all():
        # 這個行程的每一站，照第幾天、第幾站排好（最多 6 個行程，就是最多再查 6 次）
        items = db.scalars(
            select(ItineraryItem)
            .where(ItineraryItem.trip_id == trip.id)
            .order_by(ItineraryItem.day_index, ItineraryItem.position)
        ).all()
        cards.append(
            {
                "share_token": trip.share_token,
                "title": trip.title,
                "days": trip.days,
                "start_date": trip.start_date,
                "stop_count": len(items),
                "stops": [
                    {"day_index": item.day_index,
                        "name": item.destination.place_name}
                    for item in items[:PREVIEW_STOPS]
                ],
            }
        )
    return cards
