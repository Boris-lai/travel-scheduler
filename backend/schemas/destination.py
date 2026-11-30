from datetime import datetime

from pydantic import BaseModel, ConfigDict


# 出餐單：回給客人的景點資料
class DestinationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    place_name: str
    city_name: str | None
    description: str | None
    address: str | None
    google_place_id: str | None
    lat: float | None
    lng: float | None
    input_region: str | None
    geo_tags: str | None
    source: str
    created_at: datetime


# 景點的照片。Google 給的網址過一陣子就會失效，所以不存，每次都重新拿
class PhotoOut(BaseModel):
    url: str  # 照片網址
    author_name: str | None  # 拍照的人
    author_uri: str | None  # 拍照的人在 Google 地圖上的頁面
    maps_uri: str | None  # 這張照片在 Google 地圖上的頁面
