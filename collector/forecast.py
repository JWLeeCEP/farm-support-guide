#!/usr/bin/env python3
"""기상청 재생에너지 기상정보 플랫폼(energy.kma.go.kr) '태양광 > 기상 예측'의 읍·면·동 예측 시계열을 받아 data/fc/*.json 을 씁니다.

플랫폼의 예측 지도는 읍·면·동 코드(admdstCd)마다 KIM 수치모델 예측값(기온·습도·수평면일사량·운량)을 1시간 간격으로
줍니다. 브라우저에서 다른 사이트가 직접 부를 수 없어서(CORS 미지원) 이 스크립트가 서버(GitHub Actions)에서 대신 받아
시·군·구 단위 JSON 파일로 저장하고, 화면(weather.html)은 그 파일만 읽습니다.

API 한 번에 요소 하나만 받을 수 있어서 요청 수 = (읍·면·동 + 시·군·구 수) × 요소 수 입니다. 전국(약 3,800곳) × 6요소는
약 23,000요청이고 요청 하나가 1초쯤 걸려서, 여러 지역을 동시에(workers, 기본 6) 받습니다. 그래도 한 번에 1시간 남짓 걸립니다.
collector/forecast_regions.json 의 sido 가 "all" 이면 전국, 약칭 목록이면 그 시·도만 받습니다.

사용:  python collector/forecast.py                 # 설정 파일의 지역 전체
       python collector/forecast.py --sgg 남원시    # 시·군 하나만 (시험용)
       python collector/forecast.py --sido 제주     # 시·도 하나만
       python collector/forecast.py --limit 3       # 처음 3곳만 (시험용)
       python collector/forecast.py --workers 2     # 동시 요청 수 (설정 파일 대신)
출력:  data/fc/<시군구코드 앞 5자리>.js  (window.FC["52190"] = {...}; 더블클릭으로 연 파일에서도 읽히도록 JS 형식)
       이 폴더는 git 에 넣지 않습니다. GitHub Actions 가 수집 뒤 fc-data 브랜치에 덮어써 두고, 배포할 때 거기서 가져옵니다.
       { "model": "FOD_03", "modelName": "KIM-지역", "fetched": "...", "elements": {...},
         "areas": { "<행정구역코드>": { "name": "전북 남원시 운봉읍", "t0": "2026-12-01T10:00", "n": 120,
                                       "ta": [...], "hm": [...], "si": [...], "cl": [...], "cm": [...], "ch": [...] } } }
"""
import argparse
import json
import sys
import threading
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REGIONS_JS = ROOT / "data" / "regions.js"
CONFIG = ROOT / "collector" / "forecast_regions.json"
OUT_DIR = ROOT / "data" / "fc"
BASE = "https://energy.kma.go.kr/kmaem/portal"
META_URL = BASE + "/map/api/meta-map-pre.do?type1=solar&type2=pre&model={model}"
SERIAL_URL = BASE + "/solar/forecast/api/serial.do?admdstCd={code}&model={model}&term=FODV41&baseTime={base}&element={element}&lat={lat}&lon={lon}"
HEADERS = {"User-Agent": "Mozilla/5.0 (farm-weather-collector; +https://github.com/JWLeeCEP/farm-support-guide)"}
KST = timezone(timedelta(hours=9))
MODEL_NAMES = {"FOD_03": "KIM-지역 (5일)", "FOD_05": "KIM-국지 (2일)"}


def load_regions():
    txt = REGIONS_JS.read_text(encoding="utf-8")
    return json.loads(txt[txt.index("["):txt.rindex(";")])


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
    raise RuntimeError(f"{url[:120]}… ({last})")


def parse_time(s):
    """'2026.12.01 10:00' → '2026-12-01T10:00'"""
    return datetime.strptime(s, "%Y.%m.%d %H:%M").strftime("%Y-%m-%dT%H:%M")


def fetch_area(code, lat, lon, model, base, elements, delay):
    """한 지역의 모든 요소를 받아 dict 로. 요소 하나라도 실패하면 그 요소만 비웁니다."""
    out, t0, n, errs = {}, None, 0, []
    for element, key in elements.items():
        url = SERIAL_URL.format(code=code, model=model, base=base, element=element, lat=lat, lon=lon)
        try:
            d = get_json(url)
            data = (d.get("data") or {})
            times = data.get("times") or []
            series = (data.get("data") or [{}])[0].get("data") or []
            if not times or not series:
                raise RuntimeError("빈 응답")
            if t0 is None:
                t0, n = parse_time(times[0]), len(times)
            elif parse_time(times[0]) != t0:
                # 요소 사이에 모델 실행 시각이 바뀐 드문 경우: 시작 시각을 맞춰 자릅니다
                shift = int((datetime.fromisoformat(parse_time(times[0])) - datetime.fromisoformat(t0)).total_seconds() // 3600)
                series = ([None] * shift + series) if shift > 0 else series[-shift:]
            out[key] = [None if v is None else round(float(v), 1) for v in series[:n]]
        except Exception as e:  # noqa: BLE001
            errs.append(f"{element}: {e}")
            out[key] = None
        time.sleep(delay)
    return t0, n, out, errs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sgg", help="시·군·구 이름 하나만 (시험용)")
    ap.add_argument("--sido", help="시·도 약칭 하나만 (설정 파일 대신)")
    ap.add_argument("--limit", type=int, default=0, help="처음 N곳만 (시험용)")
    ap.add_argument("--workers", type=int, default=0, help="동시에 받는 지역 수 (설정 파일 대신)")
    args = ap.parse_args()

    cfg = json.loads(CONFIG.read_text(encoding="utf-8"))
    model, elements, delay = cfg["model"], cfg["elements"], float(cfg.get("delay", 0.25))
    workers = max(1, args.workers or int(cfg.get("workers", 6)))
    sidos = [args.sido] if args.sido else cfg["sido"]
    everywhere = sidos == "all" or not sidos
    regions = load_regions()
    targets = [r for r in regions if (everywhere or r[0] in sidos) and r[1] and (not args.sgg or r[1] == args.sgg)]
    if args.limit:
        targets = targets[:args.limit]
    if not targets:
        print("수집 대상이 없습니다. collector/forecast_regions.json 의 sido 를 확인하세요.", file=sys.stderr)
        return 1

    now = datetime.now(KST)
    started = time.time()
    base = now.strftime("%Y%m%d%H00")  # 서버가 최신 실행을 돌려주므로 값은 형식만 맞으면 됩니다
    try:
        meta = get_json(META_URL.format(model=model))
        tl = meta.get("timeline") or []
        print(f"모델 {model}: 예측 {len(tl)}시간, {tl[0]['comCdNm']} ~ {tl[-1]['comCdNm']}" if tl else f"모델 {model}: 타임라인 없음", file=sys.stderr)
    except RuntimeError as e:
        print(f"메타 조회 실패(계속 진행): {e}", file=sys.stderr)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    files, ok, fail = {}, 0, 0
    total = len(targets)
    print(f"{total}곳 × {len(elements)}요소 = {total * len(elements)}요청, 동시 {workers}곳 "
          f"(예상 {total * len(elements) * (1.1 + delay) / workers / 60:.0f}분)", file=sys.stderr)
    lock, done = threading.Lock(), [0]

    def work(r):
        sido, sgg, emd, lat, lon, _nx, _ny, code = r
        name = " ".join(x for x in (sido, sgg, emd) if x)
        t0, n, vals, errs = fetch_area(code, lat, lon, model, base, elements, delay)
        with lock:
            done[0] += 1
            i = done[0]
            if t0 is None:
                print(f"  [{i}/{total}] {name}: 실패 {errs[:1]}", file=sys.stderr)
            elif errs:
                print(f"  [{i}/{total}] {name}: 일부 요소 실패 {errs}", file=sys.stderr)
            elif i % 100 == 0 or i == total:
                print(f"  [{i}/{total}] {name}  ({(time.time() - started) / 60:.0f}분 경과)", file=sys.stderr)
        return code, name, t0, n, vals

    with ThreadPoolExecutor(max_workers=workers) as ex:
        for code, name, t0, n, vals in ex.map(work, targets):
            if t0 is None:
                fail += 1
                continue
            ok += 1
            fkey = code[:5]
            f = files.setdefault(fkey, {"model": model, "modelName": MODEL_NAMES.get(model, model),
                                        "fetched": now.strftime("%Y-%m-%dT%H:%M+09:00"), "elements": elements, "areas": {}})
            f["areas"][code] = dict(name=name, t0=t0, n=n, **vals)

    for fkey, f in files.items():
        p = OUT_DIR / f"{fkey}.js"
        # 같은 시·군·구 파일이 이미 있으면(부분 수집) 기존 지역을 유지하고 새 값으로 덮어씁니다
        if p.exists():
            try:
                txt = p.read_text(encoding="utf-8")
                old = json.loads(txt[txt.index("= ") + 2:txt.rindex(";")])
                if old.get("model") == model:
                    merged = old.get("areas", {})
                    merged.update(f["areas"])
                    f["areas"] = merged
            except Exception:  # noqa: BLE001
                pass
        body = json.dumps(f, ensure_ascii=False, separators=(",", ":"))
        p.write_text('window.FC=window.FC||{};window.FC["' + fkey + '"] = ' + body + ";\n", encoding="utf-8")
    size = sum(p.stat().st_size for p in OUT_DIR.glob("*.js")) // 1024
    print(f"완료: 성공 {ok}곳, 실패 {fail}곳, 파일 {len(files)}개 → {OUT_DIR.relative_to(ROOT)}/ "
          f"(폴더 {size:,} KB, {(time.time() - started) / 60:.0f}분)", file=sys.stderr)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
