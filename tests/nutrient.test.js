/* 농정나침반 · 양액 계산 검증
 *
 *   node tests/nutrient.test.js
 *
 * 외부 패키지 없이 돕니다. 실패하면 종료 코드 1.
 * 원자료의 숫자를 그대로 재현하는지를 봅니다.
 *  1) data/nutrient.js: 매뉴얼 조성·생육 단계 조정·국내·일본 처방의 전하 균형
 *  2) 2016 매뉴얼 13~16장에 인쇄된 A·B 탱크 처방 38건 (1,000 L, 100배. 분화류와 요소가 들어가는 호접란 포함)
 *  3) 2016 매뉴얼 6장 Table 3 (처방 7단계 예제)
 *  4) BAS 1999 부록 Tabel 1 (근권 분석 환산·등급·보정, 배액·원수 몫 차감)
 *  5) 단위 환산과 예외 처리   6) 분석하지 않은 성분   7) 급액 EC 와 생육 단계 조정
 *  8) 국내·일본 처방: 농촌진흥청 「수경재배」 등에 인쇄된 비료량 표 16건, 야마자키(1982) 표, 농도 배율
 *  9) 조성 목록과 목표값 찾기 (시기별 조성, 목표값이 여러 벌인 쪽, 배액 분석 표)
 */
const path = require("path");
const NC = require(path.join(__dirname, "..", "nutrient-calc.js"));
const DATA = require(path.join(__dirname, "..", "data", "nutrient.js"));

let passed = 0, failed = 0;
function ok(cond, msg) { if (cond) passed++; else { failed++; console.log("  ✗ " + msg); } }
function near(actual, expected, tol, msg) { ok(Math.abs(actual - expected) <= tol, `${msg}: 기대 ${expected}, 계산 ${Number(actual).toFixed(4)}`); }
function section(name) { console.log("\n" + name); }
const crop = (id) => DATA.crops.find((c) => c.id === id);

/* 1 ─ 데이터 */
section("1. 데이터 전하 균형");
let nSol = 0, nStage = 0, nRecipe = 0;
// 책에 인쇄된 조정값의 전하가 맞지 않는 곳 (양이온 − 음이온, meq/L). 인쇄 그대로 넣고 화면에서 알린다.
const UNBALANCED_STAGE = { "phalaenopsis/organic/flowerbase": 0.6 };
for (const c of DATA.crops) {
  ok(DATA.groups[c.group], `${c.id} 묶음 ${c.group}`);
  ok(NC.entryList(DATA, c).length > 0, `${c.id} 고를 수 있는 조성이 하나 이상`);
  if (c.bas) ok(DATA.bas[c.bas], `${c.id} BAS 표 ${c.bas}`);
  for (const id of c.recipes || []) ok(DATA.recipes[id], `${c.id} 처방 ${id} 정의`);
  for (const [mid, m] of Object.entries(c.media)) {
    ok(DATA.media[mid], `${c.id}/${mid} 배지 정의`);
    ok(!!m.variants !== !!m.solution, `${c.id}/${mid} 조성은 solution 또는 variants 중 하나`);
    const sols = m.variants ? Object.entries(m.variants).map(([k, v]) => [k, v.solution]) : [["", m.solution]];
    for (const [vk, s] of sols) {
      const tag = `${c.id}/${mid}${vk ? "/" + vk : ""}`;
      near(NC.sumCat(s), NC.sumAn(s), 0.011, `${tag} 조성 양·음이온합`);
      nSol++;
      if (vk) ok(vk in DATA.stages, `${tag} 시기 이름`);
      const e = NC.resolveEntry(DATA, c, mid, vk, "");
      ok(e.solution === s && e.stageKey === vk && e.target && e.target.EC > 0 && e.limit && e.ecStd === s.EC, `${tag} 조성·목표값을 읽을 수 있음`);
    }
    for (const [sid, d] of Object.entries(m.stages || {})) {
      ok(sid in DATA.stages, `${c.id}/${mid} 단계 이름 ${sid}`);
      near(NC.sumCat(d) - NC.sumAn(d), UNBALANCED_STAGE[`${c.id}/${mid}/${sid}`] || 0, 0.011, `${c.id}/${mid} ${sid} 조정의 전하`);
      nStage++;
    }
    for (const tk of Object.keys(m.targets || {})) ok(tk in DATA.stages, `${c.id}/${mid} 목표값 이름 ${tk}`);
  }
}
// 자료에 인쇄된 값의 전하가 맞지 않는 처방 (양이온 − 음이온, meq/L). 인쇄 그대로 넣는다.
const UNBALANCED_RECIPE = { uos_tomato_early: -0.05 };   // [L] 20쪽 NH4 1.85
for (const [id, r] of Object.entries(DATA.recipes)) {
  const s = NC.fromRecipe(r);
  near(NC.sumCat(s) - NC.sumAn(s), UNBALANCED_RECIPE[id] || 0, 1e-9, `처방 ${id} 양·음이온합`);
  if (r.single) ok(/근거 자료 1곳/.test(r.origin) && /한 곳뿐/.test(r.note), `처방 ${id} 근거 자료 1곳 표시`);
  ok(r.name && r.short && r.src, `처방 ${id} 이름·출처`);
  ok((r.general && r.general.length) || DATA.crops.some((c) => (c.recipes || []).includes(id)), `처방 ${id} 를 쓰는 작물이 있음`);
  ok(["Fe", "Mn", "Zn", "B", "Cu", "Mo"].every((k) => r.ppm[k] > 0), `처방 ${id} 미량원소 6종`);
  nRecipe++;
}
console.log(`  매뉴얼 조성 ${nSol}건, 단계 조정 ${nStage}건, 국내·일본 처방 ${nRecipe}건`);

/* 2 ─ 매뉴얼 인쇄 처방. 값은 kg(다량)·g(미량), 정수로 반올림되어 인쇄됨 */
section("2. 2016 매뉴얼 인쇄 처방 재현 (1,000 L · 100배)");
const PRINTED = [
  ["cucumber", "inert", 41, { cn_solid: 86, kno3: 18, fe_dtpa6: 1396, mn_edta: 429, zn_edta: 221, cu_edta: 32 }, { kno3: 55, mkp: 11, mgso4: 34, map: 5, borax: 239, namoo4: 12 }],
  ["cucumber", "organic", 42, { cn_solid: 97, kno3: 13, fe_dtpa6: 2793, mn_edta: 429, zn_edta: 221, cu_edta: 32 }, { kno3: 56, mkp: 16, mgso4: 37, map: 1, borax: 239, namoo4: 12 }],
  ["eggplant", "inert", 44, { cn_solid: 70, kno3: 36, fe_dtpa6: 1396, mn_edta: 429, zn_edta: 221, cu_edta: 32 }, { kno3: 28, mkp: 5, mgso4: 37, mgno3: 26, map: 10, borax: 335, namoo4: 12 }],
  ["eggplant", "organic", 45, { cn_solid: 81, kno3: 26, fe_dtpa6: 1396, mn_edta: 429, zn_edta: 221, cu_edta: 32 }, { kno3: 22, mkp: 17, mgso4: 37, mgno3: 32, borax: 335, namoo4: 12 }],
  ["melon", "inert", 47, { cn_solid: 86, kno3: 18, fe_dtpa6: 1396, mn_edta: 429, zn_edta: 221, cu_edta: 32 }, { kno3: 54, mkp: 11, mgso4: 34, map: 5, borax: 239, namoo4: 12 }],
  ["melon", "organic", 48, { cn_solid: 103, fe_dtpa6: 931, mn_edta: 429, zn_edta: 177, cu_edta: 21 }, { kno3: 59, k2so4: 4, mkp: 16, mgso4: 31, map: 1, borax: 191, namoo4: 12 }],
  ["strawberry", "inert", 50, { cn_solid: 78, kno3: 7, fe_dtpa6: 2793, mn_edta: 429, zn_edta: 309, cu_edta: 32 }, { kno3: 35, mkp: 10, mgso4: 37, map: 3, borax: 96, namoo4: 12 }],
  ["strawberry", "organic", 51, { cn_solid: 81, fe_dtpa6: 2793, mn_edta: 429, zn_edta: 309, cu_edta: 32 }, { kno3: 35, mkp: 14, mgso4: 37, borax: 96, namoo4: 12 }],
  ["sweetpepper", "inert", 53, { cn_solid: 108, fe_dtpa6: 1396, mn_edta: 429, zn_edta: 221, cu_edta: 43 }, { kno3: 51, k2so4: 4, mkp: 17, mgso4: 37, borax: 287, namoo4: 12 }],
  ["sweetpepper", "organic", 54, { cn_solid: 113, fe_dtpa6: 2793, mn_edta: 429, zn_edta: 221, cu_edta: 43 }, { kno3: 45, k2so4: 4, mkp: 17, mgso4: 37, borax: 287, namoo4: 12 }],
  ["tomato", "inert", 56, { cn_solid: 106, kno3: 23, cacl2: 6, fe_dtpa6: 1396, mn_edta: 429, zn_edta: 221, cu_edta: 32 }, { kno3: 20, k2so4: 35, mkp: 17, mgso4: 59, map: 3, borax: 287, namoo4: 12 }],
  ["tomato", "organic", 57, { cn_solid: 108, kno3: 20, cacl2: 6, fe_dtpa6: 2793, mn_edta: 429, zn_edta: 221, cu_edta: 32 }, { kno3: 19, k2so4: 35, mkp: 20, mgso4: 59, borax: 287, namoo4: 12 }],
  ["herbs", "water", 61, { cn_solid: 97, kno3: 26, fe_dtpa6: 2327, mn_edta: 429, zn_edta: 221, cu_edta: 43 }, { kno3: 33, mkp: 12, mgso4: 62, mgno3: 13, map: 4, borax: 335, namoo4: 12 }],
  ["herbs", "organic", 62, { cn_solid: 71, kno3: 9, fe_dtpa6: 1862, mn_edta: 215, zn_edta: 133, cu_edta: 21 }, { kno3: 40, k2so4: 6, mkp: 8, mgso4: 21, map: 6, borax: 96, namoo4: 12 }],
  ["lettuce", "water", 63, { cn_solid: 97, kno3: 13, fe_dtpa6: 3723, mn_edta: 300, zn_edta: 309, cu_edta: 43 }, { kno3: 48, k2so4: 17, mkp: 19, mgso4: 25, map: 1, borax: 383, namoo4: 24 }],
  ["alstroemeria", "inert", 66, { cn_solid: 162, fe_dtpa6: 4654, mn_edta: 300, zn_edta: 133, cu_edta: 43 }, { kno3: 43, k2so4: 35, mkp: 24, mgso4: 49, borax: 287, namoo4: 17 }],
  ["alstroemeria", "organic", 67, { cn_solid: 162, fe_dtpa6: 4654, mn_edta: 300, zn_edta: 133, cu_edta: 43 }, { kno3: 43, k2so4: 35, mkp: 24, mgso4: 49, borax: 287, namoo4: 17 }],
  ["anthurium", "inert", 69, { cn_solid: 28, kno3: 20, fe_dtpa6: 1396, zn_edta: 133, cu_edta: 32 }, { kno3: 12, mkp: 10, mgso4: 20, mgno3: 5, borax: 287, namoo4: 12 }],
  ["carnation", "organic", 72, { cn_solid: 81, kno3: 6, fe_dtpa6: 2327, mn_edta: 429, zn_edta: 177, cu_edta: 32 }, { kno3: 42, k2so4: 4, mkp: 14, mgso4: 25, map: 3, borax: 287, namoo4: 12 }],
  ["gerbera", "inert", 75, { cn_solid: 54, kno3: 16, cacl2: 6, fe_dtpa6: 3258, mn_edta: 215, zn_edta: 177, cu_edta: 32 }, { kno3: 32, k2so4: 4, mkp: 3, mgso4: 25, map: 12, borax: 287, namoo4: 12 }],
  ["gerbera", "organic", 76, { cn_solid: 65, kno3: 9, cacl2: 3, fe_dtpa6: 3258, mn_edta: 215, zn_edta: 177, cu_edta: 32 }, { kno3: 25, k2so4: 4, mkp: 15, mgso4: 31, map: 2, borax: 287, namoo4: 12 }],
  ["rose", "inert", 78, { cn_solid: 73, kno3: 8, fe_dtpa6: 3258, mn_edta: 300, zn_edta: 155, cu_edta: 47 }, { kno3: 25, mkp: 17, mgso4: 39, borax: 335, namoo4: 24 }],
  ["rose", "organic", 79, { cn_solid: 81, fe_dtpa6: 3258, mn_edta: 300, zn_edta: 155, cu_edta: 47 }, { kno3: 30, mkp: 17, mgso4: 43, borax: 335, namoo4: 24 }]
];
// 15장 일부와 16장(분화류): 한 쪽에 시기별 처방이 따로 인쇄된 쪽. [작물, 배지, 시기, 쪽, A, B]. 89쪽은 요소(urea)가 A 탱크에 들어간다.
const MICRO_A = { fe_dtpa6: 1396, mn_edta: 215, zn_edta: 133, cu_edta: 21 }, MICRO_B = { borax: 96, namoo4: 12 };
const PRINTED_POT = [
  ["anthurium", "organic", "growth", 71, { cn_solid: 65, kno3: 8, fe_dtpa6: 1396, zn_edta: 133, cu_edta: 21 }, { kno3: 36, k2so4: 6, mkp: 7, mgso4: 18, map: 6, ...MICRO_B }],
  ["anthurium", "organic", "flowering", 71, { cn_solid: 54, kno3: 12, fe_dtpa6: 1396, zn_edta: 133, cu_edta: 21 }, { kno3: 18, k2so4: 17, mkp: 7, mgso4: 18, map: 6, ...MICRO_B }],
  ["zantedeschia", "organic", "growth", 81, { cn_solid: 86, kno3: 11, ...MICRO_A }, { kno3: 42, k2so4: 5, mkp: 19, mgso4: 25, map: 7, ...MICRO_B }],
  ["zantedeschia", "organic", "flowering", 81, { cn_solid: 54, kno3: 18, ...MICRO_A }, { kno3: 17, k2so4: 17, mkp: 14, mgso4: 18, map: 6, ...MICRO_B }],
  ["bedding", "organic", "growth", 85, { cn_solid: 43, kno3: 6, ...MICRO_A }, { kno3: 21, k2so4: 3, mkp: 8, mgso4: 12, map: 5, ...MICRO_B }],
  ["bedding", "organic", "flowering", 85, { cn_solid: 37, kno3: 12, ...MICRO_A }, { kno3: 11, k2so4: 12, mkp: 10, mgso4: 12, map: 3, ...MICRO_B }],
  ["poinsettia", "organic", "", 86, { cn_solid: 81, ...MICRO_A }, { kno3: 35, mgso4: 25, map: 12, ...MICRO_B }],
  ["potflower", "organic", "growth", 87, { cn_solid: 86, kno3: 11, ...MICRO_A, fe_dtpa6: 1862 }, { kno3: 42, k2so4: 5, mkp: 19, mgso4: 25, map: 7, ...MICRO_B }],
  ["potflower", "organic", "flowering", 87, { cn_solid: 54, kno3: 18, ...MICRO_A, fe_dtpa6: 1862 }, { kno3: 17, k2so4: 17, mkp: 14, mgso4: 18, map: 6, ...MICRO_B }],
  ["foliage", "organic", "standard", 88, { cn_solid: 70, kno3: 10, ...MICRO_A, fe_dtpa6: 1862 }, { kno3: 40, k2so4: 3, mkp: 9, mgso4: 25, map: 4, ...MICRO_B }],
  ["foliage", "organic", "heavy", 88, { cn_solid: 108, kno3: 11, ...MICRO_A, fe_dtpa6: 1862 }, { kno3: 60, k2so4: 13, mkp: 7, mgso4: 31, map: 9, ...MICRO_B }],
  ["foliage", "organic", "slow", 88, { cn_solid: 54, kno3: 12, ...MICRO_A }, { kno3: 18, k2so4: 17, mkp: 7, mgso4: 18, map: 6, ...MICRO_B }],
  ["phalaenopsis", "bark", "growth", 89, { cn_solid: 54, urea: 15, fe_dtpa6: 2793, mn_edta: 644, zn_edta: 177, cu_edta: 21 }, { kno3: 22, k2so4: 3, mkp: 14, mgso4: 37, borax: 143, namoo4: 12 }],
  ["phalaenopsis", "bark", "flowering", 89, { cn_solid: 37, kno3: 13, urea: 15, fe_dtpa6: 2793, mn_edta: 644, zn_edta: 177, cu_edta: 21 }, { kno3: 10, k2so4: 12, mkp: 13, mgso4: 30, map: 1, borax: 143, namoo4: 12 }],
  ["phalaenopsis", "organic", "", 90, { cn_solid: 43, kno3: 6, ...MICRO_A }, { kno3: 21, k2so4: 3, mkp: 8, mgso4: 12, map: 5, ...MICRO_B }]
];
let nItems = 0;
function checkPrinted(tag, entry, pa, pb) {
  const p = NC.plan({ solution: entry.solution, ecStd: entry.ecStd, raw: {}, fert: NC.MANUAL_FERT, volume: 1000, factor: 100 });
  for (const [side, printed] of [["A", pa], ["B", pb]]) {
    const mine = {};
    for (const it of p.tanks[side]) mine[it.key] = it;
    for (const key of new Set([...Object.keys(printed), ...Object.keys(mine)])) {
      const it = mine[key], pv = printed[key] || 0;
      const micro = NC.FERT[key].micro;
      const mv = it ? (micro ? it.grams : it.kg) : 0;
      const tol = key in printed ? (micro ? Math.max(1, 0.012 * pv) : 1.0) : 0.5;   // 인쇄에 없는 항목은 반올림해서 0 이어야 함
      near(mv, pv, tol, `${tag} ${side} ${key}`);
      nItems++;
    }
  }
  near(p.recipe.no3Gap, 0, 0.011, `${tag} NO3 균형`);
  ok(p.warnings.length === 0, `${tag} 경고 없음 (${p.warnings.map((w) => w.code).join(",")})`);
  return p;
}
for (const [cid, mid, page, pa, pb] of PRINTED) checkPrinted(`p.${page} ${cid}/${mid}`, NC.resolveEntry(DATA, crop(cid), mid, "", ""), pa, pb);
for (const [cid, mid, vk, page, pa, pb] of PRINTED_POT) {
  const e = NC.resolveEntry(DATA, crop(cid), mid, vk, "");
  ok(e.page === page && e.stageKey === vk, `p.${page} ${cid}/${mid}/${vk} 쪽수·시기`);
  const p = checkPrinted(`p.${page} ${cid}/${mid}${vk ? "/" + vk : ""}`, e, pa, pb);
  if (e.solution.Urea) near(p.final.Urea, e.solution.Urea, 1e-9, `p.${page} ${cid} 요소태 N 그대로`);
}
console.log(`  처방 ${PRINTED.length + PRINTED_POT.length}건, 비교 항목 ${nItems}개`);

/* 3 ─ 매뉴얼 6장 Table 3 */
section("3. 2016 매뉴얼 Table 3 (처방 7단계)");
{
  const basic = { EC: 2.1, NH4: 0.5, K: 6.75, Ca: 5, Mg: 1.75, NO3: 16, SO4: 1.75, P: 1.25, Fe: 25 };
  const t = NC.makeTarget({ solution: basic, ecStd: 2.1, ionSum: 26,
    stage: { NH4: -0.25, K: -1, Ca: 0.5, Mg: 0.25 },                               // 3단계: 재배 시작
    corrections: { macro: { P: 0.25, NO3: -0.25 }, microPct: { Fe: 40 } } });      // 2단계: 예시 보정 (Fe 25 → 35)
  near(t.target.NH4, 0.25, 0.005, "4단계 NH4"); near(t.target.K, 7.14, 0.006, "4단계 K"); near(t.target.Ca, 6.83, 0.006, "4단계 Ca");
  near(t.target.Mg, 2.48, 0.006, "4단계 Mg"); near(t.target.NO3, 20.05, 0.006, "4단계 NO3"); near(t.target.SO4, 2.23, 0.006, "4단계 SO4");
  near(t.target.P, 1.5, 0.001, "4단계 P"); near(t.target.Fe, 35, 0.001, "4단계 Fe");
  // 5~7단계: 원수(Ca 0.25, HCO3 1.0 중 0.5 중화)와 배액 몫을 뺀다. 배액 몫 = 0.25 × 배액
  const f = 0.25;
  const drainPart = { K: 1.25, Ca: 1.9, Mg: 0.5, NO3: 4.25, SO4: 0.75, P: 0.3, Fe: 6.25 };
  const drain = {}; for (const k in drainPart) drain[k] = drainPart[k] / f;
  const raw = { Ca: 0.25 / (1 - f), HCO3: 1.0 / (1 - f) };
  const mix = NC.mixWater(raw, drain, f);
  const req = NC.additions(t.target, mix, { hco3Keep: 0.5 });
  near(req.add.K, 5.89, 0.006, "7단계 K"); near(req.add.Ca, 4.68, 0.006, "7단계 Ca"); near(req.add.Mg, 1.98, 0.006, "7단계 Mg");
  near(req.add.NO3, 15.80, 0.006, "7단계 NO3"); near(req.add.SO4, 1.48, 0.006, "7단계 SO4"); near(req.add.P, 1.2, 0.001, "7단계 P");
  near(req.add.Fe, 28.75, 0.001, "7단계 Fe"); near(req.acid, 0.5, 1e-9, "산(H+)");
  // NH4 목표(0.25)가 비료용 질산칼슘에 딸려 오는 양(Ca/5)보다 작으므로 NH4 없는 질산칼슘을 함께 쓴다
  const rec = NC.solve(req, Object.assign({}, NC.MANUAL_FERT, { caAlt: "cn_liquid" }));
  near(rec.supplied.NO3, 15.80, 0.02, "비료가 내는 NO3 = 목표 (이온 균형)"); near(rec.supplied.NH4, 0.25, 1e-9, "NH4 정확");
  near(rec.supplied.K, req.add.K, 1e-9, "K 정확"); near(rec.supplied.Ca, req.add.Ca, 1e-9, "Ca 정확"); near(rec.supplied.SO4, req.add.SO4, 1e-9, "SO4 정확");
}

/* 4 ─ BAS 부록 Tabel 1 */
section("4. BAS 1999 부록 Tabel 1 (배액 재사용, 점적액 기준)");
{
  const T = DATA.bas.tomato;
  const mat = { EC: 5.2, pH: 7, NH4: 0.1, K: 6.2, Na: 4.9, Ca: 12.1, Mg: 7.5, NO3: 17.1, Cl: 9.7, SO4: 11, HCO3: 0.5, P: 0.75, Fe: 26.3, Mn: 9.3, Zn: 9.9, B: 5, Cu: 1.2, Mo: 1.1 };
  const ev = NC.evaluateBAS(mat, T);
  near(ev.factors.cat, 3.7 / (5.2 - 0.97), 1e-9, "환산 계수 3.7/(5.2−0.1×9.7)");
  near(ev.converted.K, 5.4, 0.05, "환산 K"); near(ev.converted.Ca, 10.6, 0.05, "환산 Ca"); near(ev.converted.Mg, 6.6, 0.05, "환산 Mg");
  near(ev.converted.NO3, 15.0, 0.05, "환산 NO3"); near(ev.converted.SO4, 9.6, 0.05, "환산 SO4"); near(ev.converted.P, 0.66, 0.006, "환산 P");
  const c = ev.corrections;
  near(c.macro.K, 1.5, 1e-9, "보정 K +1.5"); ok(!("Ca" in c.macro), "Ca 보정 없음"); near(c.macro.Mg, -0.25, 1e-9, "보정 Mg −0.25");
  near(c.macro.NO3, 1.5, 1e-9, "보정 NO3 +1.5"); near(c.macro.SO4, -1, 1e-9, "보정 SO4 −1"); near(c.macro.P, 0.25, 1e-9, "보정 P +0.25 (pH 7)");
  near(c.microPct.B, 50, 1e-9, "보정 B +50%"); ok(ev.nh4.code === 7, "pH·NH4·HCO3 조합 7"); near(c.nh4Extra, 0.6, 1e-9, "NH4 +0.6");
  // 배액 몫(31%)과 원수 몫(69%)을 뺀다. 목표는 책의 'Drup.EC' 열을 그대로 준다.
  const drup = { NH4: 1.8, K: 10.2, Ca: 5.01, Mg: 1.99, NO3: 16.25, SO4: 3.16, P: 1.62, Fe: 11, Mn: 10, Zn: 5, B: 45, Cu: 0.75, Mo: 0.5 };
  const dra = { K: 12, Na: 6, Ca: 8.8, Mg: 4.1, NO3: 19.4, Cl: 5.8, SO4: 6.1, P: 1.36, Fe: 12.3, Mn: 11.2, Zn: 8.4, B: 40, Cu: 0.9, Mo: 1 };
  const fr = NC.drainFractionFromEC(1.2, 3.9, 0);
  near(fr, 0.3077, 0.0001, "배액 비율 1.2/3.9");
  const req = NC.additions(drup, NC.mixWater({ HCO3: 1.0, Ca: 1.0, Mg: 0.25, SO4: 0.75, B: 5 }, dra, fr), { hco3Keep: 0 });
  near(req.add.K, 6.5, 0.02, "차감 후 K"); near(req.add.Ca, 1.61, 0.02, "차감 후 Ca"); near(req.add.Mg, 0.56, 0.02, "차감 후 Mg");
  near(req.add.NO3, 10.28, 0.02, "차감 후 NO3"); near(req.add.SO4, 0.76, 0.02, "차감 후 SO4"); near(req.add.P, 1.20, 0.01, "차감 후 P");
  near(req.acid, 0.69, 0.005, "H+ 0.69"); near(req.add.Fe, 7.2, 0.05, "차감 후 Fe"); near(req.add.B, 29.2, 0.1, "차감 후 B"); near(req.add.Mo, 0.19, 0.005, "차감 후 Mo");
  // 등급 경계
  ok(NC.classOf(T.limits.K, 4.99) === 1 && NC.classOf(T.limits.K, 5.0) === 2 && NC.classOf(T.limits.K, 6.45) === 3 && NC.classOf(T.limits.K, 10.0) === 3 && NC.classOf(T.limits.K, 10.05) === 4 && NC.classOf(T.limits.K, 13.1) === 5, "K 등급 경계");
  ok(NC.classOf(T.limits.Mg, 2.6) === 2 && NC.classOf(T.limits.Mg, 2.7) === 3 && NC.classOf(T.limits.Mg, 6.6) === 4, "Mg 등급(3단계뿐)");
  // P: 근권 pH 6.5 미만이면 +0.5
  const ev2 = NC.evaluateBAS(Object.assign({}, mat, { pH: 6.0 }), T);
  near(ev2.corrections.macro.P, 0.5, 1e-9, "pH<6.5 일 때 P +0.5");
  // K·Ca 가 정상이고 K/Ca > 1.1 이면 K −0.5, Ca +0.25
  const ev3 = NC.evaluateBAS({ EC: 3.7, pH: 5.5, K: 10, Ca: 8.5, Mg: 4.5, NO3: 23, SO4: 6.8, P: 1 }, T);
  ok(ev3.kCaApplied && ev3.corrections.macro.K === -0.5 && ev3.corrections.macro.Ca === 0.25, "K/Ca 추가 보정");
  // 목표값 그대로면 보정 없음
  const ev4 = NC.evaluateBAS({ EC: 3.7, pH: 5.5, NH4: 0.1, K: 8, Ca: 10, Mg: 4.5, NO3: 23, SO4: 6.8, P: 1, Fe: 25, Mn: 7, Zn: 7, B: 50, Cu: 0.7, Mo: 0.5 }, T);
  ok(Object.keys(ev4.corrections.macro).length === 0 && Object.keys(ev4.corrections.microPct).length === 0 && ev4.corrections.nh4Extra === 0, "목표값이면 보정 없음");
  for (const [k, t] of Object.entries(DATA.bas)) for (const ion of ["K", "Ca", "Mg", "NO3", "SO4", "P"]) {
    const tv = t.target[ion];
    ok(NC.classOf(t.limits[ion], tv) === 3, `${k} ${ion} 목표값 ${tv} 은 3등급`);
  }
}

/* 5 ─ 단위·예외 */
section("5. 단위 환산과 예외 처리");
{
  near(NC.fromMolar("K", 9.5, "ppm"), 371, 0.6, "K 9.5 mmol/L = 371 ppm"); near(NC.fromMolar("NO3", 15, "ppm"), 210, 0.2, "NO3 15 mmol/L = 210 ppm N");
  near(NC.fromMolar("SO4", 4.4, "ppm"), 141, 0.2, "S 4.4 mmol/L = 141 ppm S"); near(NC.fromMolar("Fe", 15, "ppm") * 1000, 840, 3, "Fe 15 µmol/L = 840 ppb");
  near(NC.toMolar("NO3", 62.0, "ppm", { NO3: "NO3" }), 1, 1e-3, "NO3 이온 62 mg/L = 1 mmol/L"); near(NC.toMolar("SO4", 96.06, "ppm", { SO4: "SO4" }), 1, 1e-3, "SO4 96 mg/L = 1 mmol/L");
  near(NC.toMolar("HCO3", 100.09 / 2, "ppm", { HCO3: "CaCO3" }), 1, 1e-3, "알칼리도 50 mg/L CaCO3 = 1 mmol/L HCO3");
  near(NC.toMolar("P", 4, "me"), 4 / 3, 1e-9, "P 4 me/L = 1.33 mmol/L (PO4 3가 관례)"); near(NC.toMolar("Ca", 7, "me"), 3.5, 1e-9, "Ca 7 me/L = 3.5 mmol/L");
  near(NC.ecFromIons(crop("tomato").media.inert.solution), 2.63, 0.005, "토마토 표준 EC ≈ 이온합/10");

  // EC 를 바꾸면 NH4·P 는 그대로, 나머지는 비율 유지
  const tm = crop("tomato").media.inert.solution;
  const t = NC.makeTarget({ solution: tm, ecStd: 2.6, ecTarget: 3.12 });
  near(t.target.NH4, 1.2, 1e-9, "EC 환산: NH4 고정"); near(t.target.P, 1.5, 1e-9, "EC 환산: P 고정");
  near(t.target.K / t.target.Ca, 9.5 / 5.4, 1e-9, "EC 환산: K:Ca 비율 유지"); near(t.target.NO3 / t.target.SO4, 15 / 4.4, 1e-9, "EC 환산: NO3:SO4 비율 유지");
  near(NC.sumCat(t.target), 26.3 * 1.2, 1e-6, "EC 환산: 양이온합 = 표준 × 1.2"); near(NC.sumAn(t.target), 26.3 * 1.2, 1e-6, "EC 환산: 음이온합 = 표준 × 1.2");
  near(t.ecNutrient, 3.12, 1e-6, "EC 환산: 양분 EC");
  const t0 = NC.makeTarget({ solution: tm, ecStd: 2.6 });
  ok(["NH4", "K", "Ca", "Mg", "NO3", "SO4", "P", "Cl"].every((k) => t0.target[k] === tm[k]), "기본값이면 표준 조성 그대로");

  // 정식 초기(NH4 −1): 비료용 질산칼슘의 NH4 가 넘치므로 4수염으로 나눠 넣음
  const st = crop("tomato").media.inert.stages.start;
  const p1 = NC.plan({ solution: tm, stage: st, ecStd: 2.6, raw: {}, fert: { caAlt: "cn_tetra" } });
  near(p1.final.NH4, 0.2, 1e-9, "정식 초기 NH4 0.2 정확"); near(p1.final.Ca, 5.9, 1e-9, "정식 초기 Ca 5.9 정확"); ok(p1.recipe.amounts.cn_tetra > 0, "4수염 사용");
  const p2 = NC.plan({ solution: tm, stage: st, ecStd: 2.6, raw: {}, fert: { caAlt: "none" } });
  ok(p2.warnings.some((w) => w.code === "nh4_over") && p2.final.NH4 > 0.2, "보조 칼슘 비료가 없으면 NH4 초과 경고");

  // 원수: 중탄산 중화와 Ca·Mg 차감, 모든 비료량 ≥ 0
  const raw = { EC: 0.45, pH: 7.4, HCO3: 3.0, Ca: 1.2, Mg: 0.4, Na: 1.0, Cl: 0.6, SO4: 0.3 };   // 양이온 4.2 = 음이온 4.2 meq/L
  const p3 = NC.plan({ solution: tm, ecStd: 2.6, raw, hco3Keep: 0.5 });
  near(p3.request.acid, 2.5, 1e-9, "산 = HCO3 3.0 − 0.5"); near(p3.final.HCO3, 0.5, 1e-9, "남는 HCO3 0.5");
  near(p3.final.Ca, 5.4, 1e-9, "원수 Ca 를 뺀 뒤 급액 Ca 5.4"); near(p3.final.Mg, 2.4, 1e-9, "급액 Mg 2.4"); near(p3.final.SO4, 4.4, 1e-9, "급액 SO4 4.4"); near(p3.final.K, 9.5, 1e-9, "급액 K 9.5");
  ok(Object.values(p3.recipe.amounts).every((v) => v >= 0), "비료량 음수 없음");
  near(NC.sumCat(p3.final), NC.sumAn(p3.final), 1e-6, "최종 급액 전하 균형");
  near(p3.recipe.no3Gap, 1.0 - 0 - 0.5, 1e-6, "NO3 편차 = Na − (Cl 초과분) − 남긴 HCO3");   // 목표 Cl 1.0 > 원수 0.6 이므로 Cl 초과 없음
  ok(p3.ec.meter > p3.ec.nutrient, "원수 염류만큼 측정 EC 가 높음");

  // 원수 Ca 가 목표보다 많으면 0 으로 막고 경고
  const p4 = NC.plan({ solution: crop("strawberry").media.organic.solution, ecStd: 1.6, raw: { Ca: 4.5, HCO3: 6, Mg: 1, SO4: 0.5, Na: 0.5, Cl: 0.5 } });
  ok(p4.warnings.some((w) => w.code === "base_over" && w.ion === "Ca") && !p4.recipe.amounts.cn_solid, "원수 Ca 초과 경고, 질산칼슘 0");
  ok(Object.values(p4.recipe.amounts).every((v) => v >= 0), "비료량 음수 없음(원수 초과)");

  // 인산으로 중화: P 목표까지만
  const p5 = NC.plan({ solution: tm, ecStd: 2.6, raw: { HCO3: 3.0, Ca: 1.5 }, fert: { acid: "h3po4_85" } });
  near(p5.recipe.acid.byP, 1.5, 1e-9, "인산은 P 1.5 까지"); near(p5.recipe.acid.byN, 1.0, 1e-9, "나머지 1.0 은 질산"); ok(!p5.recipe.amounts.mkp && !p5.recipe.amounts.map, "인산염 비료 불필요"); near(p5.final.P, 1.5, 1e-9, "급액 P 1.5");

  // 탱크: 100 L·100배는 1,000 L 의 1/10. 산을 따로 두면 B 탱크에서 빠짐
  const a = NC.plan({ solution: tm, ecStd: 2.6, raw, volume: 1000, factor: 100 }), b = NC.plan({ solution: tm, ecStd: 2.6, raw, volume: 100, factor: 100, acidPlace: "separate" });
  near(b.tanks.A[0].kg, a.tanks.A[0].kg / 10, 1e-9, "탱크 용량 비례"); ok(b.tanks.acid.length === 1 && !b.tanks.B.some((i) => i.acid) && a.tanks.B.some((i) => i.acid), "산 별도 투입");
  near(b.tanks.acid[0].mlPer1000L, 2.5 * 105.02 / 1.37, 0.05, "질산 60% mL / 급액 1,000 L");

  // 일반 평가(2016 매뉴얼 5장): 기준 EC = 목표 EC − 0.3, 25%·50% 편차
  const mel = crop("melon").media.inert;
  const g = NC.evaluateGeneric({ EC: 3.0, Na: 0, K: 7 * 0.7, Ca: 7, Mg: 2.5 * 1.6, NO3: 20, SO4: 3.5, P: 0.8 }, mel.target, mel.solution, { kind: "rootzone" });
  near(g.ecRef, 2.7, 1e-9, "기준 EC = 3.0 − 0.3"); ok(g.classes.K === 2 && g.classes.Mg === 4 && g.classes.Ca === 3 && g.classes.NO3 === 3, "편차 등급 (K −37% → 낮음, Mg +44% → 높음) " + JSON.stringify(g.classes));
  near(g.corrections.macro.K, mel.solution.K * 0.125, 1e-9, "K 1단계 보정 = 표준의 12.5%"); near(g.corrections.macro.Mg, -mel.solution.Mg * 0.125, 1e-9, "Mg 1단계 보정");
}

/* 6 ─ 빈 칸 처리 */
section("6. 분석하지 않은 성분");
{
  // 넣지 않은 성분(빈 칸·0)은 '매우 낮음'으로 판정하지 않는다
  const T = DATA.bas.tomato;
  const e1 = NC.evaluateBAS({ EC: 3.7, pH: 5.5, K: 8 }, T);
  ok(e1.rows.length === 1 && e1.rows[0].ion === "K" && Object.keys(e1.corrections.macro).length === 0, "BAS: K 만 넣으면 K 만 판정");
  const e0 = NC.evaluateBAS({ EC: 3.7, pH: 5.5 }, T);
  ok(e0.rows.length === 0 && Object.keys(e0.corrections.macro).length === 0 && Object.keys(e0.corrections.microPct).length === 0, "BAS: EC·pH 만 넣으면 보정 없음");
  const st = crop("strawberry").media.organic;
  const g0 = NC.evaluateGeneric({ EC: 1.0, pH: 5.8, K: 1.7 }, st.target, st.solution, { kind: "extract" });
  ok(g0.rows.length === 1 && g0.classes.K === 3 && Object.keys(g0.corrections.macro).length === 0, "일반: K 만 넣으면 K 만 판정");
  // 목표 조성에 Cl 이 없는 작물: 원수의 Cl 은 염류로 보고 '목표 초과' 경고를 내지 않는다
  const p = NC.plan({ solution: st.solution, ecStd: 1.6, raw: { Na: 0.5, Cl: 0.5 } });
  ok(!p.warnings.some((w) => w.code === "base_over"), "목표에 없는 Cl 은 초과 경고 없음");
  near(p.final.Cl, 0.5, 1e-9, "원수의 Cl 은 급액에 그대로"); ok(!p.recipe.amounts.cacl2, "염화칼슘 없음");
  // 목표에 Cl 이 있는 토마토: 원수 Cl 이 목표(1.0)보다 많으면 경고
  const tm = crop("tomato").media.inert.solution;
  const p2 = NC.plan({ solution: tm, ecStd: 2.6, raw: { Na: 2, Cl: 2 } });
  ok(p2.warnings.some((w) => w.code === "base_over" && w.ion === "Cl") && !p2.recipe.amounts.cacl2, "토마토: 원수 Cl 초과 경고, 염화칼슘 0");
}

/* 7 ─ 급액 EC 를 비워 둘 때와 직접 넣을 때 */
section("7. 급액 EC 와 생육 단계 조정");
{
  const m = crop("tomato").media.inert, end = m.stages.endseason;                    // 재배 후기: NH4 −1, P −1
  const blank = NC.makeTarget({ solution: m.solution, stage: end, ecStd: 2.6 });
  ok(blank.target.K === 9.5 && blank.target.Ca === 5.4 && blank.target.NO3 === 15 && blank.catFactor === 1 && blank.anFactor === 1, "비워 두면 K·Ca·NO3 는 표준 그대로");
  near(blank.target.NH4, 0.2, 1e-12, "비워 두면 NH4 = 1.2 − 1"); near(blank.target.P, 0.5, 1e-12, "비워 두면 P = 1.5 − 1");
  near(blank.ecNutrient, 2.6 * (52.6 - 2) / 52.6, 1e-9, "비워 두면 EC 는 줄어든 이온만큼 낮아짐 (약 2.5)");
  const set = NC.makeTarget({ solution: m.solution, stage: end, ecStd: 2.6, ecTarget: 2.6 });
  near(set.ecNutrient, 2.6, 1e-9, "EC 2.6 을 넣으면 양분 EC 2.6");
  near(set.target.NH4, 0.2, 1e-12, "NH4 고정"); near(set.target.P, 0.5, 1e-12, "P 고정");
  near(set.catFactor, (26.3 - 0.2) / 25.1, 1e-9, "K·Ca·Mg 배율"); near(set.anFactor, (26.3 - 0.5) / 24.8, 1e-9, "NO3·SO4·Cl 배율");
  near(NC.sumCat(set.target), 26.3, 1e-9, "양이온합 = 표준"); near(NC.sumAn(set.target), 26.3, 1e-9, "음이온합 = 표준");
  // 보정만 하고 EC 를 비워 두면 '표준 + 단계 조정'의 이온합으로 되돌린다
  const cor = NC.makeTarget({ solution: m.solution, stage: end, ecStd: 2.6, corrections: { macro: { K: 1.5, NO3: 1.5 }, nh4Extra: 0.4 } });
  near(NC.sumCat(cor.target), 25.3, 1e-9, "보정 뒤 양이온합 = 단계 조정 조성의 합"); near(cor.target.NH4, 0.6, 1e-12, "NH4 0.2 + 0.4");
}

/* 8 ─ 국내·일본 처방 */
section("8. 국내·일본 처방 (자료의 비료량 표 재현)");
{
  const R = DATA.recipes;
  // 단위 환산: me/L 의 P 는 3가, 미량원소는 ppm
  const en = NC.fromRecipe(R.enshi);
  near(en.NO3, 16, 1e-12, "원시 NO3"); near(en.NH4, 4 / 3, 1e-12, "원시 NH4 = P ÷ 3"); near(en.P, 4 / 3, 1e-12, "원시 P 4 me/L = 1.33 mmol/L");
  near(en.Ca, 4, 1e-12, "원시 Ca 8 me/L = 4 mmol/L"); near(en.Mg, 2, 1e-12, "원시 Mg"); near(en.SO4, 2, 1e-12, "원시 SO4");
  near(en.Fe, 3000 / 55.845, 1e-9, "Fe 3 ppm → µmol/L"); near(en.B, 500 / 10.81, 1e-9, "B 0.5 ppm → µmol/L"); near(en.Mo, 10 / 95.95, 1e-9, "Mo 0.01 ppm → µmol/L");
  ok(en.EC === 2.4 && NC.fromRecipe(R.yamazaki_tomato).EC === undefined, "EC 는 자료에 인쇄된 것만");
  // 야마자키·원시: 네 가지 비료로 짜인 처방이라 NO3 = K + Ca, NH4 = P ÷ 3, SO4 = Mg
  for (const [id, r] of Object.entries(R)) if (/^yamazaki_|^enshi$|^chiba_/.test(id)) {
    const m = r.me;
    near(m.NO3, m.K + m.Ca, 1e-9, `${id} NO3 = K + Ca`); near(m.NH4, m.P / 3, 1e-9, `${id} NH4 = P ÷ 3`); near(m.SO4, m.Mg, 1e-9, `${id} SO4 = Mg`);
  }
  // [T] 표 3-22 야마자키(1982) 표와 같은 값인지 (NO3-P-K-Ca-Mg me/L). 데이터와 따로 다시 적은 값
  const YAMAZAKI_1982 = { melon: [13, 4, 6, 7, 3], cucumber: [13, 3, 6, 7, 4], tomato: [7, 2, 4, 3, 2], pepper: [9, 2.5, 6, 3, 1.5], strawberry: [5, 1.5, 3, 2, 1],
    eggplant: [10, 3, 7, 3, 2], lettuce: [6, 1.5, 4, 2, 1], shungiku: [12, 4, 8, 4, 4], turnip: [14, 2, 10, 4, 2], mitsuba: [9, 5, 7, 2, 2], semiheading: [8, 3, 6, 2, 1.5] };
  for (const [k, v] of Object.entries(YAMAZAKI_1982)) { const m = R["yamazaki_" + k].me; ok([m.NO3, m.P, m.K, m.Ca, m.Mg].every((x, i) => x === v[i]), `야마자키 ${k} = [T] 표 3-22`); }
  // [L] 19~20쪽 서울시립대 처방 (NO3-NH4-P-K-Ca-Mg-SO4 me/L · 미량 Fe-Cu-Mn-Zn-B-Mo ppm). 데이터와 따로 다시 적은 값
  const UOS_L = { tomato_early: [16.3, 1.85, 3.3, 8, 7.5, 4, 4], tomato_late: [12.6, 0.6, 3, 7, 6, 3, 3], cucumber_early: [11, 1.6, 3.3, 6, 4.5, 3.5, 3.5],
    cucumber_late: [8.9, 0.5, 3.3, 5, 4.5, 3.5, 3.5], hotpepper_early: [11.5, 1.8, 3.9, 5.8, 5.2, 3.5, 3.5], hotpepper_late: [9.8, 0.5, 3.6, 6, 4.5, 3, 3] };
  for (const [k, v] of Object.entries(UOS_L)) {
    const r = R["uos_" + k], m = r.me;
    ok([m.NO3, m.NH4, m.P, m.K, m.Ca, m.Mg, m.SO4].every((x, i) => x === v[i]), `서울시립대 ${k} = [L] 표`);
    ok([r.ppm.Fe, r.ppm.Cu, r.ppm.Mn, r.ppm.Zn, r.ppm.B, r.ppm.Mo].join() === "1.5,0.05,0.58,0.35,0.35,0.05", `서울시립대 ${k} 미량원소 = [L] 표`);
  }
  // 자료에 인쇄된 비료량 (g/물 1톤). 질산칼륨·질산칼슘 4수염·황산마그네슘·제일인산암모늄. 원시·지바농시는 자료가 반올림해 실음
  const SALTS = [
    ["yamazaki_tomato", "[R] 표61", { kno3: 404, cn_tetra: 354, mgso4: 246, map: 76 }],
    ["yamazaki_cucumber", "[R] 표73", { kno3: 606, cn_tetra: 826, mgso4: 492, map: 115 }],
    ["yamazaki_melon", "[R] 표90", { kno3: 606, cn_tetra: 826, mgso4: 369, map: 152 }],
    ["yamazaki_pepper", "[R] 표69", { kno3: 606, cn_tetra: 354, mgso4: 185, map: 96 }],
    ["yamazaki_strawberry", "[R] 표82", { kno3: 303, cn_tetra: 236, mgso4: 123, map: 57 }],
    ["yamazaki_lettuce", "[R] 표99", { kno3: 404, cn_tetra: 236, mgso4: 123, map: 57 }],
    ["yamazaki_shungiku", "[R] 표101", { kno3: 808, cn_tetra: 472, mgso4: 492, map: 152 }],
    ["enshi", "[R] 표82", { kno3: 810, cn_tetra: 950, mgso4: 500, map: 155 }],
    ["chiba_strawberry", "[R] 표82", { kno3: 606, cn_tetra: 590, mgso4: 492, map: 114 }],
    ["kwonsi", "[R] 표73·117", { kno3: 606, cn_tetra: 944, mgso4: 492, map: 115 }],
    ["nihhs_pepper", "[R] 표69", { kno3: 707, cn_tetra: 472, mgso4: 246, map: 115 }],
    ["nihhs_cucumber", "[R] 표73", { kno3: 707, cn_tetra: 590, mgso4: 246, map: 76 }],
    ["nihhs_watermelon", "[R] 표89", { kno3: 505, cn_tetra: 708, mgso4: 369, map: 115 }],
    ["uos_squash", "[R] 그림 65", { kno3: 606, cn_tetra: 590, mgso4: 246, map: 115 }]
  ];
  let nSalt = 0;
  function saltCheck(id, srcName, printed, fert) {
    const e = NC.resolveEntry(DATA, { group: "x", media: {}, recipes: [id] }, "r:" + id, "", "");
    const p = NC.plan({ solution: e.solution, ecStd: e.ecStd, uniform: true, raw: {}, fert: fert, volume: 1000, factor: 1 });   // 1,000 L 를 원액 없이: g/톤
    const macro = {};
    for (const [key, amount] of Object.entries(p.recipe.amounts)) if (!NC.FERT[key].micro) macro[key] = NC.gramsPerLiter(key, amount) * 1000;
    for (const key of new Set([...Object.keys(printed), ...Object.keys(macro)])) {
      const pv = printed[key] || 0;
      near(macro[key] || 0, pv, key in printed ? Math.max(1.5, 0.016 * pv) : 0.05, `${id} ${srcName} ${key} g/톤`);
      nSalt++;
    }
    near(p.recipe.no3Gap, 0, 1e-9, `${id} NO3 균형`); ok(p.warnings.length === 0, `${id} 경고 없음`);
    return p;
  }
  for (const [id, srcName, printed] of SALTS) saltCheck(id, srcName, printed, NC.KR_FERT);
  // 제일인산칼륨 + 질산암모늄으로 짠 표: [T] 표 3-23 한국 원시액, [R] 표76 가지 한국 원시액(100배 1톤 → g/톤)
  const AN = Object.assign({}, NC.KR_FERT, { nh4: "an_solid" });
  saltCheck("kwonsi", "[T] 표 3-23", { kno3: 505.5, cn_tetra: 944, mkp: 136.1, an_solid: 80.1, mgso4: 493 }, AN);
  saltCheck("nihhs_eggplant", "[R] 표76", { cn_tetra: 472, kno3: 606, an_solid: 80.1, mkp: 136, mgso4: 247 }, AN);
  console.log(`  비료량 표 ${SALTS.length + 2}건, 비교 항목 ${nSalt}개`);
  // 야마자키 토마토 미량원소 비료량 ([R] 표63, g/물 1톤)
  const yt = NC.plan({ solution: NC.fromRecipe(R.yamazaki_tomato), uniform: true, raw: {}, fert: NC.KR_FERT, volume: 1000, factor: 1 });
  const g = (key) => NC.gramsPerLiter(key, yt.recipe.amounts[key]) * 1000;
  near(g("fe_edta13"), 15.38, 0.01, "야마자키 Fe-EDTA 15.38 g"); near(g("boric"), 1.14, 0.01, "붕산 1.14 g"); near(g("mnso4_4h2o"), 0.81, 0.01, "황산망간 4수염 0.81 g");
  near(g("znso4"), 0.09, 0.005, "황산아연 0.09 g"); near(g("cuso4"), 0.04, 0.005, "황산구리 0.04 g"); near(g("namoo4"), 0.0126, 0.001, "몰리브덴산나트륨 0.0126 g (표에는 0.01)");
  // 농도 배율: 다량원소 전체가 같은 배율로, 미량원소는 그대로 (여름 표준, 겨울 1.5배)
  const yb = NC.fromRecipe(R.yamazaki_tomato), ecStd = NC.ecFromIons(yb);
  const x15 = NC.makeTarget({ solution: yb, ecStd: ecStd, ecTarget: 1.5 * ecStd, uniform: true });
  for (const k of ["NH4", "K", "Ca", "Mg", "NO3", "SO4", "P"]) near(x15.target[k], 1.5 * yb[k], 1e-9, `1.5배: ${k}`);
  for (const k of NC.MICRO) near(x15.target[k], yb[k], 1e-12, `1.5배: 미량 ${k} 그대로`);
  near(NC.sumCat(x15.target), NC.sumAn(x15.target), 1e-9, "1.5배: 전하 균형 유지"); near(x15.ecNutrient, 1.5 * ecStd, 1e-9, "1.5배: EC 도 1.5배");
  const x1 = NC.makeTarget({ solution: yb, ecStd: ecStd, uniform: true });
  ok(x1.target.NH4 === yb.NH4 && x1.target.K === yb.K && !x1.scaled, "배율을 비우면 자료의 조성 그대로");
}

/* 9 ─ 조성 고르기 */
section("9. 조성 목록과 목표값 찾기");
{
  const keys = (id) => NC.entryList(DATA, crop(id)).map((e) => e.key);
  ok(keys("tomato").join() === "inert,organic,r:yamazaki_tomato,r:nihhs_tomato,r:uos_tomato_early,r:uos_tomato_late,r:enshi,r:kwonsi", "토마토: 매뉴얼 배지 2 + 작물별 처방 4 + 범용 2 (" + keys("tomato").join() + ")");
  ok(keys("rose").join() === "inert,organic" && keys("poinsettia").join() === "organic", "절화·분화에는 범용 처방을 보이지 않음");
  ok(keys("watermelon").join() === "r:nihhs_watermelon,r:enshi,r:kwonsi", "수박: 매뉴얼 표가 없는 작물");
  const tom = crop("tomato");
  const yz = NC.resolveEntry(DATA, tom, "r:yamazaki_tomato", "fruitset", "");
  ok(yz.type === "recipe" && yz.uniform && !yz.target && yz.stageList.length === 0 && !yz.ecPrinted && yz.stageKey === "", "국내·일본 처방: 목표값·생육 단계 없음, EC 는 어림");
  ok(NC.resolveEntry(DATA, tom, "없는키", "", "").key === "inert", "모르는 키는 첫 조성으로");
  ok(NC.targetEntry(DATA, tom, yz, "rootzone", "", "") === null, "국내·일본 처방에는 판정할 목표값이 없음");
  // 시료 종류가 고른 조성의 기준과 다르면 같은 작물의 다른 표에서 목표값을 찾는다
  const tOrg = NC.resolveEntry(DATA, tom, "organic", "", "");
  ok(NC.targetEntry(DATA, tom, tOrg, "extract", "", "") === tOrg && NC.targetEntry(DATA, tom, tOrg, "rootzone", "", "").key === "inert", "토마토 유기배지: 추출은 자기 표, 배액은 무기배지 표");
  const an = crop("anthurium"), aOrg = NC.resolveEntry(DATA, an, "organic", "flowering", "");
  ok(aOrg.variant && aOrg.stageKey === "flowering" && aOrg.target.NO3 === 3 && aOrg.solution.EC === 1.5, "안스리움 유기배지 개화기: 조성과 목표값이 함께 바뀜");
  ok(NC.targetEntry(DATA, an, aOrg, "rootzone", "flowering", "").key === "organicDrain", "안스리움 유기배지 + 배액 시료 → '배액 분석' 표");
  ok(NC.resolveEntry(DATA, an, "organic", "", "").stageKey === "growth", "시기별 조성은 '표준'이 없고 첫 시기가 기본");
  const fo = crop("foliage"), f1 = NC.resolveEntry(DATA, fo, "organic", "heavy", "market");
  ok(f1.solution.EC === 2.5 && f1.targetKey === "market" && f1.target.K === 3 && f1.targetList.length === 2, "관엽: 조성(생장 세기)과 목표값(생장기·출하기)을 따로 고름");
  ok(NC.resolveEntry(DATA, fo, "organic", "heavy", "").targetKey === "growth", "관엽: 목표값 기본은 생장기");
  const ph = crop("phalaenopsis"), pb = NC.resolveEntry(DATA, ph, "bark", "flowering", "");
  ok(pb.basis === "rootzone" && pb.target.NH4 === 0.9 && pb.solution.Urea === 5, "호접란 바크: 배액 기준 목표값 한 벌, 요소태 N 5");
  const pp = NC.plan({ solution: pb.solution, ecStd: pb.ecStd, raw: {}, fert: NC.MANUAL_FERT });
  near(pp.recipe.amounts.urea, 2.5, 1e-12, "요소 2.5 mmol/L (N 5)"); ok(pp.tanks.A.some((i) => i.key === "urea") && !pp.tanks.B.some((i) => i.key === "urea"), "요소는 A 탱크");
  near(pp.ec.nutrient, pb.ecStd, 1e-9, "요소는 EC 에 들어가지 않음");
  // 90쪽 꽃대 형성기: 인쇄된 조정값의 전하가 맞지 않아 NO3 가 0.6 mmol/L 더 들어간다
  const po = NC.resolveEntry(DATA, ph, "organic", "flowerbase", "");
  const pf = NC.plan({ solution: po.solution, stage: po.stage, ecStd: po.ecStd, raw: {}, fert: NC.MANUAL_FERT });
  near(pf.recipe.no3Gap, 0.6, 1e-9, "호접란 꽃대 형성기: NO3 +0.6"); ok(pf.warnings.some((w) => w.code === "no3_gap"), "그 사실을 알림");
}

console.log(`\n통과 ${passed} · 실패 ${failed}`);
process.exit(failed ? 1 : 0);
