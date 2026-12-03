import re
import time

from ddgs import DDGS
from ddgs.exceptions import DDGSException


# 閘門 1：這些網站不是旅遊部落格（社群、訂房、新聞、廣告…）
EXCLUDED_DOMAINS = [
    "google", "facebook", "youtube", "instagram", "wikipedia",
    "dcard", "ptt.cc", "mobile01",
    "klook", "kkday", "agoda", "booking", "tripadvisor", "trip.com", "getyourguide",
    "ettoday", "ltn", "udn", "chinatimes",
    "/aclick",
]
# 閘門 3：出現這些字，通常不是遊記
NEGATIVE_KEYWORDS = ["新聞", "徵才", "職缺", "租屋", "售票", "天氣", "旅行社"]
# 閘門 4：至少要出現一個旅遊相關的字
TRAVEL_KEYWORDS = ["景點", "遊記", "推薦", "行程", "攻略", "懶人包", "一日遊", "自由行"]

SEARCH_TRIES = 5  # 搜尋引擎時有時無（主機上大約一半會失敗），最多試幾次

SEARCH_TRIES = 5  # 搜尋引擎時有時無（主機上大約一半會失敗），最多試幾次


def search_web(query: str) -> list[dict]:
    """問搜尋引擎。沒有結果就等 2 秒再問，最多 SEARCH_TRIES 次"""
    for attempt in range(1, SEARCH_TRIES + 1):
        try:
            with DDGS() as ddgs:
                return ddgs.text(query, region="tw-tz",
                                 max_results=15, backend="auto")
        except DDGSException:
            print(f"⚠️ 第 {attempt} 次搜尋沒有結果，等 2 秒再試")
            time.sleep(2)
    # 不能回傳空的 []：那樣會被當成「這個地點挖光了」，冷卻 1 天
    raise RuntimeError("搜尋引擎暫時找不到文章，請稍後再試")


def find_blog_urls(location: str, limit: int = 3) -> list[str]:
    query = f"{location} 旅遊 景點 推薦 懶人包"
    results = search_web(query)

    urls = []
    for r in results:
        url = r["href"]
        text = re.sub(r"\s+", "", r["title"] + r["body"])  # 標題＋摘要，去掉所有空白

        if any(domain in url.lower() for domain in EXCLUDED_DOMAINS):  # 閘門 1
            continue
        if location not in text:  # 閘門 2：要提到這個地點
            continue
        if any(word in text for word in NEGATIVE_KEYWORDS):  # 閘門 3
            continue
        if not any(word in text for word in TRAVEL_KEYWORDS):  # 閘門 4
            continue

        urls.append(url)
        if len(urls) == limit:
            break
    return urls


if __name__ == "__main__":
    import sys

    for url in find_blog_urls(sys.argv[1]):
        print(url)
