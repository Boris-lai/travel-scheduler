# 後端的映像檔：FastAPI（uvicorn）、worker（celery）、資料庫遷移（alembic）都用這一個
FROM python:3.13.18-slim-trixie

# uv：跟你電腦上同一版。從 uv 官方的映像檔，把執行檔複製過來就好
COPY --from=ghcr.io/astral-sh/uv:0.12.2 /uv /usr/local/bin/uv

WORKDIR /app

# 先只複製套件清單、裝套件。之後只改程式、沒改套件時，這一層直接用上次的結果，快很多
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project

# 再複製程式（.dockerignore 列的東西不會被複製進來）
COPY . .

# 不用最高權限（root）跑：萬一程式有漏洞被利用，能動的東西比較少
RUN useradd --create-home appuser
USER appuser

# 指令先從 .venv 裡找（uvicorn、celery、alembic 都裝在那裡）；
# PYTHONUNBUFFERED：print 馬上送出，docker compose logs 才看得到
ENV PATH="/app/.venv/bin:$PATH" \
    PYTHONUNBUFFERED=1

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
