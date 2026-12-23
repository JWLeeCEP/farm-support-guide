/* 농정나침반 · 양액 표준 조성 데이터 — 손으로 관리하는 파일 (자동 생성 아님)
 *
 * 출처
 *  [M] Van der Lugt, G. (ed.) (2016). Nutrient Solutions for Greenhouse Crops. AkzoNobel · Eurofins Agro · NMI · SQM · Yara.
 *      13~15장 작물별 표의 'Nutrient solution'(표준 조성), 'Target values'(근권 목표값), 'Adjustments'(생육 단계 조정). page 는 책 쪽수.
 *  [B] Kipp, J.A. (red.) (1999). Bemestings Adviesbasis Substraten. Proefstation voor Bloemisterij en Glasgroente, Naaldwijk.
 *      2장(수질·Na 기준), 3장 A.V.W.(근권 분석 등급표: 자유배액 'vrije drainage' 표). page 는 책 쪽수.
 *
 * 단위: 다량원소 mmol/L, 미량원소 µmol/L, EC mS/cm(=dS/m). P 는 H2PO4, SO4 는 책의 S 값.
 * target: 근권 목표값. limit 는 '이 값 미만이어야 함'(Na, Cl, HCO3, NH4). 무기배지·수경은 근권(슬래브·배액) 용액 기준,
 *         유기배지(organic)는 1:1.5 부피 추출 분석 기준이라 서로 바꿔 비교하면 안 됩니다.
 * stages: 표준 조성에 더하는 가감값. 모두 전하가 맞습니다(양이온 당량 = 음이온 당량).
 * 책의 ppm 열은 일부 쪽에서 mmol 열과 맞지 않아(예: 53쪽 파프리카 목표값) mmol/µmol 열만 옮겼습니다.
 * 토마토 56쪽·파프리카 53쪽의 NH4(및 토마토 HCO3) 한도는 '<0.05' 로 인쇄되어 있으나, 같은 책 29쪽 예시 성적서와 [B]의 '<0.5' 에 맞춰 0.5 로 넣었습니다.
 * 멜론 유기배지 48쪽의 표준 조성 EC 는 2.6 으로 인쇄되어 있으나 이온합(20.5 meq/L)과 맞지 않아 2.2 로 넣었습니다(무기배지 47쪽과 같은 수준).
 *
 * [M] 15장 일부와 16장(분화류)은 한 쪽에 시기별 조성이 따로 실려 있어 variants 로 옮겼습니다(시기마다 조성 전체와 목표값이 다름).
 *   variants: { 시기: { solution, target, limit } }. 관엽(88쪽)은 조성 세 가지와 목표값 두 가지가 따로라 targets 를 둡니다.
 *   ebb: 저면관수(ebb/flood)용 조성이라고 적힌 쪽. Urea: 요소태 질소 mmol N/L(89쪽 호접란 바크 배지, 인쇄 처방에 요소 15 kg).
 *   '유기배지 · 배액 분석'(70·82쪽)은 "표준 처방 없이 배액 분석 결과에 맞춰 채운다"고 적힌 쪽이라 인쇄 처방이 없습니다.
 *   인쇄와 다르게 넣은 값: 71쪽 개화기 목표 pH '5.3' → '5.5-6.0'(같은 쪽 생장기·81쪽과 같게. 5.3 은 조성의 pH 가 잘못 들어간 것으로 봄),
 *   81쪽 생장기 조성 EC '1.6' → 2.2(같은 조성이 87쪽에 EC 2.2 로 실림), 82쪽 목표 EC '0.7' → 1.7(목표 이온합 17.8 meq/L 와 맞지 않음),
 *   85쪽 Na·Cl 한도(생장기 Cl '<2.54', 개화기 '<4') → 2.5(두 시기 모두 ppm 열이 <58·<88 로 2.5 mmol/L 에 해당).
 *   90쪽 'Flower base' 조정은 인쇄된 값 그대로이며 전하가 맞지 않습니다(양이온 +0.3, 음이온 −0.3 meq/L). 그만큼 NO3 가 더 들어갑니다.
 *
 * 국내·일본 처방 (recipes). 자료에 적힌 단위 그대로 넣었습니다: 다량원소 me/L(인은 3가 PO4 기준이라 P 4 me/L = 1.33 mmol/L), 미량원소 ppm.
 *  [R] 농촌진흥청 (2013). 수경재배 (농업기술길잡이 71, 개정·증보3판). 쪽수는 책 쪽수.
 *  [T] 박권우·김영식 (2017). 수경재배의 이론과 실제. 월드사이언스. 97~98쪽 표 3-22(야마자키 1982)·3-23(한국 원시액)·3-24.
 *  [N] 교육부 NCS 학습모듈 채소 수경재배 준비 (LM2401010318) 31쪽 표 2-3.   [P] 노미영 외 (2009). 생물환경조절학회지 18(4):363-369 Table 1.
 *  [J] 栃木県 農作物施肥基準 8장 216~217쪽 表 8-2-48·49.   [L] 이혜진, 수경재배 배양액 기초 (씽크팜 강의자료) 19~20·48쪽.
 *  야마자키·원시 처방은 질산칼륨·질산칼슘·황산마그네슘·제일인산암모늄 네 가지로 짜여 있어 NH4 = P ÷ 3, SO4 = Mg, NO3 = K + Ca 입니다.
 *  자료에는 NH4 가 1.3, 0.7 처럼 반올림되어 있어 P ÷ 3 으로 넣었습니다. EC 는 자료에 인쇄된 것만 넣었고 없으면 화면에서 이온합으로 어림합니다.
 *  근거 자료가 한 곳뿐인 처방(서울시립대 토마토·오이·고추 [L], 야마자키 순무·삼엽채·반결구상추 [T])은 single: true 로 표시해 넣었습니다.
 *  넣지 않은 것: 서울시립대 딸기([T] 표 3-24 '이후' 열의 전하가 맞지 않고 [R] 표18 과 다름), 원예연 엽채류 전용액([R]의 표마다 인산 비료 이름이
 *  달라 조성을 확정할 수 없음), 원예원 오이 순환식([P], 미량원소가 실려 있지 않음), 경남농기원 딸기(표에 칸이 모자람).
 * 값을 고치면 `node tests/nutrient.test.js` 로 전하 균형과 인쇄 처방 재현을 다시 확인하세요.
 */
(function (root) {
// 미량원소 묶음 (ppm). 원시: [R] 197쪽 표83·185쪽 표76, [J] 表 8-2-49. 야마자키: [R] 157쪽 표60·159쪽 표63, [J] 表 8-2-49.
// 원예연: [R] 157쪽 표60(한국원예연). 물 1톤에 Fe-EDTA 15~25 g, 붕산 3 g, 황산망간 2 g, 황산아연 0.22 g, 황산구리 0.05 g, 몰리브덴산나트륨 0.02 g 을 넣는 처방([R] 167쪽)의 농도이며 철은 1.95~3.25 ppm 범위에서 조절합니다.
var MICRO_ENSHI = { Fe: 3, B: 0.5, Mn: 0.5, Zn: 0.05, Cu: 0.02, Mo: 0.01 };
var MICRO_YAMAZAKI = { Fe: 2, B: 0.2, Mn: 0.2, Zn: 0.02, Cu: 0.01, Mo: 0.005 };
var MICRO_UOS = { Fe: 1.5, Mn: 0.58, Zn: 0.35, B: 0.35, Cu: 0.05, Mo: 0.05 };   // [L] 19~20쪽 서울시립대 열. 같은 쪽의 네덜란드·한국원시 딸기 행과 같은 값
var SINGLE_NOTE = "근거 자료가 한 곳뿐이라 다른 자료와 대조하지 못했습니다. 조성의 전하 균형은 맞습니다.";
var MICRO_RDA = { Fe: 1.95, B: 0.5, Mn: 0.5, Zn: 0.05, Cu: 0.01, Mo: 0.008 };
var YAMAZAKI_NOTE = "야마자키(山崎, 1982)가 작물이 물과 양분을 흡수하는 비율에서 구한 조성입니다. 계절과 생육 단계에 따라 표준 농도보다 진하게 또는 묽게 조절해 씁니다.";
var DATA = {
  updated: "2026-12-23",
  media: {
    inert: { name: "무기배지", desc: "암면·펄라이트 등", en: "Inert substrate", basis: "rootzone" },
    organic: { name: "유기배지", desc: "코이어·피트 등", en: "Organic material", basis: "extract" },
    organicDrain: { name: "유기배지 · 배액 분석", desc: "배액을 분석해 다시 쓰는 방식", en: "Drain from organic material", basis: "rootzone" },
    bark: { name: "바크 배지", desc: "배액 분석 기준", en: "Drain from bark substrate", basis: "rootzone" },
    water: { name: "순수 수경", desc: "NFT·담액 등", en: "Water / aqua", basis: "rootzone" }
  },
  stages: {
    start: { name: "정식 초기", en: "Start" },
    fruitset: { name: "착과기", en: "Fruit set", note: "착과기 조정 폭은 K 0.25~2, Ca 0.2~0.75 mmol/L 범위에서 달라질 수 있습니다." },
    highwater: { name: "급액량 많을 때", en: "High water", note: "하루 급액량이 5 L/m² 를 넘을 때 권장합니다." },
    endseason: { name: "재배 후기", en: "End season", note: "적심 뒤 마지막 과실이 익어 가는 시기(주로 가을)입니다." },
    flowering: { name: "개화기", en: "Flowering" },
    winter: { name: "겨울", en: "Winter" },
    growth: { name: "생장기", en: "Growth" },
    standard: { name: "표준", en: "Standard" },
    heavy: { name: "생장이 왕성할 때", en: "Heavy growth" },
    slow: { name: "생장이 느릴 때", en: "Slow growth" },
    market: { name: "출하기", en: "Market phase" },
    flowerbase: { name: "꽃대 형성기", en: "Flower base", note: "책에 인쇄된 조정값의 전하가 맞지 않아(양이온 +0.3, 음이온 −0.3 meq/L) NO₃ 가 그만큼 더 들어갑니다." }
  },
  groups: { fruit: "과채류", leaf: "엽채·허브", flower: "절화", pot: "분화" },
  crops: [
    { id: "tomato", name: "토마토", en: "Tomato", sci: "Solanum lycopersicum", group: "fruit", bas: "tomato", naDischarge: 8, uptake: { Na: 0.7, Cl: 0.9 }, recipes: ["yamazaki_tomato", "nihhs_tomato", "uos_tomato_early", "uos_tomato_late"], media: {
      inert: { page: 56,
        target: { pH: "5.5-6.0", EC: 4, K: 8, Ca: 10, Mg: 4.5, NO3: 22, SO4: 6.8, P: 1, Fe: 35, Mn: 5, Zn: 7, B: 50, Cu: 0.7, Mo: 0.5 }, limit: { NH4: 0.5, Cl: 8, Na: 8, HCO3: 0.5 },
        solution: { pH: 5.3, EC: 2.6, NH4: 1.2, K: 9.5, Ca: 5.4, Mg: 2.4, NO3: 15, SO4: 4.4, P: 1.5, Cl: 1, Fe: 15, Mn: 10, Zn: 5, B: 30, Cu: 0.75, Mo: 0.5 },
        stages: { start: { NH4: -1, K: -1, Ca: 0.5, Mg: 0.5, Fe: 10, B: 10 }, fruitset: { K: 1.5, Ca: -0.5, Mg: -0.25 }, highwater: { K: -1, Ca: 0.5 }, endseason: { NH4: -1, P: -1 } } },
      organic: { page: 57,
        target: { pH: "5.8", EC: 1.5, K: 2.8, Ca: 3.8, Mg: 1.8, NO3: 8.25, SO4: 2.5, P: 0.5, Fe: 15, Mn: 2, Zn: 5, B: 25, Cu: 0.5, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 2, Na: 2, HCO3: 0.1 },
        solution: { pH: 5.3, EC: 2.6, NH4: 1, K: 9.3, Ca: 5.5, Mg: 2.4, NO3: 14.8, SO4: 4.4, P: 1.5, Cl: 1, Fe: 30, Mn: 10, Zn: 5, B: 30, Cu: 0.75, Mo: 0.5 },
        stages: { start: { NH4: -1, K: -1, Ca: 0.5, Mg: 0.5, Fe: 10, B: 10 }, fruitset: { K: 1.5, Ca: -0.5, Mg: -0.25 }, highwater: { K: -1, Ca: 0.5 }, endseason: { NH4: -1, P: -1 } } }
    } },
    { id: "sweetpepper", name: "파프리카·피망", en: "Sweet pepper", sci: "Capsicum annuum", group: "fruit", bas: "paprika", naDischarge: 6, uptake: { Na: 0.2, Cl: 0.4 }, recipes: ["yamazaki_pepper"], media: {
      inert: { page: 53,
        target: { pH: "6", EC: 3, K: 5, Ca: 8.5, Mg: 3, NO3: 17, SO4: 3, P: 1.2, Fe: 25, Mn: 5, Zn: 7, B: 80, Cu: 1, Mo: 0.5 }, limit: { NH4: 0.5, Cl: 6, Na: 6, HCO3: 0.5 },
        solution: { pH: 5.3, EC: 2.2, NH4: 1, K: 6.75, Ca: 5, Mg: 1.5, NO3: 16, SO4: 1.75, P: 1.25, Fe: 15, Mn: 10, Zn: 5, B: 30, Cu: 1, Mo: 0.5 },
        stages: { start: { NH4: -0.5, K: -1, Ca: 0.5, Mg: 0.25, Fe: 10, B: 10 }, fruitset: { K: 1, NO3: 1 }, highwater: { K: -1, Ca: 0.5 }, endseason: { NH4: -1, P: -1 } } },
      organic: { page: 54,
        target: { pH: "5.8", EC: 1.4, K: 3, Ca: 3, Mg: 1.5, NO3: 8, SO4: 1.5, P: 0.7, Fe: 10, Mn: 3, Zn: 4, B: 25, Cu: 0.5, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 2, Na: 2, HCO3: 0.1 },
        solution: { pH: 5.3, EC: 2.1, NH4: 1.05, K: 6.2, Ca: 5.25, Mg: 1.5, NO3: 16, SO4: 1.75, P: 1.25, Fe: 30, Mn: 10, Zn: 5, B: 30, Cu: 1, Mo: 0.5 },
        stages: { start: { NH4: -0.5, K: -1, Ca: 0.5, Mg: 0.25, Fe: 10, B: 10 }, fruitset: { K: 1, NO3: 1 }, highwater: { K: -1, Ca: 0.5 }, endseason: { NH4: -1, P: -1 } } }
    } },
    { id: "hotpepper", name: "고추(풋고추)", en: "Hot pepper", sci: "Capsicum annuum", group: "fruit", bas: null, naDischarge: 6, uptake: null, recipes: ["nihhs_pepper", "yamazaki_pepper", "uos_hotpepper_early", "uos_hotpepper_late"], media: {} },
    { id: "cucumber", name: "오이", en: "Cucumber", sci: "Cucumis sativus", group: "fruit", bas: "cucumber", naDischarge: 6, uptake: { Na: 0.5, Cl: 0.7 }, recipes: ["yamazaki_cucumber", "nihhs_cucumber", "uos_cucumber_early", "uos_cucumber_late"], media: {
      inert: { page: 41,
        target: { pH: "5.2-6.0", EC: 3, K: 8, Ca: 6.5, Mg: 3, NO3: 18, SO4: 3.5, P: 0.9, Fe: 30, Mn: 7, Zn: 7, B: 50, Cu: 1.5, Mo: 0.5 }, limit: { NH4: 0.5, Cl: 6, Na: 6, HCO3: 0.5 },
        solution: { pH: 5.3, EC: 2.2, NH4: 1.25, K: 8, Ca: 4, Mg: 1.375, NO3: 16, SO4: 1.375, P: 1.25, Fe: 15, Mn: 10, Zn: 5, B: 25, Cu: 0.75, Mo: 0.5 },
        stages: { start: { NH4: -0.5, K: -1, Ca: 0.5, Mg: 0.25, Fe: 10, B: 10 }, fruitset: { K: 1, NO3: 1 }, highwater: { K: -1, Ca: 0.5 }, endseason: { NH4: -1, P: -1 } } },
      organic: { page: 42,
        target: { pH: "5.2-6.0", EC: 1.4, K: 3, Ca: 3, Mg: 1.5, NO3: 8, SO4: 1.5, P: 0.7, Fe: 10, Mn: 3, Zn: 4, B: 20, Cu: 1, Mo: 0.3 }, limit: { NH4: 0.5, Cl: 2, Na: 2, HCO3: 0.5 },
        solution: { pH: 5.3, EC: 2.2, NH4: 1, K: 8, Ca: 4.5, Mg: 1.5, NO3: 16.75, SO4: 1.5, P: 1.25, Fe: 30, Mn: 10, Zn: 5, B: 25, Cu: 0.75, Mo: 0.5 },
        stages: { start: { NH4: -0.5, K: -1, Ca: 0.5, Mg: 0.25, Fe: 10, B: 10 }, fruitset: { K: 1, NO3: 1 }, highwater: { K: -1, Ca: 0.5 }, endseason: { NH4: -1, P: -1 } } }
    } },
    { id: "zucchini", name: "애호박", en: "Zucchini", sci: "Cucurbita moschata", group: "fruit", bas: null, naDischarge: 6, uptake: { Na: 0.5, Cl: 0.7 }, recipes: ["uos_squash"], media: {} },
    { id: "strawberry", name: "딸기", en: "Strawberry", sci: "Fragaria × ananassa", group: "fruit", bas: null, naDischarge: 3, uptake: null, recipes: ["yamazaki_strawberry", "chiba_strawberry"], media: {
      inert: { page: 50,
        target: { pH: "5.5-6.0", EC: 2, K: 5, Ca: 4.5, Mg: 2, NO3: 12, SO4: 2.5, P: 0.7, Fe: 35, Mn: 7, Zn: 7, B: 20, Cu: 0.7, Mo: 0.5 }, limit: { NH4: 0.1, Cl: 4, Na: 4, HCO3: 0.5 },
        solution: { pH: 5.3, EC: 1.6, NH4: 1, K: 4.8, Ca: 3.6, Mg: 1.5, NO3: 12, SO4: 1.5, P: 1, Fe: 30, Mn: 10, Zn: 7, B: 10, Cu: 0.75, Mo: 0.5 },
        stages: { start: { Ca: 1, NO3: 1.75, P: 0.25, Fe: 10, Mn: 5, B: 10 }, fruitset: { NH4: -0.5, K: 2, NO3: 1.5 } } },
      organic: { page: 51,
        target: { pH: "5.5-6.0", EC: 1, K: 1.7, Ca: 1.7, Mg: 0.7, NO3: 3.8, SO4: 1.25, P: 0.3, Fe: 8, Mn: 2, Zn: 6, B: 4, Cu: 0.7, Mo: 0.3 }, limit: { NH4: 0.4, Cl: 1.5, Na: 1.5, HCO3: 0.5 },
        solution: { pH: 5.3, EC: 1.6, NH4: 0.75, K: 4.5, Ca: 3.75, Mg: 1.5, NO3: 11.75, SO4: 1.5, P: 1, Fe: 30, Mn: 10, Zn: 7, B: 10, Cu: 0.75, Mo: 0.5 },
        stages: { start: { Ca: 1, NO3: 1.75, P: 0.25, Fe: 10, Mn: 5, B: 10 }, fruitset: { NH4: -0.5, K: 2, NO3: 1.5 } } }
    } },
    { id: "melon", name: "멜론", en: "Melon", sci: "Cucumis melo", group: "fruit", bas: null, naDischarge: 6, uptake: { Na: 0.5, Cl: 0.7 }, recipes: ["yamazaki_melon"], media: {
      inert: { page: 47,
        target: { pH: "5.5-6.0", EC: 3, K: 7, Ca: 7, Mg: 2.5, NO3: 20, SO4: 3.5, P: 0.8, Fe: 25, Mn: 5, Zn: 7, B: 50, Cu: 1, Mo: 0.5 }, limit: { NH4: 0.1, Cl: 6, Na: 6, HCO3: 0.5 },
        solution: { pH: 5.3, EC: 2.2, NH4: 1.25, K: 8, Ca: 4, Mg: 1.4, NO3: 16, SO4: 1.4, P: 1.25, Fe: 15, Mn: 10, Zn: 5, B: 25, Cu: 0.75, Mo: 0.5 },
        stages: { start: { NH4: -1, K: -1, Ca: 0.5, Mg: 0.5, Fe: 10, B: 10 }, fruitset: { K: 1, Ca: -0.5 }, highwater: { K: -1, Ca: 0.5 }, endseason: { NH4: -1, P: -1 } } },
      organic: { page: 48,
        target: { pH: "5.8", EC: 1.7, K: 3.8, Ca: 3.8, Mg: 1.5, NO3: 7, SO4: 2.5, P: 0.5, Fe: 10, Mn: 2, Zn: 3, B: 20, Cu: 0.5, Mo: 0.3 }, limit: { NH4: 0.5, Cl: 2, Na: 2, HCO3: 0.1 },
        solution: { pH: 5.3, EC: 2.2, NH4: 1, K: 7.5, Ca: 4.75, Mg: 1.25, NO3: 16.25, SO4: 1.5, P: 1.25, Fe: 10, Mn: 10, Zn: 4, B: 20, Cu: 0.5, Mo: 0.5 },
        stages: { start: { NH4: -1, K: -1, Ca: 0.5, Mg: 0.5, Fe: 10, B: 10 }, fruitset: { K: 1, Ca: -0.5 }, highwater: { K: -1, Ca: 0.5 }, endseason: { NH4: -1, P: -1 } } }
    } },
    { id: "watermelon", name: "수박", en: "Watermelon", sci: "Citrullus lanatus", group: "fruit", bas: null, naDischarge: 5, uptake: null, recipes: ["nihhs_watermelon"], media: {} },
    { id: "eggplant", name: "가지", en: "Eggplant", sci: "Solanum melongena", group: "fruit", bas: "eggplant", naDischarge: 6, uptake: { Na: 0.2, Cl: 0.4 }, recipes: ["yamazaki_eggplant", "nihhs_eggplant"], media: {
      inert: { page: 44,
        target: { pH: "5.5-6.0", EC: 3, K: 6.2, Ca: 6.2, Mg: 4.5, NO3: 20, SO4: 3, P: 0.9, Fe: 25, Mn: 7, Zn: 7, B: 80, Cu: 0.7, Mo: 0.5 }, limit: { NH4: 0.5, Cl: 6, Na: 6, HCO3: 0.5 },
        solution: { pH: 5.3, EC: 2.1, NH4: 1.5, K: 6.75, Ca: 3.25, Mg: 2.5, NO3: 15.5, SO4: 1.5, P: 1.25, Fe: 15, Mn: 10, Zn: 5, B: 35, Cu: 0.75, Mo: 0.5 },
        stages: { start: { NH4: -1, K: -1, Ca: 0.5, Mg: 0.5, Fe: 10, B: 10 }, fruitset: { K: 1, NO3: 1 }, highwater: { K: -1, Ca: 0.5 }, endseason: { NH4: -1, P: -1 } } },
      organic: { page: 45,
        target: { pH: "5.5", EC: 1.2, K: 2.5, Ca: 2.5, Mg: 1.5, NO3: 8, SO4: 1, P: 0.5, Fe: 15, Mn: 3, Zn: 4, B: 25, Cu: 0.5, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 2, Na: 2, HCO3: 0.05 },
        solution: { pH: 5.3, EC: 2.1, NH4: 0.75, K: 6, Ca: 3.75, Mg: 2.75, NO3: 15.5, SO4: 1.5, P: 1.25, Fe: 15, Mn: 10, Zn: 5, B: 35, Cu: 0.75, Mo: 0.5 },
        stages: { start: { NH4: -0.5, K: -1, Ca: 0.5, Mg: 0.25, Fe: 10, B: 10 }, fruitset: { K: 1, NO3: 1 }, highwater: { K: -1, Ca: 0.5 }, endseason: { NH4: -0.5, P: -0.5 } } }
    } },
    { id: "lettuce", name: "상추", en: "Lettuce", sci: "Lactuca sativa", group: "leaf", bas: null, naDischarge: 5, uptake: null, recipes: ["yamazaki_lettuce", "uos_lettuce", "yamazaki_semiheading"], media: {
      water: { page: 63,
        target: { pH: "5.5", EC: 2.5, K: 6, Ca: 6, Mg: 2, NO3: 14, SO4: 2, P: 2, Fe: 40, Mn: 8, Zn: 8, B: 50, Cu: 1.5, Mo: 1.5 }, limit: { NH4: 0.5, Cl: 6, Na: 6, HCO3: 0.5 },
        solution: { pH: 5.3, EC: 2.2, NH4: 1, K: 9.5, Ca: 4.5, Mg: 1, NO3: 16, SO4: 2, P: 1.5, Fe: 40, Mn: 7, Zn: 7, B: 40, Cu: 1, Mo: 1 },
        stages: {  } }
    } },
    { id: "crowndaisy", name: "쑥갓", en: "Crown daisy", sci: "Glebionis coronaria", group: "leaf", bas: null, naDischarge: 5, uptake: null, recipes: ["yamazaki_shungiku"], media: {} },
    { id: "mitsuba", name: "삼엽채(파드득나물)", en: "Mitsuba", sci: "Cryptotaenia japonica", group: "leaf", bas: null, naDischarge: 5, uptake: null, recipes: ["yamazaki_mitsuba"], media: {} },
    { id: "turnip", name: "순무", en: "Turnip", sci: "Brassica rapa", group: "leaf", bas: null, naDischarge: 5, uptake: null, recipes: ["yamazaki_turnip"], media: {} },
    { id: "herbs", name: "허브(바질 등)", en: "Herbs", sci: "Ocimum basilicum 등", group: "leaf", bas: null, naDischarge: 5, uptake: null, media: {
      organic: { page: 62,
        target: { pH: "5.2-6.0", EC: 0.8, K: 1.6, Ca: 1.2, Mg: 0.5, NO3: 4, SO4: 0.8, P: 0.5, Fe: 10, Mn: 2, Zn: 2, B: 10, Cu: 0.7, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 2, Na: 2, HCO3: 0.1 },
        solution: { pH: 5.3, EC: 1.7, NH4: 1.2, K: 6.1, Ca: 3.3, Mg: 0.85, NO3: 12.1, SO4: 1.2, P: 1.1, Fe: 20, Mn: 5, Zn: 3, B: 10, Cu: 0.5, Mo: 0.5 },
        stages: {  } },
      water: { page: 61,
        target: { pH: "5.2-6.0", EC: 3, K: 7, Ca: 7, Mg: 2.5, NO3: 20, SO4: 3.5, P: 0.8, Fe: 25, Mn: 5, Zn: 7, B: 50, Cu: 1, Mo: 0.5 }, limit: { NH4: 0.5, Cl: 4, Na: 4, HCO3: 0.1 },
        solution: { pH: 5.3, EC: 2.4, NH4: 1.25, K: 6.75, Ca: 4.5, Mg: 3, NO3: 16.75, SO4: 2.5, P: 1.25, Fe: 25, Mn: 10, Zn: 5, B: 35, Cu: 1, Mo: 0.5 },
        stages: {  } }
    } },
    { id: "rose", name: "장미", en: "Rose", sci: "Rosa", group: "flower", bas: "rose", naDischarge: 4, uptake: { Na: 0.2, Cl: 0.3 }, media: {
      inert: { page: 78,
        target: { pH: "5.2-6.0", EC: 2.2, K: 4.8, Ca: 4.8, Mg: 2.5, NO3: 12.7, SO4: 2.6, P: 1.1, Fe: 40, Mn: 4, Zn: 5, B: 20, Cu: 1.5, Mo: 0.8 }, limit: { NH4: 0.5, Cl: 6, Na: 6, HCO3: 0.5 },
        solution: { pH: 5.3, EC: 1.6, NH4: 0.7, K: 4.5, Ca: 3.4, Mg: 1.6, NO3: 10.75, SO4: 1.6, P: 1.25, Fe: 35, Mn: 7, Zn: 3.5, B: 35, Cu: 1.1, Mo: 1 },
        stages: { start: { K: -1, Ca: 0.5, Fe: 10, B: 10 }, flowering: { K: 1, NO3: 1 }, highwater: { K: -1, Ca: 0.5 }, winter: { NH4: -0.5, NO3: -0.5 } } },
      organic: { page: 79,
        target: { pH: "5.5-6.0", EC: 1, K: 2.3, Ca: 2.3, Mg: 1.1, NO3: 5, SO4: 1.7, P: 0.8, Fe: 15, Mn: 1.3, Zn: 1.4, B: 15, Cu: 1, Mo: 0.5 }, limit: { NH4: 0.1, Cl: 2, Na: 2, HCO3: 0.1 },
        solution: { pH: 5.3, EC: 1.6, NH4: 0.75, K: 4.25, Ca: 3.75, Mg: 1.75, NO3: 11.25, SO4: 1.75, P: 1.25, Fe: 35, Mn: 7, Zn: 3.5, B: 35, Cu: 1.1, Mo: 1 },
        stages: { start: { K: -1, Ca: 0.5, Fe: 10, B: 10 }, flowering: { K: 1, NO3: 1 }, highwater: { K: -1, Ca: 0.5 }, winter: { NH4: -1, NO3: -1 } } }
    } },
    { id: "gerbera", name: "거베라", en: "Gerbera", sci: "Gerbera jamesonii", group: "flower", bas: "gerbera", naDischarge: 4, uptake: { Na: 0.4, Cl: 0.6 }, media: {
      inert: { page: 75,
        target: { pH: "5.2-6.0", EC: 2, K: 6, Ca: 5, Mg: 2, NO3: 13, SO4: 2.5, P: 1, Cl: 2, Fe: 40, Mn: 3, Zn: 5, B: 40, Cu: 1, Mo: 0.5 }, limit: { NH4: 0.5, Na: 6, HCO3: 0.5 },
        solution: { pH: 5.3, EC: 1.6, NH4: 1.5, K: 5.5, Ca: 3, Mg: 1, NO3: 10.25, SO4: 1.25, P: 1.25, Cl: 1, Fe: 35, Mn: 5, Zn: 4, B: 30, Cu: 0.75, Mo: 0.5 },
        stages: { start: { NH4: -0.5, K: -1, Ca: 0.5, Mg: 0.25, Fe: 10, B: 10 }, flowering: { K: 1, NO3: 1 } } },
      organic: { page: 76,
        target: { pH: "5.5-6.0", EC: 0.8, K: 2.2, Ca: 2, Mg: 0.8, NO3: 5, SO4: 1, P: 0.75, Cl: 1.5, Fe: 15, Mn: 1, Zn: 2, B: 20, Cu: 1, Mo: 0.3 }, limit: { NH4: 0.1, Na: 2, HCO3: 0.1 },
        solution: { pH: 5.3, EC: 1.6, NH4: 0.75, K: 5, Ca: 3.25, Mg: 1.25, NO3: 10, SO4: 1.5, P: 1.25, Cl: 0.5, Fe: 35, Mn: 5, Zn: 4, B: 30, Cu: 0.75, Mo: 0.5 },
        stages: { start: { NH4: -0.5, K: -1, Ca: 0.5, Mg: 0.25, Fe: 10, B: 10 }, flowering: { K: 1, NO3: 1 } } }
    } },
    { id: "carnation", name: "카네이션", en: "Carnation", sci: "Dianthus caryophyllus", group: "flower", bas: null, naDischarge: 4, uptake: { Na: 0.5, Cl: 0.7 }, media: {
      organic: { page: 72,
        target: { EC: 1.3, K: 3, Ca: 3, Mg: 1.5, NO3: 6, SO4: 2, P: 0.8, Fe: 15, Mn: 1, Zn: 2, B: 25, Cu: 1, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 1.7, Na: 1.7, HCO3: 0.1 },
        solution: { EC: 1.8, NH4: 1, K: 6.25, Ca: 3.75, Mg: 1, NO3: 13, SO4: 1.25, P: 1.25, Fe: 25, Mn: 10, Zn: 4, B: 30, Cu: 0.75, Mo: 0.5 },
        stages: {  } }
    } },
    { id: "alstroemeria", name: "알스트로메리아", en: "Alstroemeria", sci: "Alstroemeria", group: "flower", bas: null, naDischarge: 5, uptake: { Na: 0.3, Cl: 0.5 }, media: {
      inert: { page: 66,
        target: { pH: "5.5", EC: 2.8, K: 8, Ca: 10, Mg: 3, NO3: 20, SO4: 6.5, P: 1, Fe: 30, Mn: 3, Zn: 2, B: 20, Cu: 1, Mo: 0.3 }, limit: { NH4: 0.5, Cl: 2.5, Na: 2.5, HCO3: 0.5 },
        solution: { pH: 5.3, EC: 3, NH4: 1.5, K: 10, Ca: 7.5, Mg: 2, NO3: 20.75, SO4: 4, P: 1.75, Fe: 50, Mn: 7, Zn: 3, B: 30, Cu: 1, Mo: 0.7 },
        stages: { start: { NH4: -0.5, K: -1, Ca: 0.5, Mg: 0.25, Fe: 10, B: 10 }, flowering: { K: 1, NO3: 1 } } },
      organic: { page: 67,
        target: { pH: "5.5-6.0", EC: 1, K: 3, Ca: 2.5, Mg: 1, NO3: 7, SO4: 1, P: 1, Fe: 15, Mn: 3, Zn: 1, B: 30, Cu: 0.3, Mo: 0.2 }, limit: { NH4: 0.1, Cl: 2, Na: 2, HCO3: 0.1 },
        solution: { pH: 5.3, EC: 3, NH4: 1.5, K: 10, Ca: 7.5, Mg: 2, NO3: 20.75, SO4: 4, P: 1.75, Fe: 50, Mn: 7, Zn: 3, B: 30, Cu: 1, Mo: 0.7 },
        stages: { start: { NH4: -0.5, K: -1, Ca: 0.5, Mg: 0.25, Fe: 10, B: 10 }, flowering: { K: 1, NO3: 1 } } }
    } },
    { id: "anthurium", name: "안스리움", en: "Anthurium", sci: "Anthurium scherzerianum", group: "flower", bas: null, naDischarge: 3, uptake: { Na: 0.3, Cl: 0.5 }, media: {
      inert: { page: 69,
        target: { pH: "5.2-6.0", EC: 1, K: 3, Ca: 2, Mg: 1.2, NO3: 5, SO4: 1.5, P: 0.75, Fe: 15, Mn: 2, Zn: 4, B: 40, Cu: 1, Mo: 0.5 }, limit: { NH4: 0.5, Cl: 2, Na: 2, HCO3: 0.5 },
        solution: { pH: 5.3, EC: 0.9, NH4: 0.3, K: 3.9, Ca: 1.3, Mg: 1, NO3: 6.4, SO4: 0.8, P: 0.8, Fe: 15, Mn: 0, Zn: 3, B: 30, Cu: 0.75, Mo: 0.5 },
        stages: { start: { NH4: -0.3, K: 0.55, Ca: -0.5, NO3: -0.75, Fe: 5, B: 5 } } },
      organic: { page: 71, variants: {
        growth: { target: { pH: "5.5-6.0", EC: 0.8, K: 1.6, Ca: 1.2, Mg: 0.5, NO3: 4, SO4: 0.8, P: 0.5, Fe: 8, Mn: 2, Zn: 2, B: 15, Cu: 0.7, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 1.7, Na: 1.7, HCO3: 0.1 },
          solution: { pH: 5.3, EC: 1.7, NH4: 1.1, K: 5.5, Ca: 3, Mg: 0.75, NO3: 10.9, SO4: 1.1, P: 1, Fe: 15, Mn: 0, Zn: 3, B: 10, Cu: 0.5, Mo: 0.5 } },
        flowering: { target: { pH: "5.5-6.0", EC: 0.8, K: 1.6, Ca: 1, Mg: 0.5, NO3: 3, SO4: 1.4, P: 0.5, Fe: 8, Mn: 2, Zn: 2, B: 15, Cu: 0.7, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 1.7, Na: 1.7, HCO3: 0.1 },
          solution: { pH: 5.3, EC: 1.5, NH4: 1, K: 5.5, Ca: 2.5, Mg: 0.75, NO3: 8.5, SO4: 1.75, P: 1, Fe: 15, Mn: 0, Zn: 3, B: 10, Cu: 0.5, Mo: 0.5 } } } },
      organicDrain: { page: 70,
        target: { pH: "5.2-6.0", EC: 1, K: 3, Ca: 2, Mg: 1.2, NO3: 5, SO4: 1.5, P: 0.75, Fe: 15, Mn: 2, Zn: 4, B: 40, Cu: 1, Mo: 0.5 }, limit: { NH4: 0.5, Cl: 2, Na: 2, HCO3: 0.5 },
        solution: { pH: 5.3, EC: 0.8, NH4: 0.8, K: 3, Ca: 1, Mg: 0.7, NO3: 4.5, SO4: 1, P: 0.7, Fe: 15, Mn: 0, Zn: 3, B: 20, Cu: 0.5, Mo: 0.5 },
        stages: {  } }
    } },
    { id: "zantedeschia", name: "칼라", en: "Zantedeschia", sci: "Zantedeschia", group: "flower", bas: null, naDischarge: 5, uptake: null, media: {
      organic: { page: 81, variants: {
        growth: { target: { pH: "5.5-6.0", EC: 0.9, K: 2.4, Ca: 1.4, Mg: 0.6, NO3: 6, SO4: 1.4, P: 0.5, Fe: 8, Mn: 2, Zn: 2, B: 15, Cu: 0.7, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 2.5, Na: 2.5, HCO3: 0.1 },
          solution: { pH: 5.3, EC: 2.2, NH4: 1.4, K: 7.3, Ca: 4, Mg: 1, NO3: 14.1, SO4: 1.3, P: 2, Fe: 15, Mn: 5, Zn: 3, B: 10, Cu: 0.5, Mo: 0.5 } },
        flowering: { target: { pH: "5.5-6.0", EC: 0.7, K: 2.5, Ca: 1, Mg: 0.5, NO3: 3.5, SO4: 1.4, P: 0.5, Fe: 8, Mn: 2, Zn: 2, B: 15, Cu: 0.7, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 2.5, Na: 2.5, HCO3: 0.1 },
          solution: { pH: 5.3, EC: 1.6, NH4: 1, K: 6.5, Ca: 2.5, Mg: 0.75, NO3: 9, SO4: 1.75, P: 1.5, Fe: 15, Mn: 5, Zn: 3, B: 10, Cu: 0.5, Mo: 0.5 } } } },
      organicDrain: { page: 82,
        target: { pH: "5.5", EC: 1.7, K: 5.25, Ca: 4.25, Mg: 2, NO3: 12, SO4: 2.25, P: 0.6, Fe: 10, Mn: 5, Zn: 5, B: 35, Cu: 0.7, Mo: 0.5 }, limit: { NH4: 0.5, Cl: 2, Na: 2, HCO3: 0.5 },
        solution: { pH: 5.3, EC: 1.3, NH4: 0, K: 5, Ca: 2.5, Mg: 1, NO3: 8, SO4: 1.5, P: 1, Fe: 30, Mn: 5, Zn: 4, B: 20, Cu: 1, Mo: 1 },
        stages: {  } }
    } },
    { id: "bedding", name: "화단식물(비올라 등)", en: "Bedding plants", sci: "Viola 등", group: "pot", bas: null, naDischarge: 5, uptake: null, media: {
      organic: { page: 85, ebb: true, variants: {
        growth: { target: { pH: "5.5-6.0", EC: 0.6, K: 1.2, Ca: 1, Mg: 0.3, NO3: 2.5, SO4: 0.6, P: 0.5, Fe: 8, Mn: 2, Zn: 2, B: 15, Cu: 0.7, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 2.5, Na: 2.5, HCO3: 0.1 },
          solution: { pH: 5.3, EC: 1.1, NH4: 0.8, K: 3.7, Ca: 2, Mg: 0.5, NO3: 7.1, SO4: 0.7, P: 1, Fe: 15, Mn: 5, Zn: 3, B: 10, Cu: 0.5, Mo: 0.5 } },
        flowering: { target: { pH: "5.5-6.0", EC: 0.6, K: 1.3, Ca: 0.9, Mg: 0.5, NO3: 2, SO4: 1, P: 0.5, Fe: 8, Mn: 2, Zn: 2, B: 15, Cu: 0.7, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 2.5, Na: 2.5, HCO3: 0.1 },
          solution: { pH: 5.3, EC: 1.1, NH4: 0.6, K: 4.4, Ca: 1.7, Mg: 0.5, NO3: 6, SO4: 1.2, P: 1, Fe: 15, Mn: 5, Zn: 3, B: 10, Cu: 0.5, Mo: 0.5 } } } }
    } },
    { id: "poinsettia", name: "포인세티아", en: "Poinsettia", sci: "Euphorbia pulcherrima", group: "pot", bas: null, naDischarge: 5, uptake: null, media: {
      organic: { page: 86, ebb: true,
        target: { pH: "5.5-6.0", EC: 0.7, K: 1.6, Ca: 1.4, Mg: 0.6, NO3: 4, SO4: 0.8, P: 0.5, Fe: 8, Mn: 2, Zn: 2, B: 15, Cu: 0.7, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 2.5, Na: 2.5, HCO3: 0.1 },
        solution: { pH: 5.3, EC: 1.8, NH4: 1.75, K: 3.5, Ca: 3.75, Mg: 1, NO3: 11.75, SO4: 1, P: 1, Fe: 15, Mn: 5, Zn: 3, B: 10, Cu: 0.5, Mo: 0.5 },
        stages: {  } }
    } },
    { id: "potflower", name: "분화(제라늄 등)", en: "Flowering pot plants", sci: "Pelargonium 등", group: "pot", bas: null, naDischarge: 5, uptake: null, media: {
      organic: { page: 87, ebb: true, variants: {
        growth: { target: { pH: "5.5-6.0", EC: 1, K: 2.4, Ca: 1.4, Mg: 0.6, NO3: 6, SO4: 1, P: 0.5, Fe: 10, Mn: 2, Zn: 2, B: 10, Cu: 0.7, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 3.5, Na: 3.5, HCO3: 0.1 },
          solution: { pH: 5.3, EC: 2.2, NH4: 1.4, K: 7.3, Ca: 4, Mg: 1, NO3: 14.1, SO4: 1.3, P: 2, Fe: 20, Mn: 5, Zn: 3, B: 10, Cu: 0.5, Mo: 0.5 } },
        flowering: { target: { pH: "5.5-6.0", EC: 0.8, K: 2.5, Ca: 1, Mg: 0.5, NO3: 3.5, SO4: 1.4, P: 0.5, Fe: 8, Mn: 2, Zn: 2, B: 15, Cu: 0.7, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 3.5, Na: 3.5, HCO3: 0.1 },
          solution: { pH: 5.3, EC: 1.6, NH4: 1, K: 6.5, Ca: 2.5, Mg: 0.75, NO3: 9, SO4: 1.75, P: 1.5, Fe: 20, Mn: 5, Zn: 3, B: 10, Cu: 0.5, Mo: 0.5 } } } }
    } },
    { id: "foliage", name: "관엽식물(고무나무 등)", en: "Foliage plants", sci: "Ficus 등", group: "pot", bas: null, naDischarge: 5, uptake: null, media: {
      organic: { page: 88, ebb: true,
        targets: {
          growth: { target: { pH: "5.5-6.0", EC: 1.2, K: 4, Ca: 2, Mg: 0.7, NO3: 7.5, SO4: 1.5, P: 0.5, Fe: 10, Mn: 2, Zn: 2, B: 10, Cu: 0.7, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 2.5, Na: 2.5, HCO3: 0.1 } },
          market: { target: { pH: "5.5-6.0", EC: 1, K: 3, Ca: 1.7, Mg: 0.6, NO3: 6, SO4: 1, P: 0.5, Fe: 10, Mn: 2, Zn: 2, B: 10, Cu: 0.7, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 2.5, Na: 2.5, HCO3: 0.1 } } },
        variants: {
          standard: { solution: { pH: 5.3, EC: 1.7, NH4: 1, K: 6, Ca: 3.25, Mg: 1, NO3: 12.1, SO4: 1.2, P: 1, Fe: 20, Mn: 5, Zn: 3, B: 10, Cu: 0.5, Mo: 0.5 } },
          heavy: { solution: { pH: 5.3, EC: 2.5, NH4: 1.75, K: 9, Ca: 5, Mg: 1.25, NO3: 18, SO4: 2, P: 1.25, Fe: 20, Mn: 5, Zn: 3, B: 10, Cu: 0.5, Mo: 0.5 } },
          slow: { solution: { pH: 5.3, EC: 1.5, NH4: 1, K: 5.5, Ca: 2.5, Mg: 0.75, NO3: 8.5, SO4: 1.75, P: 1, Fe: 15, Mn: 5, Zn: 3, B: 10, Cu: 0.5, Mo: 0.5 } } } }
    } },
    { id: "phalaenopsis", name: "호접란", en: "Phalaenopsis", sci: "Phalaenopsis", group: "pot", bas: null, naDischarge: 0, uptake: null, media: {
      bark: { page: 89,
        target: { pH: "5.1", EC: 1.1, NH4: 0.9, K: 2.8, Ca: 1.5, Mg: 1, NO3: 6.5, SO4: 1, P: 1, Fe: 10, Mn: 5, Zn: 4, B: 8, Cu: 0.5, Mo: 0.1 }, limit: { Cl: 1.7, Na: 1.7, HCO3: 0.1 },
        variants: {
          growth: { solution: { pH: 5.5, EC: 1.2, NH4: 0.5, K: 3.6, Ca: 2.5, Mg: 1.5, NO3: 7.7, SO4: 1.7, P: 1, Urea: 5, Fe: 30, Mn: 15, Zn: 4, B: 15, Cu: 0.5, Mo: 0.5 } },
          flowering: { solution: { pH: 5.5, EC: 1.1, NH4: 0.4, K: 4.6, Ca: 1.7, Mg: 1.2, NO3: 6, SO4: 1.9, P: 1, Urea: 5, Fe: 30, Mn: 15, Zn: 4, B: 15, Cu: 0.5, Mo: 0.5 } } } },
      organic: { page: 90, note: "책에는 NH₄ 대신 요소태 질소로 주어도 된다고 적혀 있습니다.",
        target: { pH: "5.5-6.0", EC: 0.7, K: 1.2, Ca: 1, Mg: 0.3, NO3: 2.5, SO4: 0.6, P: 0.5, Fe: 8, Mn: 2, Zn: 2, B: 15, Cu: 0.7, Mo: 0.3 }, limit: { NH4: 0.1, Cl: 2, Na: 2, HCO3: 0.1 },
        solution: { pH: 5.3, EC: 1.1, NH4: 0.8, K: 3.7, Ca: 2, Mg: 0.5, NO3: 7.1, SO4: 0.7, P: 1, Fe: 15, Mn: 5, Zn: 3, B: 10, Cu: 0.5, Mo: 0.5 },
        stages: { flowerbase: { NH4: -0.2, K: 0.7, Ca: -0.3, Mg: 0.2, NO3: -1, SO4: 0.35 } } }
    } }
  ],

  /* 국내·일본 처방. me: 다량원소 me/L (P 는 3가 기준), ppm: 미량원소 mg/L, EC·pH: 자료에 인쇄된 값이 있을 때만.
   * general: 이 묶음의 작물에는 모두 보여 줍니다(범용 처방). 작물별 처방은 crops[].recipes 에 적습니다. 근권 목표값은 실려 있지 않습니다. */
  recipes: {
    enshi: { name: "일본 원시(園試) 표준액", short: "일본 원시", origin: "일본 · 범용", general: ["fruit", "leaf"],
      me: { NO3: 16, NH4: 4 / 3, P: 4, K: 8, Ca: 8, Mg: 4, SO4: 4 }, ppm: MICRO_ENSHI, EC: 2.4,
      src: "[R] 197쪽 표81~83 · [T] 96쪽 · [N] 31쪽 · [P] Table 1 · [J] 表 8-2-48·49",
      note: "일본 원예시험장(園試)이 만든 범용 처방입니다. 박과 채소의 흡수 비율과 잘 맞고, 토마토·가지·피망·상추에서는 pH 가 오르기 쉽습니다([T] 99쪽). 생육 단계에 따라 농도를 조절해 씁니다." },
    kwonsi: { name: "한국 원시(원예시험장) 표준액", short: "한국 원시", origin: "한국 · 범용", general: ["fruit", "leaf"],
      me: { NO3: 14, NH4: 1, P: 3, K: 6, Ca: 8, Mg: 4, SO4: 4 }, ppm: MICRO_ENSHI, EC: 2.3, pH: 6.5,
      src: "[T] 97쪽 표 3-23 · [R] 39쪽 표18·177쪽 표73·274쪽 표117 · [N] 31쪽",
      note: "1987년 원예시험장에서 만든 범용 처방(N-P-K-Ca-Mg = 15-3-6-8-4 me/L)입니다." },
    yamazaki_tomato: { name: "야마자키 토마토 처방", short: "야마자키", origin: "일본",
      me: { NO3: 7, NH4: 2 / 3, P: 2, K: 4, Ca: 3, Mg: 2, SO4: 2 }, ppm: MICRO_YAMAZAKI,
      src: "[R] 157~159쪽 표59~64 · [T] 97쪽 표 3-22 · [N] 31쪽", note: YAMAZAKI_NOTE + " 토마토는 여름철에 표준 농도, 겨울철에 약 1.5배로 관리합니다([R] 161쪽)." },
    yamazaki_cucumber: { name: "야마자키 오이 처방", short: "야마자키", origin: "일본",
      me: { NO3: 13, NH4: 1, P: 3, K: 6, Ca: 7, Mg: 4, SO4: 4 }, ppm: MICRO_YAMAZAKI,
      src: "[R] 177쪽 표73 · [T] 97쪽 표 3-22 · [N] 31쪽 · [P] Table 1 · [J] 表 8-2-48", note: YAMAZAKI_NOTE },
    yamazaki_melon: { name: "야마자키 멜론 처방", short: "야마자키", origin: "일본",
      me: { NO3: 13, NH4: 4 / 3, P: 4, K: 6, Ca: 7, Mg: 3, SO4: 3 }, ppm: MICRO_YAMAZAKI,
      src: "[T] 97쪽 표 3-22 · [N] 31쪽 · [R] 222쪽 표90", note: YAMAZAKI_NOTE + " [R] 222쪽 표90 은 줄이 한 칸씩 밀려 인쇄되어 있어 비료량 합계로 확인했습니다." },
    yamazaki_pepper: { name: "야마자키 피망 처방", short: "야마자키 피망", origin: "일본",
      me: { NO3: 9, NH4: 2.5 / 3, P: 2.5, K: 6, Ca: 3, Mg: 1.5, SO4: 1.5 }, ppm: MICRO_YAMAZAKI,
      src: "[R] 167쪽 표69 · [T] 97쪽 표 3-22", note: YAMAZAKI_NOTE },
    yamazaki_strawberry: { name: "야마자키 딸기 처방", short: "야마자키", origin: "일본",
      me: { NO3: 5, NH4: 0.5, P: 1.5, K: 3, Ca: 2, Mg: 1, SO4: 1 }, ppm: MICRO_YAMAZAKI, EC: 0.8,
      src: "[R] 197쪽 표81·82 · [T] 97쪽 표 3-22", note: YAMAZAKI_NOTE + " 농촌진흥청 자료([R] 197쪽 표83)는 딸기 양액의 미량원소를 원시 처방과 같은 양(Fe 3, B 0.5, Mn 0.5, Zn 0.05, Cu 0.02, Mo 0.01 ppm)으로 싣고 있습니다." },
    chiba_strawberry: { name: "지바농시(千葉農試) 딸기 처방", short: "지바농시", origin: "일본",
      me: { NO3: 11, NH4: 1, P: 3, K: 6, Ca: 5, Mg: 4, SO4: 4 }, ppm: MICRO_ENSHI, EC: 1.8,
      src: "[R] 197쪽 표81~83 · [J] 表 8-2-48", note: "칼슘 비율을 낮춘 처방이라 원수에 칼슘이 많을 때 씁니다([R] 197쪽)." },
    yamazaki_eggplant: { name: "야마자키 가지 처방", short: "야마자키", origin: "일본",
      me: { NO3: 10, NH4: 1, P: 3, K: 7, Ca: 3, Mg: 2, SO4: 2 }, ppm: MICRO_YAMAZAKI,
      src: "[T] 97쪽 표 3-22 · [L] 19쪽", note: YAMAZAKI_NOTE + " 비료량 표가 실린 자료는 찾지 못했고, 다른 야마자키 처방과 같은 규칙(NO₃ = K + Ca)이 맞는 것을 확인했습니다." },
    yamazaki_lettuce: { name: "야마자키 상추 처방", short: "야마자키", origin: "일본",
      me: { NO3: 6, NH4: 0.5, P: 1.5, K: 4, Ca: 2, Mg: 1, SO4: 1 }, ppm: MICRO_YAMAZAKI,
      src: "[R] 232~234쪽 표98·99 · [T] 97쪽 표 3-22 · [N] 31쪽", note: YAMAZAKI_NOTE },
    yamazaki_shungiku: { name: "야마자키 쑥갓 처방", short: "야마자키", origin: "일본",
      me: { NO3: 12, NH4: 4 / 3, P: 4, K: 8, Ca: 4, Mg: 4, SO4: 4 }, ppm: MICRO_YAMAZAKI,
      src: "[R] 240쪽 표101 · [T] 97쪽 표 3-22", note: YAMAZAKI_NOTE + " 쑥갓은 철을 많이 흡수하므로 Fe-EDTA 를 물 1톤에 16 g 대신 25 g(Fe 약 3 ppm) 넣는 것이 좋습니다([R] 240쪽)." },
    nihhs_tomato: { name: "원예연 토마토 처방", short: "원예연", origin: "한국",
      me: { NO3: 9, NH4: 2 / 3, P: 2, K: 5, Ca: 4, Mg: 2, SO4: 2 }, ppm: MICRO_RDA,
      src: "[R] 157쪽 표59·60 · [T] 98쪽 표 3-24", note: "원예연구소(지금의 국립원예특작과학원) 처방으로, 모모타로·서광 같은 동양계 품종에 맞습니다([R] 157쪽). 철은 Fe-EDTA 15~25 g/톤(Fe 1.95~3.25 ppm) 범위에서 조절합니다." },
    nihhs_pepper: { name: "원예연 풋고추 전용액", short: "원예연 풋고추", origin: "한국",
      me: { NO3: 11, NH4: 1, P: 3, K: 7, Ca: 4, Mg: 2, SO4: 2 }, ppm: MICRO_RDA,
      src: "[R] 167쪽 표69 · [T] 98쪽 표 3-24", note: "1994년 원예연구소가 국내 고추의 식물체 분석값으로 만든 펄라이트 배지재배 전용액입니다. 철은 Fe-EDTA 15~25 g/톤 범위에서 조절합니다." },
    nihhs_cucumber: { name: "원예연 오이 배지경 전용액", short: "원예연", origin: "한국",
      me: { NO3: 12, NH4: 2 / 3, P: 2, K: 7, Ca: 5, Mg: 2, SO4: 2 }, ppm: MICRO_RDA,
      src: "[R] 177쪽 표73 · [T] 98쪽 표 3-24", note: "오이 배지경 재배 전용액(N-P-K-Ca-Mg = 12-2-7-5-2 me/L)입니다. 철은 Fe-EDTA 15~25 g/톤 범위에서 조절합니다." },
    nihhs_eggplant: { name: "가지 한국 원시액", short: "한국 원시(가지)", origin: "한국",
      me: { NO3: 11, NH4: 1, P: 3, K: 7, Ca: 4, Mg: 2, SO4: 2 }, ppm: MICRO_ENSHI,
      src: "[R] 185쪽 표76", note: "생육 초기에는 칼슘을 20% 늘리고 착과기 이후에는 칼륨을 20% 늘립니다([R] 184쪽)." },
    nihhs_watermelon: { name: "원예연 수박 전용액", short: "원예연", origin: "한국",
      me: { NO3: 11, NH4: 1, P: 3, K: 5, Ca: 6, Mg: 3, SO4: 3 }, ppm: MICRO_RDA, EC: 1.84, pH: 6.15,
      src: "[R] 216~217쪽 표89", note: "펄라이트 배지경 수박 전용액(N-P-K-Ca-Mg = 12-3-5-6-3 me/L)입니다. 철은 Fe-EDTA 15~25 g/톤 범위에서 조절합니다." },
    uos_squash: { name: "애호박 전용 배양액", short: "애호박 전용액", origin: "한국",
      me: { NO3: 11, NH4: 1, P: 3, K: 6, Ca: 5, Mg: 2, SO4: 2 }, ppm: { Fe: 2.6, B: 0.5, Mn: 0.5, Zn: 0.05, Cu: 0.01, Mo: 0.008 },
      src: "[R] 227~228쪽 그림 65", note: "[R]은 호박 전용 배양액을 서울시립대에서 개발했다고 적고 원액 조제량(100배 1톤: 질산칼륨 60.6, 질산칼슘 59.0, 제일인산암모늄 11.5, 황산마그네슘 24.6 kg)만 싣고 있어, 그 양에서 조성을 계산했습니다. 정식 뒤 착과기까지 EC 1.0, 그 뒤 1.5 안팎으로 관리합니다." },
    uos_lettuce: { name: "서울시립대 상추 처방", short: "서울시립대", origin: "한국",
      me: { NO3: 10.55, NH4: 0.35 + 2 / 3, P: 2, K: 6.7, Ca: 3.5, Mg: 2, SO4: 2 }, ppm: { Fe: 2, Mn: 0.3, Zn: 0.3, B: 0.45, Cu: 0.05, Mo: 0.05 },
      src: "[T] 98쪽 표 3-24 · [L] 48쪽", note: "[T]에는 NO₃ 10.6, NH₄ 1.0 으로 반올림되어 있습니다. [L]에 실린 비료 구성(비료용 질산칼슘 Ca 3.5, 질산칼륨 6.7, 황산마그네슘 2, 제일인산암모늄 P 2 me/L)에서 나오는 값으로 넣었습니다." },
    /* 근거 자료가 한 곳뿐인 처방 (single: true). 화면에 '근거 자료 1곳'으로 표시합니다. */
    uos_tomato_early: { name: "서울시립대 토마토 처방 (육묘→초기)", short: "서울시립대 · 육묘→초기", origin: "한국 · 근거 자료 1곳", single: true,
      me: { NO3: 16.3, NH4: 1.85, P: 3.3, K: 8, Ca: 7.5, Mg: 4, SO4: 4 }, ppm: MICRO_UOS,
      src: "[L] 20쪽", note: "서울시립대 토마토 처방의 육묘기부터 생육 초기까지 조성입니다. 자료의 NH₄ 1.85 를 그대로 넣어 음이온이 0.05 meq/L 많고, 그만큼 질산이 덜 들어갑니다. " + SINGLE_NOTE.replace(" 조성의 전하 균형은 맞습니다.", "") },
    uos_tomato_late: { name: "서울시립대 토마토 처방 (초기→말기)", short: "서울시립대 · 초기→말기", origin: "한국 · 근거 자료 1곳", single: true,
      me: { NO3: 12.6, NH4: 0.6, P: 3, K: 7, Ca: 6, Mg: 3, SO4: 3 }, ppm: MICRO_UOS,
      src: "[L] 20쪽", note: "서울시립대 토마토 처방의 생육 초기 이후부터 말기까지 조성입니다. " + SINGLE_NOTE },
    uos_cucumber_early: { name: "서울시립대 오이 처방 (육묘→초기)", short: "서울시립대 · 육묘→초기", origin: "한국 · 근거 자료 1곳", single: true,
      me: { NO3: 11, NH4: 1.6, P: 3.3, K: 6, Ca: 4.5, Mg: 3.5, SO4: 3.5 }, ppm: MICRO_UOS,
      src: "[L] 20쪽", note: "서울시립대 오이 처방의 육묘기부터 생육 초기까지 조성입니다. " + SINGLE_NOTE },
    uos_cucumber_late: { name: "서울시립대 오이 처방 (초기→말기)", short: "서울시립대 · 초기→말기", origin: "한국 · 근거 자료 1곳", single: true,
      me: { NO3: 8.9, NH4: 0.5, P: 3.3, K: 5, Ca: 4.5, Mg: 3.5, SO4: 3.5 }, ppm: MICRO_UOS,
      src: "[L] 20쪽", note: "서울시립대 오이 처방의 생육 초기 이후부터 말기까지 조성입니다. " + SINGLE_NOTE },
    uos_hotpepper_early: { name: "서울시립대 고추 처방 (육묘→초기)", short: "서울시립대 · 육묘→초기", origin: "한국 · 근거 자료 1곳", single: true,
      me: { NO3: 11.5, NH4: 1.8, P: 3.9, K: 5.8, Ca: 5.2, Mg: 3.5, SO4: 3.5 }, ppm: MICRO_UOS,
      src: "[L] 19쪽", note: "서울시립대 고추 처방의 육묘기부터 생육 초기까지 조성입니다. " + SINGLE_NOTE },
    uos_hotpepper_late: { name: "서울시립대 고추 처방 (초기→말기)", short: "서울시립대 · 초기→말기", origin: "한국 · 근거 자료 1곳", single: true,
      me: { NO3: 9.8, NH4: 0.5, P: 3.6, K: 6, Ca: 4.5, Mg: 3, SO4: 3 }, ppm: MICRO_UOS,
      src: "[L] 19쪽", note: "서울시립대 고추 처방의 생육 초기 이후부터 말기까지 조성입니다. " + SINGLE_NOTE },
    yamazaki_turnip: { name: "야마자키 순무 처방", short: "야마자키", origin: "일본 · 근거 자료 1곳", single: true,
      me: { NO3: 14, NH4: 2 / 3, P: 2, K: 10, Ca: 4, Mg: 2, SO4: 2 }, ppm: MICRO_YAMAZAKI,
      src: "[T] 97쪽 표 3-22", note: YAMAZAKI_NOTE + " 가을~겨울 재배 기준입니다. " + SINGLE_NOTE },
    yamazaki_mitsuba: { name: "야마자키 삼엽채 처방", short: "야마자키", origin: "일본 · 근거 자료 1곳", single: true,
      me: { NO3: 9, NH4: 5 / 3, P: 5, K: 7, Ca: 2, Mg: 2, SO4: 2 }, ppm: MICRO_YAMAZAKI,
      src: "[T] 97쪽 표 3-22", note: YAMAZAKI_NOTE + " 겨울 재배 기준입니다. " + SINGLE_NOTE },
    yamazaki_semiheading: { name: "야마자키 반결구상추 처방", short: "야마자키 · 반결구", origin: "일본 · 근거 자료 1곳", single: true,
      me: { NO3: 8, NH4: 1, P: 3, K: 6, Ca: 2, Mg: 1.5, SO4: 1.5 }, ppm: MICRO_YAMAZAKI,
      src: "[T] 97쪽 표 3-22", note: YAMAZAKI_NOTE + " 반결구상추의 겨울 재배 기준입니다. " + SINGLE_NOTE }
  },

  /* [B] 3장 근권 분석 등급표 (자유배액 A 표). 배액을 재사용해도 급액(점적액) 기준으로 계산하므로 A 표의 보정량을 씁니다([B] 부록 방법 1).
   * limits: 등급 1~5 의 범위(EC(c) 로 환산한 값, 미량원소는 환산하지 않음). 3 이 정상. adjust: 등급별 보정량(다량 mmol/L, 미량 %), 1·2 는 더하고 4·5 는 뺌.
   * pLowPh: 근권 pH 가 6.5 미만일 때 P 2등급 보정량. kCa: K·Ca 가 모두 정상인데 K/Ca 가 factor 를 넘을 때의 추가 보정. nh4Extra: pH 조합 6·7·8 의 NH4 추가량.
   * 책의 오식 두 곳은 고쳐 넣었습니다: 토마토 Mg 2등급 '> 2.7' → '< 2.7'(p.35), 파프리카 Fe 1등급 '> 6.0' → '< 6.0'(p.43). 그 밖의 숫자는 인쇄 그대로입니다(예: 토마토 Ca 5등급 보정 1.75).
   * out: 이 범위를 벗어난 분석값은 방식의 적용 범위 밖(Buiten A.V.W.)이라 시료·분석을 먼저 확인해야 합니다. */
  bas: {
    tomato: { title: "3.2.2 A Gewas : Tomaat (vrije drainage)", page: 34, ecC: 3.7, target: { pH: 5.5, K: 8, Ca: 10, Mg: 4.5, NO3: 23, SO4: 6.8, P: 1, Fe: 25, Mn: 7, Zn: 7, B: 50, Cu: 0.7 },
      limits: {
        K: ["< 5.0", "5.0-6.4", "6.5-10.0", "10.1-13.0", "> 13.0"],
        Ca: ["< 6.0", "6.0-7.9", "8.0-12.0", "12.1-15.0", "> 15.0"],
        Mg: ["", "< 2.7", "2.7-6.5", "> 6.5", ""],
        NO3: ["< 14.0", "14.0-16.9", "17.0-28.0", "28.1-30.0", "> 30.0"],
        SO4: ["", "< 4.0", "4.0-9.0", "> 9.0", ""],
        P: ["", "< 0.70", "0.70-2.00", "> 2.00", ""],
        Fe: ["< 15.0", "15.0-17.9", "18.0-35.0", "35.1-50.0", "> 50.0"],
        Mn: ["", "< 3.0", "3.0-10.0", "10.1-15.0", "> 15.0"],
        Zn: ["< 3.0", "3.0-4.9", "5.0-10.0", "10.1-15.0", "> 15.0"],
        B: ["< 15", "15-34", "35-65", "66-90", "> 90"],
        Cu: ["< 0.3", "0.3-0.4", "0.5-1.5", "1.6-2.5", "> 2.5"]
      },
      adjust: { K: [3, 1.5, 0, 1.5, 3], Ca: [1.5, 0.75, 0, 0.75, 1.75], Mg: [null, 0.5, 0, 0.25, null], NO3: [3, 1.5, 0, 1.5, 3], SO4: [null, 0.5, 0, 1, null], P: [null, 0.25, 0, 0.25, null], Fe: [50, 25, 0, 25, 50], Mn: [null, 25, 0, 25, 50], Zn: [50, 25, 0, 25, 50], B: [50, 25, 0, 25, 50], Cu: [50, 25, 0, 25, 50] },
      pLowPh: 0.5, kCa: { factor: 1.1, dK: -0.5, dCa: 0.25 }, nh4Extra: [0.4, 0.6, 0.8],
      ecRange: [2.5, 5], phRange: [5, 6.5],
      out: { low: { EC: 1.5, K: 3.5, Ca: 4.5, Mg: 1.4, NO3: 7, SO4: 1.7, P: 0.25 }, high: { pH: 7.5, EC: 6, NH4: 2, K: 16, Ca: 20, Mg: 9, NO3: 34, SO4: 13.5, P: 3.5, Cl: 20, Na: 10, HCO3: 2 } } },
    paprika: { title: "3.2.3 A Gewas : Paprika (vrije drainage)", page: 42, ecC: 2.7, target: { pH: 6.2, K: 5, Ca: 8.5, Mg: 3, NO3: 17, SO4: 3, P: 1.2, Fe: 15, Mn: 5, Zn: 7, B: 80, Cu: 0.7 },
      limits: {
        K: ["< 3.0", "3.0-3.9", "4.0-8.0", "8.1-9.5", "> 9.5"],
        Ca: ["< 5.0", "5.0-5.9", "6.0-10.0", "10.1-11.5", "> 11.5"],
        Mg: ["", "< 2.0", "2.0-4.0", "> 4.0", ""],
        NO3: ["< 8.0", "8.0-9.9", "10.0-25.0", "25.1-27.0", "> 27.0"],
        SO4: ["", "< 2.0", "2.0-4.5", "> 4.5", ""],
        P: ["< 0.50", "0.50-0.89", "0.90-1.50", "1.51-1.90", "> 1.90"],
        Fe: ["< 6.0", "6.0-8.9", "9.0-25.0", "25.1-40.0", "> 40.0"],
        Mn: ["", "< 3.0", "3.0-10.0", "10.1-15.0", "> 15.0"],
        Zn: ["< 3.0", "3.0-4.9", "5.0-10.0", "10.1-15.0", "> 15.0"],
        B: ["< 40", "41-59", "60-100", "101-120", "> 120"],
        Cu: ["< 0.3", "0.3-0.4", "0.5-1.5", "1.6-2.5", "> 2.5"]
      },
      adjust: { K: [2, 1, 0, 1, 2], Ca: [1.5, 0.75, 0, 0.75, 1.5], Mg: [null, 0.25, 0, 0.25, null], NO3: [3, 1.5, 0, 1.5, 3], SO4: [null, 0.5, 0, 0.5, null], P: [0.5, 0.25, 0, 0.25, 0.5], Fe: [50, 25, 0, 25, 50], Mn: [null, 25, 0, 25, 50], Zn: [50, 25, 0, 25, 50], B: [50, 25, 0, 25, 50], Cu: [50, 25, 0, 25, 50] },
      pLowPh: 0.5, kCa: { factor: 1, dK: -1, dCa: 0.5 }, nh4Extra: [0, 0.3, 0.5],
      ecRange: [2, 4], phRange: [5, 7],
      out: { low: { EC: 1.5, K: 2, Ca: 4, Mg: 1, NO3: 6, SO4: 0.5, P: 0.4 }, high: { pH: 7.5, EC: 5, NH4: 2, K: 11, Ca: 15, Mg: 6, NO3: 30, SO4: 8, P: 2.75, Cl: 15, Na: 10, HCO3: 2 } } },
    cucumber: { title: "3.2.1 A Gewas : Komkommer (vrije drainage)", page: 28, ecC: 2.7, target: { pH: 5.2, K: 8, Ca: 6.5, Mg: 3, NO3: 18, SO4: 3.5, P: 0.9, Fe: 25, Mn: 7, Zn: 7, B: 50, Cu: 1.5 },
      limits: {
        K: ["< 4.5", "4.5-5.9", "6.0-10.0", "10.1-13.0", "> 13.0"],
        Ca: ["< 3.5", "3.5-4.9", "5.0-8.0", "8.1-11.0", "> 11.0"],
        Mg: ["", "< 1.5", "1.5-4.0", "> 4.0", ""],
        NO3: ["< 10.9", "11.0-13.4", "13.5-24.0", "24.1-27.0", "> 27.0"],
        SO4: ["", "< 2.2", "2.2-4.5", "> 4.5", ""],
        P: ["< 0.30", "0.30-0.59", "0.60-1.20", "1.21-1.75", "> 1.75"],
        Fe: ["< 15.0", "15.0-17.9", "18.0-35.0", "35.1-50.0", "> 50.0"],
        Mn: ["", "< 3.0", "3.0-10.0", "10.1-15.0", "> 15.0"],
        Zn: ["< 3.0", "3.0-4.9", "5.0-10.0", "10.1-15.0", "> 15.0"],
        B: ["< 25", "25-39", "40-70", "71-100", "> 100"],
        Cu: ["< 0.5", "0.5-0.8", "0.9-2.3", "2.4-3.7", "> 3.7"]
      },
      adjust: { K: [2, 1, 0, 1, 2], Ca: [1.5, 0.75, 0, 0.75, 1.5], Mg: [null, 0.25, 0, 0.25, null], NO3: [3, 1.5, 0, 1.5, 3], SO4: [null, 0.25, 0, 0.25, null], P: [0.5, 0.25, 0, 0.25, 0.5], Fe: [50, 25, 0, 25, 50], Mn: [null, 25, 0, 25, 50], Zn: [50, 25, 0, 25, 50], B: [50, 25, 0, 25, 50], Cu: [50, 25, 0, 25, 50] },
      pLowPh: 0.5, kCa: { factor: 1.5, dK: -0.5, dCa: 0.25 }, nh4Extra: [0.4, 0.6, 0.8],
      ecRange: [2, 4], phRange: [5, 6.5],
      out: { low: { EC: 1.5, K: 3, Ca: 2, Mg: 0.8, NO3: 7.5, SO4: 0.8, P: 0.25 }, high: { pH: 7.5, EC: 5, NH4: 2, K: 16, Ca: 14, Mg: 6, NO3: 30, SO4: 6, P: 3, Cl: 12, Na: 10, HCO3: 2 } } },
    eggplant: { title: "3.2.4. A Gewas : Aubergine (vrije drainage)", page: 48, ecC: 2.7, target: { pH: 5.5, K: 6.2, Ca: 6.2, Mg: 4.5, NO3: 20, SO4: 3, P: 0.9, Fe: 25, Mn: 7, Zn: 7, B: 80, Cu: 0.7 },
      limits: {
        K: ["< 4.0", "4.0-4.9", "5.0-8.0", "8.1-10.0", "> 10.0"],
        Ca: ["< 3.5", "3.5-4.4", "4.5-7.5", "7.6-10.0", "> 10.0"],
        Mg: ["", "< 3.5", "3.5-5.5", "> 5.5", ""],
        NO3: ["<12.0", "12.0-14.9", "15.0-25.0", "25.1-27.0", "> 27.0"],
        SO4: ["", "< 1.5", "1.5-4.0", "> 4.0", ""],
        P: ["< 0.30", "0.30-0.59", "0.60-1.20", "1.21-1.75", "> 1.75"],
        Fe: ["< 15.0", "15.0-17.9", "18.0-35.0", "35.1-50.0", "> 50.0"],
        Mn: ["", "< 3.0", "3.0-10.0", "10.1-15.0", "> 15.0"],
        Zn: ["< 3.0", "3.0-4.9", "5.0-10.0", "10.1-15.0", "> 15.0"],
        B: ["< 33", "33-54", "55-90", "91-120", "> 120"],
        Cu: ["< 0.3", "0.3-0.4", "0.5-1.5", "1.6-2.5", "> 2.5"]
      },
      adjust: { K: [2, 1, 0, 1, 2], Ca: [1.5, 0.75, 0, 0.75, 1.5], Mg: [null, 0.25, 0, 0.25, null], NO3: [3, 1.5, 0, 1.5, 3], SO4: [null, 0.5, 0, 0.5, null], P: [0.5, 0.25, 0, 0.25, 0.5], Fe: [50, 25, 0, 25, 50], Mn: [null, 25, 0, 25, 50], Zn: [50, 25, 0, 25, 50], B: [50, 25, 0, 25, 50], Cu: [50, 25, 0, 25, 50] },
      pLowPh: 0.5, kCa: { factor: 1.5, dK: -0.5, dCa: 0.25 }, nh4Extra: [0.4, 0.6, 0.8],
      ecRange: [2, 4], phRange: [5, 6.5],
      out: { low: { EC: 1.5, K: 3, Ca: 3, Mg: 2, NO3: 10, SO4: 1, P: 0.25 }, high: { pH: 7.5, EC: 5, NH4: 2, K: 12.5, Ca: 11, Mg: 7, NO3: 30, SO4: 6.5, P: 2.75, Cl: 10, Na: 10, HCO3: 2 } } },
    rose: { title: "3.3.1 A Gewas : Roos (vrije drainage)", page: 66, ecC: 2, target: { pH: 5.5, K: 5, Ca: 5, Mg: 2.5, NO3: 12.5, SO4: 2.5, P: 0.9, Fe: 25, Mn: 3, Zn: 3.5, B: 20, Cu: 1 },
      limits: {
        K: ["< 3.0", "3.0-3.9", "4.0-7.0", "7.1-9.0", "> 9.0"],
        Ca: ["< 3.0", "3.0-3.9", "4.0-7.0", "7.1-9.0", "> 9.0"],
        Mg: ["< 1.0", "1.0-1.5", "1.5-4.0", "4.1-5.0", "> 5.0"],
        NO3: ["< 6.0", "6.0-7.9", "8.0-16.0", "16.1-18.0", "> 18.0"],
        SO4: ["", "< 1.5", "1.5-4.0", "> 4.0", ""],
        P: ["< 0.30", "0.30-0.59", "0.60-1.20", "1.21-1.75", "> 1.75"],
        Fe: ["< 15.0", "15.0-19.9", "20.0-35.0", "35.1-50.0", "> 50.0"],
        Mn: ["", "< 1.0", "1.0-4.0", "4.1-6.0", "> 6.0"],
        Zn: ["< 2.0", "2.0-2.9", "3.0-5.0", "5.1-8.8", "> 8.9"],
        B: ["< 5", "5-9", "10-25", "26-30", "> 30"],
        Cu: ["< 0.3", "0.3-0.4", "0.5-3.0", "3.1-4.0", "> 4.0"]
      },
      adjust: { K: [2, 1, 0, 1, 2], Ca: [1.5, 0.75, 0, 0.75, 1.5], Mg: [0.5, 0.25, 0, 0.25, 0.5], NO3: [3, 1.5, 0, 1.5, 3], SO4: [null, 0.5, 0, 0.5, null], P: [0.5, 0.25, 0, 0.25, 0.5], Fe: [50, 25, 0, 25, 50], Mn: [null, 25, 0, 25, 50], Zn: [50, 25, 0, 25, 50], B: [50, 25, 0, 25, 50], Cu: [50, 25, 0, 25, 50] },
      pLowPh: 0.5, kCa: { factor: 1.5, dK: -0.5, dCa: 0.25 }, nh4Extra: [0.5, 0.75, 1],
      ecRange: [1.5, 3], phRange: [4.8, 6.2],
      out: { low: { EC: 1, K: 2, Ca: 2, Mg: 0.75, NO3: 5, SO4: 1, P: 0.25 }, high: { pH: 7, EC: 4, NH4: 2, K: 11, Ca: 10, Mg: 6, NO3: 20, SO4: 8, P: 2.75, Cl: 10, Na: 10, HCO3: 2 } } },
    gerbera: { title: "3.3.2 A Gewas : Gerbera (vrije drainage)", page: 72, ecC: 2, target: { pH: 5.2, K: 6, Ca: 5, Mg: 2, NO3: 13, SO4: 2.5, P: 1, Fe: 40, Mn: 3, Zn: 5, B: 40, Cu: 1 },
      limits: {
        K: ["< 4.0", "4.0-4.9", "5.0-9.0", "9.1-11.0", "> 11.0"],
        Ca: ["< 2.5", "2.5-3.9", "4.0-7.5", "7.6-8.5", "> 8.5"],
        Mg: ["", "< 1.0", "1.0-3.0", "> 3.0", ""],
        NO3: ["< 6.0", "6.0-7.9", "8.0-16.0", "16.1-22.9", "> 23.0"],
        SO4: ["", "< 1.5", "1.5-3.5", "> 3.5", ""],
        P: ["< 0.30", "0.31-0.69", "0.70-1.30", "1.31-2.00", "> 2.00"],
        Fe: ["< 20.0", "20.0-29.9", "30.0-60.0", "60.1-70.0", "> 70.0"],
        Mn: ["", "< 1.0", "1.0-4.0", "4.1-6.0", "> 6.0"],
        Zn: ["", "< 3.0", "3.0-7.0", "7.1-13.0", "> 13.0"],
        B: ["< 20", "20-34", "35-60", "61-80", "> 80"],
        Cu: ["< 0.3", "0.3-0.4", "0.5-2.5", "2.6-4.0", "> 4.0"]
      },
      adjust: { K: [2, 1, 0, 1, 2], Ca: [1.5, 0.75, 0, 0.75, 1.5], Mg: [null, 0.25, 0, 0.25, null], NO3: [3, 1.5, 0, 1.5, 3], SO4: [null, 0.5, 0, 0.5, null], P: [0.5, 0.25, 0, 0.25, 0.5], Fe: [50, 25, 0, 25, 50], Mn: [null, 25, 0, 25, 50], Zn: [null, 25, 0, 25, 50], B: [50, 25, 0, 25, 50], Cu: [50, 25, 0, 25, 50] },
      pLowPh: 0.5, kCa: { factor: 1.5, dK: -0.5, dCa: 0.25 }, nh4Extra: [0.4, 0.6, 0.8],
      ecRange: [1.5, 3], phRange: [5, 6.5],
      out: { low: { EC: 1, K: 3, Ca: 2, Mg: 0.5, NO3: 5, SO4: 1, P: 0.25 }, high: { pH: 7.5, EC: 4, NH4: 2, K: 11, Ca: 10, Mg: 4, NO3: 20, SO4: 8, P: 2.75, Cl: 10, Na: 10, HCO3: 2 } } }
  }
};
root.NUTRIENT_DATA = DATA;
if (typeof module === "object" && module.exports) module.exports = DATA;
})(typeof window !== "undefined" ? window : globalThis);
