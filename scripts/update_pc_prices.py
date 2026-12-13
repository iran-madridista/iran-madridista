#!/usr/bin/env python3
"""Refresh a rotating slice of PC Builder price records from Torob's public search endpoint.

The endpoint is undocumented by Torob. This script makes low-rate read-only requests,
does not log in, bypass bot controls, or scrape merchant pages. If blocked, it stops.
"""
from __future__ import annotations
import json, re, time, urllib.parse, urllib.request, urllib.error
from datetime import datetime, timezone
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / "site/pc-builder/index.html"
OUT = ROOT / "site/pc-builder/data/prices.json"
BATCH_SIZE = 20
SLEEP_SECONDS = 1.2
MIN_MATCH = 0.62

def now_iso():
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")

def normalize(value):
    value = str(value or "").lower()
    value = value.replace("geforce", " ").replace("radeon", " ")
    value = re.sub(r"[^a-z0-9]+", " ", value)
    return " ".join(value.split())

def similarity(query, candidate):
    q, c = normalize(query), normalize(candidate)
    if not q or not c:
        return 0.0
    qt, ct = set(q.split()), set(c.split())
    token_score = len(qt & ct) / max(1, len(qt))
    seq_score = SequenceMatcher(None, q, c).ratio()
    # Strongly reward matching model-number tokens such as RTX 4070 or 990 PRO.
    qnums = {t for t in qt if any(ch.isdigit() for ch in t)}
    cnums = {t for t in ct if any(ch.isdigit() for ch in t)}
    if qnums and not qnums.issubset(cnums):
        return min(token_score, 0.35)
    return max(token_score * 0.8 + seq_score * 0.2, seq_score)

def search_torob(query):
    params = urllib.parse.urlencode({"q": query, "page": 0, "size": 30, "sort": "-supply", "source": "torob_search"})
    url = "https://api.torob.com/v4/base-product/search/?" + params
    request = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (compatible; PCBuilderIran/1.0; read-only price refresh)",
        "Accept": "application/json",
    })
    with urllib.request.urlopen(request, timeout=8) as response:
        payload = json.loads(response.read().decode("utf-8"))
    results = payload.get("results") or []
    best = None
    for row in results:
        if row.get("is_adv"):
            continue
        # stock_status is merchant/catalog metadata with undocumented values.
        # Do not silently drop valid offers based on guessed translations.
        status = str(row.get("stock_status") or "").strip()
        price = row.get("price")
        try:
            price = int(price)
        except (TypeError, ValueError):
            continue
        if price <= 0:
            continue
        title = " ".join(part for part in (row.get("name2") or "", row.get("name1") or "") if part)
        score = similarity(query, title)
        if score < MIN_MATCH:
            continue
        candidate = (score, price, row)
        if best is None or candidate[0] > best[0] or (candidate[0] == best[0] and candidate[1] < best[1]):
            best = candidate
    if not best:
        return None
    score, price, row = best
    key = row.get("random_key")
    return {
        "priceToman": price,
        "productUrl": f"https://torob.com/p/{key}/" if key else "https://torob.com/",
        "matchName": row.get("name2") or row.get("name1") or query,
        "matchScore": round(score, 3),
        "shopText": row.get("shop_text") or "",
        "condition": status or "نامشخص",
        "checkedAt": now_iso(),
        "source": "Torob",
    }

def main():
    source = HTML.read_text(encoding="utf-8")
    match = re.search(r"window\.PC_BUILDER_DATA\s*=\s*(\{.*?\});\s*</script>", source, re.S)
    if not match:
        raise SystemExit("Could not parse PC_BUILDER_DATA from index.html")
    catalog = json.loads(match.group(1))
    products = catalog.get("products") or []
    OUT.parent.mkdir(parents=True, exist_ok=True)
    state = {"provider": "Torob public search", "updatedAt": None, "cursor": 0, "prices": {}, "lastError": None}
    if OUT.exists():
        try:
            old = json.loads(OUT.read_text(encoding="utf-8"))
            if isinstance(old, dict):
                state.update(old)
        except Exception:
            pass
    if not products:
        raise SystemExit("Catalog has no products")
    cursor = int(state.get("cursor") or 0) % len(products)
    batch = []
    for offset in range(min(BATCH_SIZE, len(products))):
        item = products[(cursor + offset) % len(products)]
        if item.get("search") or item.get("name"):
            batch.append(item)
    prices = state.setdefault("prices", {})
    processed = 0
    blocked = None
    for item in batch:
        query = item.get("search") or item.get("name")
        try:
            price_record = search_torob(query)
            if price_record:
                prices[item["id"]] = price_record
            else:
                previous = prices.get(item["id"], {})
                if not (isinstance(previous, dict) and isinstance(previous.get("priceToman"), int) and previous.get("priceToman") > 0):
                    prices[item["id"]] = {"priceToman": None, "source": "Torob", "matchName": None}
                prices[item["id"]]["lastAttemptAt"] = now_iso()
                prices[item["id"]]["lastAttemptResult"] = "no_reliable_match"
            if price_record:
                prices[item["id"]]["lastAttemptAt"] = now_iso()
                prices[item["id"]]["lastAttemptResult"] = "matched"
            processed += 1
        except urllib.error.HTTPError as error:
            if error.code in (403, 429, 490):
                blocked = f"درخواست‌های قیمت‌گیری از سوی منبع موقتاً محدود شد (HTTP {error.code})؛ بدون تلاش برای دور زدن محدودیت متوقف شد."
                break
            blocked = f"خطای منبع قیمت (HTTP {error.code})"
            break
        except Exception as error:
            blocked = f"خطای دریافت قیمت: {type(error).__name__}"
            break
        time.sleep(SLEEP_SECONDS)
    if processed:
        state["cursor"] = (cursor + processed) % len(products)
        state["updatedAt"] = now_iso()
        state["lastError"] = blocked
        state["lastBatch"] = {"processed": processed, "catalogSize": len(products), "nextCursor": state["cursor"], "positivePrices": sum(1 for row in prices.values() if isinstance(row, dict) and isinstance(row.get("priceToman"), int) and row.get("priceToman") > 0)}
    elif blocked:
        state["lastError"] = blocked
    OUT.write_text(json.dumps(state, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Processed {processed}/{len(batch)} products; cache contains {len(prices)} records; cursor={state.get('cursor')}")
    if blocked:
        print("NOTICE: " + blocked)

if __name__ == "__main__":
    main()
