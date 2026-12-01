# 농정나침반 — 농업지원사업 길잡이

참고 사이트(SNAPGRO 지원사업 페이지) 분석을 바탕으로 만든 고유한 농업지원사업 안내 홈페이지입니다.
분석 내용은 [분석_SNAPGRO_지원사업페이지.md](분석_SNAPGRO_지원사업페이지.md)에 있습니다.

## 파일 구성

| 파일 | 역할 |
|---|---|
| `index.html` | 화면 전체 (사업 찾기 · 마감 달력 · 단계별 로드맵 · 준비 체크리스트 · 데이터 안내). 외부 의존은 Google Fonts만 |
| `data/programs.curated.json` | 손으로 관리하는 **사업 카드 원본** 24건 (대상·내용·한도·서류·근거). `match` 키워드로 시·군 공고와 연결 |
| `data/programs.js` | **자동 생성** 파일. 수집기가 카드 원본 + 수집 공고를 합쳐 매일 다시 씀. 화면은 이 파일만 읽음 |
| `data/notices.json` | 수집 상태(공고별 최초 수집일·마감일). 수집기가 관리 |
| `collector/collect.py` | 수집기 본체 (Python). RSS·HTML 게시판 읽기 → 지원사업 선별 → 마감일·분야 추정 → 카드 매칭 → programs.js 생성 |
| `collector/sources.yml` | 수집할 게시판 목록과 CSS 선택자. **게시판을 추가·수정하려면 이 파일만 고치면 됩니다** |
| `collector/rules.yml` | 제목 키워드 규칙 (지원사업 선별, 분야·단계·유형 분류) |
| `.github/workflows/collect.yml` | 매일 06:00 KST 수집 → 커밋 → GitHub Pages 배포 |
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
