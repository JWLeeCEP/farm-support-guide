#!/usr/bin/env python3
"""농정나침반 수집기

매일 한 번 실행되어
  1. collector/sources.yml 에 적힌 게시판(RSS 또는 HTML 목록)을 읽고
  2. 지원사업으로 보이는 공고만 골라 마감일·분야·영농 단계를 추정하고
  3. data/programs.curated.json 의 사업 카드와 매칭하거나(같은 사업의 시·군 공고) 새 카드로 만든 뒤
  4. data/programs.js 를 다시 씁니다. (화면은 이 파일만 읽습니다)

수집 상태는 data/notices.json 에 남겨 다음 실행 때 중복 요청을 피합니다.

실행:  python collector/collect.py            (저장소 루트에서)
옵션:  --dry-run  파일을 쓰지 않고 결과만 출력
       --limit N  소스당 최대 N건만 (테스트용)
       --only ID  특정 소스만
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import re
import sys
import time
from pathlib import Path
from urllib.parse import urljoin

import feedparser
import requests
import yaml
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ROOT / "collector" / "sources.yml"
RULES = ROOT / "collector" / "rules.yml"
CURATED = ROOT / "data" / "programs.curated.json"
STATE = ROOT / "data" / "notices.json"
OUT = ROOT / "data" / "programs.js"

KST = dt.timezone(dt.timedelta(hours=9))
TODAY = dt.datetime.now(KST).date()
UA = "nongjeong-nachimban-collector/1.0 (+volunteer farm-subsidy guide; polite crawler, 1 req/2s)"
DELAY = 2.0          # 요청 간격(초)
TIMEOUT = 20
MAX_DETAIL = 120     # 한 번 실행에 본문을 열어 보는 새 공고 수 상한 (첫 실행 뒤에는 하루 몇 건 수준)
KEEP_AFTER_DEADLINE = 30   # 마감 후 보관 일수
KEEP_NO_DEADLINE = 90      # 마감일 없는 공고 보관 일수

log = lambda *a: print(*a, file=sys.stderr)


# ---------------------------------------------------------------- 유틸
def load_yaml(p: Path):
    with open(p, encoding="utf-8") as f:
        return yaml.safe_load(f) or {}


def load_json(p: Path, default):
    if not p.exists():
        return default
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def nid(url: str) -> str:
    return "n_" + hashlib.sha1(url.encode("utf-8")).hexdigest()[:10]


def clean(s: str | None) -> str:
    return re.sub(r"\s+", " ", (s or "")).strip()


_session = requests.Session()
_session.headers.update({"User-Agent": UA, "Accept-Language": "ko,en;q=0.5"})
_last = 0.0


def fetch(url: str) -> str | None:
    """예의 바른 GET. 실패하면 None."""
    global _last
    wait = DELAY - (time.time() - _last)
    if wait > 0:
        time.sleep(wait)
    for attempt in range(2):
        try:
            r = _session.get(url, timeout=TIMEOUT)
            _last = time.time()
            if r.status_code == 200:
                if not r.encoding or r.encoding.lower() in ("iso-8859-1", "ascii"):
                    r.encoding = r.apparent_encoding
                return r.text
            log(f"  ! {r.status_code} {url}")
            return None
        except requests.RequestException as e:
            log(f"  ! {e.__class__.__name__} {url}")
            time.sleep(3)
    return None


# ---------------------------------------------------------------- 날짜 추출
_DATE_FULL = re.compile(r"(20\d{2})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})")
_DATE_MD = re.compile(r"(?<![\d.])(\d{1,2})\s*[.\-/월]\s*(\d{1,2})\s*(?:일|\.)?(?![\d])")
_RANGE_END = re.compile(r"(?:~|∼|-|부터|까지)\s*([^\n]{0,30})")


_DATE_YY = re.compile(r"(?<![\d.])(\d{2})\.(\d{2})\.(\d{2})(?![\d])")   # 26.11.26 형식


def parse_posted(s: str) -> dt.date | None:
    s = s or ""
    m = _DATE_FULL.search(s)
    try:
        if m:
            return dt.date(int(m[1]), int(m[2]), int(m[3]))
        m = _DATE_YY.search(s)
        if m:
            return dt.date(2000 + int(m[1]), int(m[2]), int(m[3]))
    except ValueError:
        return None
    return None


def guess_deadline(text: str, posted: dt.date | None) -> dt.date | None:
    """본문/제목에서 접수 마감일을 추정한다.
    우선순위: '접수기간/신청기간 ... ~ 날짜' > '... 까지' > 제목의 '~ 날짜'."""
    if not text:
        return None
    base_year = (posted or TODAY).year
    t = text.replace("∼", "~").replace("～", "~")
    # 게시 메타(등록일·작성일·조회수 줄)의 날짜는 마감일 후보에서 제외
    t = re.sub(r"(등록일|작성일|게시일|작성일자|수정일)\s*[:：]?\s*20\d{2}\s*[.\-/년]\s*\d{1,2}\s*[.\-/월]\s*\d{1,2}\.?", " ", t)

    def to_date(y, m, d):
        try:
            return dt.date(int(y), int(m), int(d))
        except ValueError:
            return None

    cands: list[dt.date] = []
    # 1) 기간 문구 주변
    for km in re.finditer(r"(접수\s*기간|신청\s*기간|모집\s*기간|접수|신청|모집)\s*[:：]?\s*([^\n]{0,80})", t):
        seg = km.group(2)
        tail = seg.split("~")[-1] if "~" in seg else seg
        m = _DATE_FULL.search(tail) or _DATE_MD.search(tail)
        if m:
            d = to_date(m[1], m[2], m[3]) if len(m.groups()) == 3 else to_date(base_year, m[1], m[2])
            if d:
                cands.append(d)
    # 2) '까지'
    for m in re.finditer(r"([^\n]{0,25})까지", t):
        seg = m.group(1)
        mm = _DATE_FULL.search(seg) or _DATE_MD.search(seg)
        if mm:
            d = to_date(mm[1], mm[2], mm[3]) if len(mm.groups()) == 3 else to_date(base_year, mm[1], mm[2])
            if d:
                cands.append(d)
    # 3) '~ 날짜' 일반
    for m in re.finditer(r"~\s*([^\n]{0,20})", t):
        mm = _DATE_FULL.search(m.group(1)) or _DATE_MD.search(m.group(1))
        if mm:
            d = to_date(mm[1], mm[2], mm[3]) if len(mm.groups()) == 3 else to_date(base_year, mm[1], mm[2])
            if d:
                cands.append(d)
    if not cands:
        return None
    # 게시일보다 앞선 날짜는 다음 해로 해석 (연말 공고의 1월 마감 등)
    fixed = []
    for d in cands:
        if posted and d < posted - dt.timedelta(days=3) and d.year == base_year:
            d = d.replace(year=d.year + 1)
        fixed.append(d)
    # 게시일보다 뒤이면서 가장 가까운 날짜를 마감으로 본다(게시일 당일·너무 먼 날짜는 제외)
    lo = posted or TODAY
    ok = [d for d in fixed if lo < d <= lo + dt.timedelta(days=400)]
    return min(ok) if ok else None


# ---------------------------------------------------------------- 분류
def classify(title: str, body: str, rules: dict) -> dict:
    text = (title + " " + body[:1500]).lower()
    fields = [k for k, kws in rules.get("fields", {}).items() if any(w.lower() in text for w in kws)]
    stages = [k for k, kws in rules.get("stages", {}).items() if any(w.lower() in text for w in kws)]
    type_ = next((k for k, kws in rules.get("types", {}).items() if any(w.lower() in title.lower() for w in kws)), "공고")
    age = None
    m = re.search(r"만?\s*(\d{2})\s*세\s*(이하|미만)", text)
    if m:
        hi = int(m[1]) - (1 if m[2] == "미만" else 0)
        age = {"min": 18, "max": hi}
    m = re.search(r"만?\s*(\d{2})\s*세\s*이상", text)
    if m:
        age = {"min": int(m[1]), "max": (age or {}).get("max", 120)}
    if not stages:
        stages = ["start", "settle", "grow", "hand"]
    facility = any(w in text for w in rules.get("facility", []))
    return {"fields": fields, "stages": stages, "type": type_, "age": age, "facility": facility}


def is_support(title: str, rules: dict) -> bool:
    t = title.lower()
    if any(w.lower() in t for w in rules.get("exclude", [])):
        return False
    return any(w.lower() in t for w in rules.get("include", []))


# ---------------------------------------------------------------- 소스 읽기
def read_rss(src: dict, limit: int | None) -> list[dict]:
    feed = feedparser.parse(src["rss"], request_headers={"User-Agent": UA})
    rows = []
    for e in feed.entries[: limit or None]:
        posted = None
        if getattr(e, "published_parsed", None):
            posted = dt.date(*e.published_parsed[:3])
        rows.append({"title": clean(e.get("title")), "url": e.get("link"), "posted": posted,
                     "summary": clean(BeautifulSoup(e.get("summary", ""), "lxml").get_text(" "))})
    return rows


def read_html(src: dict, limit: int | None) -> list[dict]:
    html = fetch(src["url"])
    if not html:
        return []
    soup = BeautifulSoup(html, "lxml")
    rows = []
    row_must = re.compile(src["row_must"]) if src.get("row_must") else None
    seen: set[str] = set()
    for tr in soup.select(src["row"])[: limit or None]:
        row_text = tr.get_text(" ")
        if row_must and not row_must.search(row_text):
            continue
        a = tr.select_one(src["title"])
        if a is not None and a.name != "a":
            a = a.find("a") or a.find_parent("a")
        if not a:
            continue
        summary = ""
        sm = tr.select_one(src["summary"]) if src.get("summary") else None
        if sm:
            summary = clean(sm.get_text(" "))
        # 제목: title 속성(정읍처럼 본문이 '..'로 잘린 경우) > <strong> > 링크 텍스트. 아이콘·메타 텍스트는 제거
        for junk in a.select(".ico_file, .icon_file, .hidden, em.info, p.txt, span.txt, .cate, .icon-new"):
            junk.decompose()
        strong = a.find("strong")
        text = clean(strong.get_text(" ")) if strong else clean(a.get_text(" "))
        attr = clean(a.get("title"))
        title = attr if attr and (len(attr) > len(text) or text.endswith("..")) else text
        title = re.sub(r"^\[[^\]]{1,12}\]\s*", "", title)   # [공지] [농업기술] 같은 머리표 제거
        href = a.get("href") or ""
        url = None
        if src.get("link_mode") == "javascript" and src.get("detail_pattern"):
            m = re.search(r"\(([^)]*)\)", href + (a.get("onclick") or ""))
            args = [x.strip(" '\"") for x in m.group(1).split(",")] if m else []
            try:
                url = src["detail_pattern"].format(*args)
            except (IndexError, KeyError):
                url = None
        elif href and not href.startswith("javascript"):
            url = urljoin(src["url"], href)
        if not url or not title or url in seen:
            continue
        seen.add(url)
        posted = None
        if src.get("date"):
            d = tr.select_one(src["date"])
            posted = parse_posted(d.get_text(" ")) if d else None
        if posted is None:   # 날짜 칸을 못 찾으면 행 전체 텍스트에서 날짜 모양을 찾는다
            posted = parse_posted(re.sub(r"\d{5,}", " ", row_text))
        rows.append({"title": title, "url": url, "posted": posted, "summary": summary})
    return rows


def read_detail(url: str, src: dict) -> str:
    html = fetch(url)
    if not html:
        return ""
    soup = BeautifulSoup(html, "lxml")
    for tag in soup(["script", "style", "select"]):
        tag.decompose()
    # 1) 알려진 본문 선택자를 먼저 (정리 전에: 메뉴처럼 보이는 래퍼 안에 본문이 있는 CMS가 있다)
    selectors = [src["body"]] if src.get("body") else []
    selectors.append(COMMON_BODY)
    for sel in selectors:
        node = soup.select_one(sel)
        if node and len(node.get_text(" ", strip=True)) > 20:
            return clean(node.get_text(" "))[:4000]
    # 2) 못 찾으면 내비게이션·푸터를 걷어내고 본문다운 블록을 추정
    for tag in soup(["nav", "header", "footer", "aside"]):
        tag.decompose()
    for tag in soup.select("[class*=gnb], [class*=lnb], [class*=snb], [class*=menu], [class*=footer], [class*=sitelink], [class*=quick], [class*=banner], [id*=gnb], [id*=footer], [class*=paging], [class*=pagination], [class*=share], [class*=sns]"):
        tag.decompose()
    return extract_body(soup)[:4000]


# 지자체 CMS에서 흔한 본문 컨테이너. 소스별 body 선택자가 없거나 안 맞을 때 차례로 시도
COMMON_BODY = ", ".join([
    ".bbsview-con", ".bbstxt", ".bbs_view", ".bbs_con", "td.bbs_content", ".bbs_content", ".view_table", ".board-view-default",
    ".view-con", ".view_con", ".view_cont",
    "._contentBuilder .view",
    ".board_view .content", ".board_view .cont", ".contents_view", ".post_view .content", ".bbs_view .con",
    ".artclView", ".artclContent", "._artclContent", ".view-contents", ".boardView .cont", ".view_body", ".bbs_body",
])


def extract_body(soup: BeautifulSoup) -> str:
    """본문 컨테이너 추정: 글자는 많고 링크 글자는 적은 블록을 고른다 (readability 간이판)."""
    best, best_score = None, 0
    for el in soup.find_all(["article", "td", "div", "section"]):
        text = el.get_text(" ", strip=True)
        n = len(text)
        if n < 80 or n > 20000:
            continue
        links = sum(len(a.get_text(" ", strip=True)) for a in el.find_all("a"))
        # 자식 중 더 작은 블록이 같은 본문을 담고 있으면 그쪽이 뽑히도록 길이에 약한 벌점
        score = (n - 4 * links) - 0.05 * n
        if score > best_score:
            best, best_score = el, score
    return clean(best.get_text(" ")) if best else ""


def full_title(url: str, short: str) -> str | None:
    """목록에서 '...'로 잘린 제목을 상세 페이지 제목으로 보완한다."""
    html = fetch(url)
    if not html:
        return None
    soup = BeautifulSoup(html, "lxml")
    head = short.rstrip(".… ")[:6]
    og = soup.select_one("meta[property='og:title']")
    cands = [og["content"]] if og and og.get("content") else []
    cands += [h.get_text(" ") for h in soup.select("h2, h3, h4, .title, .subject, .tit")]
    for t in cands:
        t = clean(t)
        if head and t.startswith(head) and len(t) > len(short.rstrip(".… ")):
            return t
    return None


# ---------------------------------------------------------------- 메인
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--limit", type=int, default=None)
    ap.add_argument("--only", default=None)
    args = ap.parse_args()

    sources = [s for s in load_yaml(SOURCES).get("sources", []) if s.get("enabled", True)]
    if args.only:
        sources = [s for s in sources if s["id"] == args.only]
    rules = load_yaml(RULES)
    curated = load_json(CURATED, {"programs": []})
    state = load_json(STATE, {"notices": {}})
    notices: dict[str, dict] = state["notices"]

    detail_budget = MAX_DETAIL
    stats = {"sources": 0, "rows": 0, "new": 0, "failed": []}
    for src in sources:
        stats["sources"] += 1
        log(f"[{src['id']}] {src['name']}")
        try:
            rows = read_rss(src, args.limit) if src.get("type") == "rss" else read_html(src, args.limit)
        except Exception as e:  # 소스 하나가 깨져도 전체는 계속
            log(f"  ! parse error {e!r}")
            rows = []
        if not rows:
            stats["failed"].append(src["id"])
        for r in rows:
            stats["rows"] += 1
            if not is_support(r["title"], rules):
                continue
            if src.get("title_must") and not any(k in r["title"] for k in src["title_must"]):
                continue   # 전 부서 공용 게시판: 농업 관련 제목만
            key = nid(r["url"])
            n = notices.get(key)
            if n is None and r.get("posted") and r["posted"] < TODAY - dt.timedelta(days=120):
                continue   # 넉 달 넘은 옛 공고는 본문도 열지 않는다
            if n is None:
                body = r.get("summary") or ""
                if src.get("fetch_detail", True) and detail_budget > 0:
                    body = read_detail(r["url"], src) or body
                    detail_budget -= 1
                    if re.search(r"(\.\.\.|…)$", r["title"]):
                        r["title"] = full_title(r["url"], r["title"]) or r["title"]
                cls = classify(r["title"], body, rules)
                deadline = guess_deadline(r["title"] + "\n" + body, r.get("posted"))
                n = {
                    "id": key, "source": src["id"], "title": r["title"], "url": r["url"],
                    "posted": r["posted"].isoformat() if r.get("posted") else None,
                    "first_seen": TODAY.isoformat(),
                    "region": src.get("region", "전국"), "sigungu": src.get("sigungu"),
                    "agency": src.get("agency") or src["name"], "agencyType": src.get("agencyType", "local"),
                    "deadline": deadline.isoformat() if deadline else None,
                    "summary": body[:240], **cls,
                }
                notices[key] = n
                stats["new"] += 1
            n["last_seen"] = TODAY.isoformat()

    # 보관 기간 지난 공고, 규칙이 바뀌어 더는 지원사업으로 안 보는 공고는 숨김 처리
    # (지우지 않고 남겨 두어야 다음 실행에서 같은 공고를 다시 열어 보지 않는다. 1년 뒤 완전 삭제)
    for key in list(notices):
        n = notices[key]
        if dt.date.fromisoformat(n["first_seen"]) < TODAY - dt.timedelta(days=365):
            del notices[key]
            continue
        hidden = not is_support(n["title"], rules)
        if n.get("deadline"):
            hidden = hidden or dt.date.fromisoformat(n["deadline"]) < TODAY - dt.timedelta(days=KEEP_AFTER_DEADLINE)
        else:
            hidden = hidden or dt.date.fromisoformat(n["first_seen"]) < TODAY - dt.timedelta(days=KEEP_NO_DEADLINE)
        n["hidden"] = hidden
    visible = {k: n for k, n in notices.items() if not n.get("hidden")}

    # 사업 카드와 매칭
    programs = []
    matched: set[str] = set()
    for p in curated["programs"]:
        p = dict(p)
        kws = [k.lower() for k in p.get("match", [])]
        p["notices"] = []
        for n in sorted(visible.values(), key=lambda x: x.get("deadline") or "9999"):
            if kws and any(k in n["title"].lower() for k in kws):
                p["notices"].append({"title": n["title"], "url": n["url"], "sigungu": n.get("sigungu"),
                                     "region": n.get("region"), "deadline": n.get("deadline"), "posted": n.get("posted")})
                matched.add(n["id"])
        p.pop("match", None)
        programs.append(p)

    # 매칭되지 않은 공고 → 자동 수집 카드
    for n in visible.values():
        if n["id"] in matched:
            continue
        programs.append({
            "id": n["id"], "name": n["title"], "agency": n["agency"], "agencyType": n["agencyType"],
            "region": n["region"], "sigungu": n.get("sigungu"), "type": n["type"],
            "fields": n["fields"], "stages": n["stages"], "age": n.get("age"), "facility": n.get("facility", False),
            "target": "", "content": n.get("summary", ""), "limit": "", "apply": n["agency"],
            "period": f"게시 {n['posted'] or '-'}", "deadline": n.get("deadline"), "always": False,
            "link": n["url"], "basis": "게시판 자동 수집(검수 전) · 원문 확인 필요", "docs": [], "review": True,
            "first_seen": n["first_seen"],
        })

    log(f"sources {stats['sources']} rows {stats['rows']} new {stats['new']} visible {len(visible)} (state {len(notices)}) failed {stats['failed']}")
    if args.dry_run:
        for p in programs:
            if p.get("review"):
                print(f"  [{p.get('sigungu') or p['region']}] {p['name']}  마감 {p['deadline']}  {p['fields']}")
        return

    payload = json.dumps(programs, ensure_ascii=False, indent=1)
    OUT.write_text(
        "/* 자동 생성 파일 — collector/collect.py 가 매일 다시 씁니다. 사업 카드 원본은 data/programs.curated.json */\n"
        f'window.PROGRAMS_UPDATED = "{TODAY.isoformat()}";\n'
        f"window.PROGRAMS_STATS = {json.dumps({'sources': stats['sources'], 'notices': len(visible), 'failed': stats['failed']}, ensure_ascii=False)};\n"
        f"window.PROGRAMS = {payload};\n", encoding="utf-8")
    STATE.write_text(json.dumps({"updated": TODAY.isoformat(), "notices": notices}, ensure_ascii=False, indent=1), encoding="utf-8")
    log(f"wrote {OUT.relative_to(ROOT)} ({len(programs)} cards)")


if __name__ == "__main__":
    main()
