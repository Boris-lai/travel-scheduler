import requests

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select

from sqlalchemy.orm import Session

from core.database import get_db
from models import Destination
from schemas.destination import DestinationOut, PhotoOut
from services.places import place_photo

router = APIRouter()


@router.get("/api/destinations", response_model=list[DestinationOut])
def list_destinations(db: Session = Depends(get_db)):
    return db.scalars(select(Destination).order_by(Destination.id)).all()


@router.get(
    "/api/destinations/{destination_id}/photo", response_model=PhotoOut | None
)
def destination_photo(destination_id: int, db: Session = Depends(get_db)):
    destination = db.get(Destination, destination_id)
    if destination is None:
        raise HTTPException(status_code=404, detail="找不到這個景點")
    if not destination.google_place_id:
        return None  # 沒有 Google 的地點 id，就沒辦法問照片
    try:
        return place_photo(destination.google_place_id)
    except requests.RequestException:
        raise HTTPException(status_code=502, detail="Google 照片拿不到，請稍後再試")
