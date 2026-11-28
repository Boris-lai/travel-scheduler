from datetime import date

from pydantic import BaseModel

from schemas.itinerary import ItineraryItemOut


# 出餐單：產生分享連結之後回的資料
class ShareOut(BaseModel):
    share_token: str


# 出餐單：分享頁看到的行程。只放「看」需要的東西：沒有行程編號、主人、鑰匙
class SharedTripOut(BaseModel):
    title: str
    days: int
    start_date: date | None
    items: list[ItineraryItemOut]  # 每一天的每一站，照第幾天、第幾站排好


# 點餐單＋出餐單：公開到探索的開關。送來要改成什麼，回去就是改好的樣子
class PublicSetting(BaseModel):
    is_public: bool


# 探索卡片上的一站：只要名字，和它在第幾天（決定圓點的路線色）
class ExploreStop(BaseModel):
    day_index: int
    name: str


# 出餐單：首頁「其他人的路線」的一張卡片。
# 跟分享頁一樣，不放行程編號和主人；點卡片用 share_token 打開分享頁
class ExploreTripOut(BaseModel):
    share_token: str
    title: str
    days: int
    start_date: date | None
    stop_count: int  # 總共幾站
    stops: list[ExploreStop]  # 前幾站，照順序
