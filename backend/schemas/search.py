from typing import Literal

from pydantic import BaseModel, Field

from schemas.destination import DestinationOut


class SearchIn(BaseModel):
    location: str = Field(min_length=1, max_length=50)


class SearchOut(BaseModel):
    location: str
    # need_login：沒登入，不能派 AI；limit_reached：今天的 AI 次數用完了
    status: Literal["completed", "processing", "need_login", "limit_reached"]
    task_id: str | None = None  # 交給背景處理時才會有
    message: str | None = None  # 沒派 AI 的原因（need_login、limit_reached 才有）
    destinations: list[DestinationOut]


class TaskStatusOut(BaseModel):
    status: Literal["processing", "completed", "failed"]
    added: int | None = None  # 完成時：新增了幾個景點
    error: str | None = None  # 失敗時：原因
