from fastapi import APIRouter, Query

from schemas.leg import LegEstimate, TravelMode
from services.legs import estimate_leg

router = APIRouter()


@router.get("/api/legs/estimate", response_model=LegEstimate)
def leg_estimate(
    mode: TravelMode,
    from_lat: float = Query(ge=-90, le=90),
    from_lng: float = Query(ge=-180, le=180),
    to_lat: float = Query(ge=-90, le=90),
    to_lng: float = Query(ge=-180, le=180),
):
    # Google 出錯時 estimate_leg 自己會改用直線估算，這裡不用再接錯誤
    return estimate_leg(from_lat, from_lng, to_lat, to_lng, mode)
