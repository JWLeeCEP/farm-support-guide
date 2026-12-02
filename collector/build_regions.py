#!/usr/bin/env python3
"""기상청 단기예보 격자·위경도 표(collector/kma_grid_latlon.csv)를 화면용 data/regions.js 로 바꿉니다.

원본: 기상청 '단기예보 조회서비스 오픈API 활용가이드' 첨부 "격자_위경도" 표 (data.go.kr). 읍·면·동 3,500여 곳과
시·군·구, 시·도 중심 좌표(위경도)와 동네예보 격자(nx, ny)가 들어 있습니다. 행정구역이 바뀌면 새 표로 바꿔 넣고 다시 돌립니다.

사용:  python collector/build_regions.py
출력:  data/regions.js  →  window.REGIONS = [[시도(약칭), 시군구, 읍면동, 위도, 경도, nx, ny, 행정구역코드], ...]
       행정구역코드(10자리)는 에너지기상 플랫폼 예측 API의 admdstCd 로 그대로 씁니다.
"""
import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "collector" / "kma_grid_latlon.csv"
OUT = ROOT / "data" / "regions.js"

SHORT = {
    "서울특별시": "서울", "부산광역시": "부산", "대구광역시": "대구", "인천광역시": "인천", "광주광역시": "광주",
    "대전광역시": "대전", "울산광역시": "울산", "세종특별자치시": "세종", "경기도": "경기", "강원특별자치도": "강원",
    "강원도": "강원", "충청북도": "충북", "충청남도": "충남", "전북특별자치도": "전북", "전라북도": "전북",
    "전라남도": "전남", "경상북도": "경북", "경상남도": "경남", "제주특별자치도": "제주",
}
SKIP_SIDO = {"이어도"}


def main():
    rows = []
    with SRC.open(encoding="utf-8-sig", newline="") as f:
        rd = csv.DictReader(f)
        for r in rd:
            if r.get("구분") != "kor":
                continue
            sido = (r.get("1단계") or "").strip()
            if not sido or sido in SKIP_SIDO:
                continue
            sgg = (r.get("2단계") or "").strip()
            emd = (r.get("3단계") or "").strip()
            try:
                lat = round(float(r["위도(초/100)"]), 4)
                lon = round(float(r["경도(초/100)"]), 4)
                nx, ny = int(r["격자 X"]), int(r["격자 Y"])
                code = str(r["행정구역코드"]).strip()
            except (KeyError, ValueError):
                continue
            rows.append([SHORT.get(sido, sido), sgg, emd, lat, lon, nx, ny, code])
    # 시도 → 시군구 → 읍면동 순으로 정렬 (상위 단위가 먼저 오도록 빈 값은 앞으로)
    rows.sort(key=lambda x: (x[0], x[1], x[2]))
    n_emd = sum(1 for x in rows if x[2])
    js = ("/* 자동 생성 파일 — collector/build_regions.py 가 collector/kma_grid_latlon.csv(기상청 단기예보 격자·위경도 표)로 만듭니다. */\n"
          "window.REGIONS = " + json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + ";\n")
    OUT.write_text(js, encoding="utf-8")
    print(f"{OUT.relative_to(ROOT)}: {len(rows)}행 (읍면동 {n_emd}, 시군구·시도 {len(rows) - n_emd}), {OUT.stat().st_size // 1024} KB", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
