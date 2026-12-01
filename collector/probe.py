#!/usr/bin/env python3
"""게시판 구조 확인 도구. sources.yml 의 각 소스를 한 번 읽어
row/title/date 선택자가 몇 건을 잡는지와 첫 행의 HTML 조각을 보여 줍니다.

  python collector/probe.py            # 전체
  python collector/probe.py gimje_atc  # 하나만
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import collect as c  # noqa: E402
from bs4 import BeautifulSoup  # noqa: E402

only = sys.argv[1] if len(sys.argv) > 1 else None
for src in c.load_yaml(c.SOURCES)["sources"]:
    if only and src["id"] != only:
        continue
    print(f"\n=== {src['id']} ({src['name']})")
    if src.get("type") == "rss":
        rows = c.read_rss(src, 3)
        for r in rows:
            print("  ", r["posted"], r["title"][:60], r["url"])
        continue
    html = c.fetch(src["url"])
    if not html:
        print("   FETCH FAILED")
        continue
    soup = BeautifulSoup(html, "lxml")
    rows = soup.select(src["row"])
    print(f"   row '{src['row']}' -> {len(rows)}")
    if rows:
        first = next((r for r in rows if r.select_one("a")), rows[0])
        print("   first row html:", str(first)[:700].replace("\n", " "))
    parsed = c.read_html(src, 5)
    for r in parsed:
        print("  ", r["posted"], "|", r["title"][:60], "|", r["url"][:110])
