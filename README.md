# 농정나침반 — 농업지원사업 길잡이

참고 사이트(SNAPGRO 지원사업 페이지) 분석을 바탕으로 만든 고유한 농업지원사업 안내 홈페이지입니다.
분석 내용은 [분석_SNAPGRO_지원사업페이지.md](분석_SNAPGRO_지원사업페이지.md)에 있습니다.

## 파일 구성

| 파일 | 역할 |
|---|---|
| `index.html` | 화면 전체 (사업 찾기 · 마감 달력 · 단계별 로드맵 · 준비 체크리스트 · 데이터 안내). 외부 의존은 Google Fonts만 |
| `weather.html` | **농가 날씨** 페이지. 읍·면을 고르면 기상청 에너지기상 플랫폼의 **읍·면 단위 예측**(기온·습도·일사량·운량, 5일) + 가까운 관측소의 지금 날씨 + 농작업 주의(서리·다습·일사 부족 등) |
| `data/regions.js` | **자동 생성**. 전국 읍·면·동 3,563곳 + 시·군·구·시·도 중심 좌표와 행정구역코드. `collector/build_regions.py` 가 만듦 |
| `data/fc/<시군구코드>.js` | **자동 생성, main 에는 커밋 안 함**. 시·군·구 하나의 읍·면·동별 플랫폼 예측 시계열(전국 약 250파일, 12 MB). `collector/forecast.py` 가 하루 4번 만들어 GitHub 의 `fc-data` 브랜치에 통째로 덮어쓰고, 배포할 때마다 거기서 가져옴 |
| `data/obs.js` | **자동 생성, 커밋 안 함**. 기상청 ASOS 관측소 약 100곳의 최근 정시 관측값. `collector/weather.py` 가 매시간 만듦 |
| `collector/forecast.py` · `collector/forecast_regions.json` | 플랫폼 '기상 예측' API에서 읍·면·동별 예측을 받아 `data/fc/` 생성. 수집 지역(기본 전국)·모델·요소·동시 요청 수는 json 설정에서 |
| `collector/weather.py` | 플랫폼 '기상 관측' API에서 관측소 목록·정시 관측값을 받아 `data/obs.js` 생성 |
| `collector/build_regions.py` · `collector/kma_grid_latlon.csv` | 기상청 단기예보 격자·위경도 표(2025-10-27판)를 `data/regions.js` 로 변환 |
| `.github/workflows/forecast.yml` | 하루 4번(08:40·14:40·20:40·02:40 KST) 전국 읍·면 예측 수집(1시간 남짓) → `fc-data` 브랜치에 덮어쓰기 → GitHub Pages 재배포 |
| `.github/workflows/weather.yml` | 매시 12분 관측값 갱신 → `fc-data` 의 예측 파일과 함께 GitHub Pages 재배포 (커밋 없음) |
| `data/programs.curated.json` | 손으로 관리하는 **사업 카드 원본** 24건 (대상·내용·한도·서류·근거). `match` 키워드로 시·군 공고와 연결 |
| `data/programs.js` | **자동 생성** 파일. 수집기가 카드 원본 + 수집 공고를 합쳐 매일 다시 씀. 화면은 이 파일만 읽음 |
| `data/notices.json` | 수집 상태(공고별 최초 수집일·마감일). 수집기가 관리 |
| `collector/collect.py` | 수집기 본체 (Python). RSS·HTML 게시판 읽기 → 지원사업 선별 → 마감일·분야 추정 → 카드 매칭 → programs.js 생성 |
| `collector/sources.yml` | 수집할 게시판 목록과 CSS 선택자. **게시판을 추가·수정하려면 이 파일만 고치면 됩니다** |
| `collector/rules.yml` | 제목 키워드 규칙 (지원사업 선별, 분야·단계·유형 분류) |
| `.github/workflows/collect.yml` | 매일 06:00 KST 수집 → 커밋 → GitHub Pages 배포 (관측값도 함께 생성) |
| `README.md` | 이 문서 |

`index.html`을 더블클릭하면 브라우저에서 바로 열립니다(서버 불필요). 정적 호스팅(GitHub Pages, Netlify, 카페24 등)에 폴더째 올려도 됩니다.

## 참고 사이트와 다른 점

| | 공고 나열형(SNAPGRO) | 농정나침반 |
|---|---|---|
| 단위 | 공고 1건 = 1행 (제목·기관·마감) | 사업 1건 = 1카드 (대상·내용·한도·접수처·서류·근거) |
| 해당 여부 | 원문을 열어야 알 수 있음 | 지역·영농 단계·나이·시설 보유로 먼저 걸러 보임 |
| 분류 | 제목 키워드 6분류, '기타'가 56% | 영농 단계 5 × 분야 11 태그 |
| 일정 | 마감 임박순 목록 | 마감순 + 월별 달력 + 상시 접수 분리 |
| 개인화 | 지역 쿠키 · 카카오 로그인 | 조건·관심 사업·체크리스트를 브라우저에만 저장, 로그인 없음 |
| 관점 | 공고 알림 (설비 영업 연결) | 생애주기 로드맵 + 신청 절차 안내, 중립 |

## 데이터 구조 (`data/programs.js`)

```js
{
  id: "p01",                       // 고유 ID
  name: "청년농업인 영농정착지원사업",
  agency: "농림축산식품부 · 한국농어촌공사", 
  agencyType: "national",          // national(중앙) | regional(시·도) | local(시·군 시행공고)
  region: "전국",                  // "전국" | 시·도명 | "시·군별"
  type: "보조",                    // 보조 | 융자 | 직불 | 보험 | 임대 | 교육 | 체류 | 연금 | 인증 ...
  fields: ["fund","settle"],       // fund settle land facility crop livestock market risk income edu retire
  stages: ["pre","start"],         // pre start settle grow hand
  age: { min: 18, max: 39 },       // 또는 null
  facility: true,                  // (선택) 시설 보유가 전제인 사업
  target: "...", content: "...", limit: "...", period: "...", apply: "...",
  deadline: "2027-01-15",          // ISO, 상시면 null
  always: false,                   // 상시·수시 접수
  link: "https://...",             // 기관 누리집 원문
  basis: "2026년 공고 기준 ...",   // 수치·일정의 근거
  docs: ["사업계획서", "..."]       // 준비 서류
}
```

## 수집 범위 (2026-12-01 기준)

| 지역 | 게시판 | 상태 |
|---|---|---|
| 전국 | 농림축산식품부 공지·공고 (RSS) | 수집 중 |
| 전북 | 군산(공지·지원사업)·익산·정읍·김제·완주·무주·장수·임실·순창·고창·부안 농업기술센터 공지 | 수집 중 (12개 게시판) |
| 전북 | 남원시 농업기술센터 공지 | 로컬에서는 수집되나 GitHub 서버(해외 IP)에서는 400 응답. 이전에 모은 공고만 유지 |
| 전북 | 전주시 (농업기술센터 전용 게시판 없음, 시 누리집 웹방화벽 차단) · 진안군 (웹방화벽 403) | 비활성 |
| 제주 | 농업기술원 공지·공고, 제주·서귀포·동부·서부 농업기술센터 공지 (모두 RSS) | 수집 중 (6개 게시판) |
| 제주 | 도청 새소식 · 서귀포시 공지 (웹방화벽 차단) | 비활성 |

웹방화벽이 막는 곳은 자동 수집 대상에서 뺐습니다. 우회하지 않고, 필요하면 해당 기관에 RSS·공공데이터 제공을 요청하는 편이 맞습니다.

## 농가 날씨 (`weather.html`)

기상 타워가 없는 농가가 읍·면 이름만 고르면, 기상청 [재생에너지 기상정보 플랫폼](https://energy.kma.go.kr/kmaem/portal/map/solar-pre-map.do)이 **그 읍·면에 대해 예측한 값**을 볼 수 있게 만든 페이지입니다. 검색창(예: "운봉읍", "남원 산내"), 시·도→시·군→읍·면 목록, 휴대전화 위치(가장 가까운 읍·면) 세 가지로 고를 수 있고, 최근 고른 곳 5개와 마지막 선택은 브라우저에만 저장됩니다. 주소창의 `#전북 남원시 운봉읍` 처럼 링크로도 공유할 수 있습니다.

| 구역 | 내용 | 출처 |
|---|---|---|
| 우리 읍·면 · 지금 (기상청 예측) | 플랫폼 KIM 수치모델이 이 읍·면에 대해 낸 현재 시각 예측값: 기온·습도·수평면일사량(W/m²)과 PPFD(µmol/m²·s)·전운량·하/중/상층 운량, 관측소 값과의 차이 | 플랫폼 '태양광 > 기상 예측' (`data/fc/`, 하루 4번) |
| 가까운 기상청 관측소 · 지금 | 읍·면 중심에서 가장 가까운 ASOS 관측소의 정시 관측값: 기온·습도·풍향풍속·운량·일사·일조·강수, 관측소 이름과 거리 | 플랫폼 '태양광 > 기상 관측' (`data/obs.js`, 매시간) |
| 농작업 주의 | 플랫폼 예측 48시간으로 판단: 서리(최저 3℃↓)·동해(0℃↓)·더위/폭염·다습(습도 85% 이상 24시간↑)·건조·내일 일사량 적음/많음. 보조 예보가 있으면 강풍·호우·살포 적기도 "(보조 예보)" 표시로 추가 | 기준은 `weather.html` 의 `farmAlerts` |
| 시간별 72시간 | 기온·수평면 일사량·습도 그래프(밤 구간 음영, 손을 올리면 시각별 값·운량). 일사량 그래프는 W/m² ↔ PPFD 버튼으로 축 단위를 바꾸고 합계 MJ/m²·DLI 를 함께 표시. '표로 보기'로 120시간 전체 표(일사 W/m²·PPFD 열 포함) | 플랫폼 예측 |
| 5일 예측 | 날짜별 하늘(낮 평균 운량)·최고/최저·일사량 합(MJ/m²)·DLI(mol/m²·일)·한낮 최대(W/m²)·평균 습도·운량 | 플랫폼 예측 |
| 하루 광량 DLI 계산 | 오늘부터 예측 마지막 날까지 날짜별 외부 DLI(mol/m²·일). 노지/온실을 고르면 온실은 외부 DLI × 피복 투과율(기본 70%, 입력 가능) × (1 − 차광 0/50/70/90%) 로 온실 안 DLI 를 함께 표시. 온전한 날 평균과 작물별 적정 DLI 참고표(버지니아공대 SPES-720, 미시간주립대 Runkle, 코넬 CEA, 오하이오주립대 CEA 센터, e-GRO 2025, 퍼듀 HO-238-W, 네덜란드 Spaargaren 2001 표 6.19). 설정은 브라우저에 저장 | 플랫폼 예측 (계산은 `weather.html` 의 `renderDli`) |
| 보조 예보 (강수·바람) | 플랫폼 예측에 없는 강수량·강수확률·풍속·돌풍만 Open-Meteo(국제 수치모델)로 채움. 그래프·카드·표에서 모두 "(보조)"로 구분. `weather.html` 의 `SUPPLEMENT = false` 로 끌 수 있음 | [Open-Meteo](https://open-meteo.com/) (브라우저 직접 호출, 키 없음) |

### 플랫폼 예측 API 와 수집 방식
- 플랫폼 '기상 예측' 지도는 읍·면·동 코드(`admdstCd`, 행정구역코드 10자리)마다 `solar/forecast/api/serial.do` 로 시계열을 줍니다. 모델은 `FOD_03` KIM-지역(5일, 1시간 간격)과 `FOD_05` KIM-국지(2일), 요소는 기온·습도·수평면일사량(순간/1시간누적)·법선면일사량·하/중/상층 운량(국지는 전운량도)입니다. 한 번에 요소 하나만 받을 수 있고, 강수·바람은 없습니다.
- 이 API 는 다른 사이트의 브라우저에서 직접 부를 수 없습니다(CORS 미지원, Origin 이 다르면 403). 그래서 GitHub Actions 가 `collector/forecast.py` 로 받아 시·군·구별 `data/fc/<코드 5자리>.js` 에 저장하고, 화면은 그 파일을 `<script>` 로 읽습니다(더블클릭으로 연 파일에서도 됩니다).
- 요청 수는 (읍·면·동 + 시·군·구 수) × 요소 수입니다. 기본 설정(`collector/forecast_regions.json` 의 `"sido": "all"`)은 **전국** 3,815곳 × 6요소 ≈ 22,900요청이고, 요청 하나가 약 1초라 6곳을 동시에 받아(`workers`) 한 번에 1시간 남짓 걸립니다. 특정 시·도만 받으려면 `"sido": ["전북", "제주"]` 처럼 약칭 목록으로 바꿉니다. `workers` 는 플랫폼 서버 부담을 생각해 8 이하로 두세요.
- 전국 예측 파일은 12 MB 가 넘어 하루 4번 main 에 커밋하면 저장소가 금방 부풉니다. 그래서 `forecast.yml` 은 `data/fc/` 를 **`fc-data` 브랜치에 force push 로 통째로 덮어쓰기만** 하고(이력 없음), 세 배포 워크플로(forecast·weather·collect)가 배포 직전에 `git archive origin/fc-data` 로 그 파일을 `data/fc/` 에 풀어 넣습니다. main 과 로컬 작업 폴더에는 `data/fc/` 가 없는 것이 정상입니다(.gitignore). 수집이 일부 지역에서 실패하면 그 지역은 이전 회차 값이 남습니다.
- 수집하지 않은 지역을 고르면 "예측 파일이 없습니다" 안내가 뜨고, 보조 예보가 켜져 있으면 강수·바람만 보입니다. 읍·면 코드가 파일에 없고 시·군 코드만 있으면 시·군 중심값을 "(시·군 중심값)" 표시로 보여 줍니다.
- 전운량은 플랫폼이 주는 하·중·상층 운량을 겹쳐(1−∏(1−c/10)) 계산한 값이고, 낮/밤은 일사량(5 Wh/m² 초과)으로 구분합니다.
- **일사량 단위**: 플랫폼 값은 1시간 누적 Wh/m² 인데 이는 그 시간의 평균 W/m² 와 숫자가 같아 W/m² 로 표시합니다. PPFD(µmol/m²·s) = W/m² × 2.06(PAR 비율 약 45% × 4.57 µmol/J, 맑은 날 기준 근사값, `weather.html` 의 `PPFD_PER_W`). DLI(mol/m²·일) = 하루 PPFD 합 × 3600 ÷ 10⁶. 하루 합계 MJ/m² = Wh/m² 합 ÷ 277.78. 하우스 안 광량은 피복 투과율을 따로 곱해야 합니다.
- 읍·면 좌표와 코드는 기상청 단기예보 API 안내서의 격자·위경도 표(`collector/kma_grid_latlon.csv`, 2025-10-27판)에서 가져옵니다. 행정구역이 바뀌면 새 표로 바꾸고 `python collector/build_regions.py` 를 다시 돌립니다.

### 로컬에서 보기
```powershell
python collector/build_regions.py              # data/regions.js (표가 바뀌었을 때만)
python collector/forecast.py --sgg 남원시      # 시·군 하나만 시험 수집 (전국은 인자 없이, 1시간 남짓)
python collector/forecast.py --sido 제주       # 시·도 하나만
python collector/weather.py                    # data/obs.js
python -m http.server 8765                     # http://localhost:8765/weather.html
```

### 확인 못 한 것
- GitHub Actions 서버에서 플랫폼 관측 API 가 응답하는 것은 확인했습니다(2026-12-02). 전국 수집이 실제로 몇 분 걸리고 동시 6요청을 플랫폼이 계속 받아 주는지는 첫 예약 실행 뒤 **Actions → "읍면 예측값 수집 및 배포"** 로그의 "완료: 성공 N곳" 줄로 확인해야 합니다. 실패가 많으면 `forecast_regions.json` 의 `workers` 를 줄이세요.
- 플랫폼 API 는 공개 문서가 없는 누리집 내부 API 라 주소·형식이 예고 없이 바뀔 수 있습니다. 바뀌면 `collector/forecast.py` 의 `SERIAL_URL` 과 `fetch_area` 만 고치면 됩니다.

## 자동 갱신 설정 (GitHub Actions + GitHub Pages)

2026-12-01에 설정을 마쳤습니다. 매일 아침 6시(KST)에 게시판을 읽어 사이트가 갱신됩니다.

- 저장소: https://github.com/JWLeeCEP/farm-support-guide
- 사이트: https://jwleecep.github.io/farm-support-guide/
- 수동 실행: 저장소 **Actions** 탭 → "공고 수집 및 배포" → **Run workflow**
- 커스텀 도메인: 저장소 Settings → Pages 에서 연결

다른 계정으로 다시 설정하려면: 새 저장소를 만들어 이 폴더를 올리고, Settings → Pages → Source 를 **GitHub Actions** 로 바꾼 뒤 워크플로를 한 번 실행합니다. 푸시에 쓰는 토큰에는 `repo`와 `workflow` 범위가 모두 있어야 합니다.

### 이 폴더가 Google Drive 안에 있을 때

Drive가 `.git` 폴더 안에도 `desktop.ini`를 만들어 `fatal: bad object refs/desktop.ini` 오류가 날 수 있습니다. pull·push 전에 한 번 지웁니다.
```powershell
Get-ChildItem .git -Recurse -Force -Filter desktop.ini | Remove-Item -Force
```

### 로컬에서 수집기 돌려 보기
```powershell
python -m pip install -r collector/requirements.txt
python collector/collect.py --dry-run --limit 10     # 파일 안 쓰고 결과만
python collector/collect.py                          # data/programs.js 갱신
```

### 수집기 동작
1. **읽기**: `sources.yml` 의 게시판을 순서대로 읽습니다. RSS가 있으면 RSS, 없으면 HTML 목록을 CSS 선택자로 파싱합니다. 요청 간격 2초, 소스 하나가 실패해도 나머지는 계속합니다.
2. **선별**: 제목에 `rules.yml` 의 `include` 단어(지원·모집·신청…)가 있고 `exclude` 단어(입찰·채용…)가 없는 공고만 남깁니다.
3. **본문 읽기**: 처음 보는 공고는 상세 페이지를 열어(실행당 최대 40건) 본문에서 `접수기간 … ~ 12. 4.`, `… 까지` 같은 문구로 마감일을 추정하고, 키워드로 분야·영농 단계·나이 조건·유형을 붙입니다.
4. **매칭**: 카드 원본의 `match` 키워드(예: 유기질비료)가 제목에 있으면 그 카드의 **시·군 시행공고**로 묶입니다. 화면에서는 카드의 마감일이 선택한 지역의 가장 이른 공고 마감일로 바뀌고, 상세에 공고 목록이 붙습니다.
5. **새 카드**: 매칭되지 않은 공고는 `검수 전` 표시가 붙은 자동 카드가 됩니다. 사용자는 찾기 화면에서 이 카드를 끄고 볼 수 있습니다.
6. **정리**: 마감 30일 경과 또는 마감일 없이 90일 지난 공고는 지웁니다. `programs.js` 와 `notices.json` 을 쓰고 커밋합니다.

### 검수 전 카드를 정식 카드로 올리기
자동 카드 중 중요한 사업은 `programs.curated.json` 에 카드를 추가하고 `match` 키워드를 넣으면, 다음 수집부터 그 공고들이 정식 카드 아래로 묶입니다.

### 게시판 추가하기
`collector/sources.yml` 에 한 항목을 추가합니다.
```yaml
- id: jeonju_atc            # 고유 ID
  name: 전주시 농업기술센터 공지사항
  region: 전북
  sigungu: 전주시
  agencyType: local         # national | regional | local
  type: html                # html | rss
  url: https://.../list.do  # 목록 페이지
  row: "table tbody tr"     # 공고 한 줄
  title: "td.subject a"     # 제목 링크
  date: "td.date"           # 게시일 칸 (없으면 생략)
  link_mode: relative       # absolute | relative | javascript
  detail_pattern: null      # javascript 링크면 "https://.../view.do?idx={0}"
  body: ".board_view"       # 상세 본문 선택자 (없으면 자동 추정)
  enabled: true
```

## 주의

현재 담긴 24개 사업의 수치와 일정은 2026년 공고·지침을 바탕으로 정리한 **예시 데이터**이며, 마감일 일부는 전년도 일정으로 추정했습니다. 실제 운영 전에 각 카드의 `basis`와 원문 링크로 확인하고 갱신하세요. 지원 자격은 해당 기관 공고 원문이 우선합니다.
