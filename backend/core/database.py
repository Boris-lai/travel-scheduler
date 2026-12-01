import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

# echo=True：學習用，把 SQLAlchemy 翻譯出來的 SQL 印在終端機
# 沒設定就印；正式環境在 .env.prod 寫 SQL_ECHO=false 關掉，記錄才不會被 SQL 塞滿
SQL_ECHO = os.getenv("SQL_ECHO", "true") == "true"
engine = create_engine(DATABASE_URL, echo=SQL_ECHO)
SessionLocal = sessionmaker(bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()   # 借出
    try:
        yield db          # 交給 API 函式使用
    finally:
        db.close()        # 不管成功還是出錯，都一定歸還
