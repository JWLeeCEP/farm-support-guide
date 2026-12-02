#!/usr/bin/env python3
"""기상청 재생에너지 기상정보 플랫폼(energy.kma.go.kr)의 ASOS 관측값을 받아 data/obs.js 를 씁니다.

- 관측소 목록(위경도)과 가장 최근 정시 관측값(기온·습도·풍향·풍속·운량·일사·일조·강수)을 한 파일에 담습니다.
- 브라우저에서 이 사이트를 직접 부를 수 없어서(CORS 미지원) 서버(GitHub Actions)가 대신 받아 둡니다.
- 사용:  python collector/weather.py            # data/obs.js 갱신
        python collector/weather.py --dry-run  # 파일 안 쓰고 결과만 출력
"""
import json
import sys
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "obs.js"
BASE = "https://energy.kma.go.kr/kmaem/portal"
META_URL = BASE + "/map/api/meta-map-solar-obs.do"
OBS_URL = BASE + "/solar/observation/api/infos.do?stnNo=0&obdDt={dt}&isDs=false"
HEADERS = {"User-Agent": "Mozilla/5.0 (farm-weather-collector; +https://github.com/JWLeeCEP/farm-support-guide)"}
KST = timezone(timedelta(hours=9))

# 플랫폼 필드명 → 짧은 키 (화면에서 쓰는 이름)
FIELDS = {
    "obdTaVal": "ta",    # 기온 ℃
    "obdHmVal": "hm",    # 상대습도 %
    "obdWdVal": "wd",    # 풍향 °
    "obdWsVal": "ws",    # 풍속 m/s
    "obdTcaVal": "tca",  # 전운량 (0~10)
    "obdLmcaVal": "lmca",  # 중하층운량 (0~10)
    "obdSiVal": "si",    # 일사 W/m²
    "obdSsVal": "ss",    # 일조 (시간)
    "obdRnVal": "rn",    # 강수량 mm
}


def get_json(url, tries=3):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(2 * (i + 1))
    raise RuntimeError(f"요청 실패: {url} ({last})")


def fetch_stations():
    meta = get_json(META_URL)
    out = []
    for p in meta.get("points") or []:
        if p.get("latVal") is None or p.get("lonVal") is None:
            continue
        out.append({"no": int(p["stnNo"]), "name": p.get("stnNm") or str(p["stnNo"]),
                    "lat": round(float(p["latVal"]), 5), "lon": round(float(p["lonVal"]), 5)})
    out.sort(key=lambda s: s["no"])
    return out


def fetch_latest_obs(now):
    """현재 정시부터 최대 6시간 거슬러 올라가며, 관측소가 가장 많이 들어온 시각을 고릅니다."""
    best = None
    for back in range(0, 7):
        t = (now - timedelta(hours=back)).replace(minute=0, second=0, microsecond=0)
        dt = t.strftime("%Y%m%d%H00")
        try:
            data = get_json(OBS_URL.format(dt=dt)).get("data") or []
        except RuntimeError as e:
            print(f"  {dt}: {e}", file=sys.stderr)
            continue
        rows = {}
        for d in data:
            rec = {k: d[f] for f, k in FIELDS.items() if d.get(f) is not None}
            if rec:
                rows[int(d["stnNo"])] = rec
        print(f"  {dt}: 관측소 {len(rows)}곳", file=sys.stderr)
        if rows and (best is None or len(rows) > len(best[1]) * 1.2):
            best = (t, rows)
        # 최신 시각에 충분히 들어와 있으면 그것으로 확정
        if best and len(best[1]) >= 80:
            break
    return best


def main():
    dry = "--dry-run" in sys.argv
    now = datetime.now(KST)
    print("관측소 목록 읽는 중…", file=sys.stderr)
    stations = fetch_stations()
    print(f"  {len(stations)}곳", file=sys.stderr)
    print("최근 관측값 찾는 중…", file=sys.stderr)
    best = fetch_latest_obs(now)
    if not best:
        print("관측값을 받지 못했습니다.", file=sys.stderr)
        return 1
    obs_time, rows = best
    payload = {
        "fetched": now.strftime("%Y-%m-%dT%H:%M+09:00"),
        "time": obs_time.strftime("%Y-%m-%dT%H:%M+09:00"),
        "source": "기상청 재생에너지 기상정보 플랫폼 · ASOS",
        "stations": stations,
        "obs": {str(k): v for k, v in sorted(rows.items())},
    }
    js = ("/* 자동 생성 파일 — collector/weather.py 가 매시간 다시 씁니다. 기상청 ASOS 정시 관측값. */\n"
          "window.OBS = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n")
    if dry:
        print(js[:1500])
        return 0
    OUT.write_text(js, encoding="utf-8")
    print(f"{OUT.relative_to(ROOT)} 저장: 관측 {obs_time:%Y-%m-%d %H:%M} KST, {len(rows)}곳", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
