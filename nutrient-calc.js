/* 농정나침반 · 양액 계산 로직 (순수 함수, 화면 의존 없음)
 *
 * 브라우저에서는 <script src="nutrient-calc.js"> 로 읽어 window.NutrientCalc 로 쓰고,
 * Node 에서는 require("./nutrient-calc.js") 로 읽어 tests/nutrient.test.js 가 검증합니다.
 *
 * 계산 절차는 아래 두 자료를 따릅니다.
 *  - Van der Lugt, G. (ed.) (2016). Nutrient Solutions for Greenhouse Crops. AkzoNobel·Eurofins Agro·NMI·SQM·Yara.
 *    5장(분석값 환산), 6장(처방 7단계), 7장(비료 성분표), 8장(비료량 계산 순서), 9장(A·B 탱크 나누기)
 *  - Kipp, J.A. (red.) (1999). Bemestings Adviesbasis Substraten. PBG Naaldwijk.
 *    3.1절(근권 분석 A.V.W. 방식), 부록(배액 재사용 시 점적액 기준 계산)
 * 국내·일본 처방(원시·야마자키·원예연 등)은 농촌진흥청 (2013) 「수경재배」(농업기술길잡이 71)의 관례를 따릅니다:
 *    me/L 의 인은 3가, 농도는 다량원소 전체를 같은 배율로(미량원소는 그대로), 비료는 질산칼륨·질산칼슘·황산마그네슘·제일인산암모늄.
 *
 * 단위: 다량원소 mmol/L, 미량원소 µmol/L, EC dS/m(=mS/cm).
 * 이온 키: NH4 K Ca Mg NO3 SO4 P(=H2PO4) Cl Na HCO3 / Fe Mn Zn B Cu Mo
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.NutrientCalc = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var CATIONS = { NH4: 1, K: 1, Na: 1, Ca: 2, Mg: 2 };
  var ANIONS = { NO3: 1, Cl: 1, SO4: 2, HCO3: 1, P: 1 };
  var MACRO = ["NH4", "K", "Ca", "Mg", "NO3", "SO4", "P", "Cl", "Na", "HCO3"];
  var MICRO = ["Fe", "Mn", "Zn", "B", "Cu", "Mo"];
  var ALL = MACRO.concat(MICRO);
  var EPS = 1e-9;

  // 원자량 (g/mol). 매뉴얼 Table 8 과 같은 값(소수 둘째 자리까지 일치)이며 Mo 는 95.95 (매뉴얼의 59.94 는 오식).
  var AW = { H: 1.008, C: 12.011, N: 14.007, O: 15.999, Na: 22.99, Mg: 24.305, P: 30.974, S: 32.06, Cl: 35.45, K: 39.098, Ca: 40.078,
    Mn: 54.938, Fe: 55.845, Cu: 63.546, Zn: 65.38, B: 10.81, Mo: 95.95 };

  // mg/L(ppm) ↔ mmol/L 환산에 쓰는 1 mmol 의 질량(mg). 분석 성적서의 표기 기준을 고를 수 있다.
  var MASS_BASIS = {
    NH4: { N: AW.N, NH4: AW.N + 4 * AW.H },
    NO3: { N: AW.N, NO3: AW.N + 3 * AW.O },
    P: { P: AW.P, PO4: AW.P + 4 * AW.O, P2O5: (2 * AW.P + 5 * AW.O) / 2, H2PO4: AW.P + 4 * AW.O + 2 * AW.H },
    SO4: { S: AW.S, SO4: AW.S + 4 * AW.O },
    HCO3: { HCO3: AW.H + AW.C + 3 * AW.O, CaCO3: (AW.Ca + AW.C + 3 * AW.O) / 2 },   // CaCO3 알칼리도: 1 meq = 50.04 mg
    K: { K: AW.K }, Ca: { Ca: AW.Ca }, Mg: { Mg: AW.Mg }, Na: { Na: AW.Na }, Cl: { Cl: AW.Cl },
    Fe: { Fe: AW.Fe }, Mn: { Mn: AW.Mn }, Zn: { Zn: AW.Zn }, B: { B: AW.B }, Cu: { Cu: AW.Cu }, Mo: { Mo: AW.Mo }
  };
  var DEFAULT_BASIS = { NH4: "N", NO3: "N", P: "P", SO4: "S", HCO3: "HCO3" };
  // 국내·일본 처방의 me/L 관례: 인산은 3가(PO4³⁻)로 센다.
  var ME_VALENCE = { NH4: 1, K: 1, Na: 1, Ca: 2, Mg: 2, NO3: 1, Cl: 1, SO4: 2, HCO3: 1, P: 3 };

  function num(v) { v = Number(v); return isFinite(v) ? v : 0; }
  function clamp0(v) { return v > EPS ? v : 0; }
  function isMicro(ion) { return MICRO.indexOf(ion) >= 0; }

  function massPerMmol(ion, basis) {
    var m = MASS_BASIS[ion];
    if (!m) throw new Error("알 수 없는 이온: " + ion);
    var key = (basis && basis[ion]) || DEFAULT_BASIS[ion] || ion;
    if (!(key in m)) key = Object.keys(m)[0];
    return m[key];
  }
  // 입력값(단위: "mmol" | "ppm" | "me") → 저장 단위(다량 mmol/L, 미량 µmol/L)
  function toMolar(ion, value, unit, basis) {
    var v = num(value);
    if (unit === "ppm") return isMicro(ion) ? (v * 1000) / massPerMmol(ion, basis) : v / massPerMmol(ion, basis);   // 미량: mg/L → µmol/L
    if (unit === "me") return isMicro(ion) ? v : v / (ME_VALENCE[ion] || 1);
    return v;
  }
  function fromMolar(ion, value, unit, basis) {
    var v = num(value);
    if (unit === "ppm") return isMicro(ion) ? (v * massPerMmol(ion, basis)) / 1000 : v * massPerMmol(ion, basis);
    if (unit === "me") return isMicro(ion) ? v : v * (ME_VALENCE[ion] || 1);
    return v;
  }

  function comp(src) {
    var out = {};
    for (var i = 0; i < ALL.length; i++) out[ALL[i]] = src ? num(src[ALL[i]]) : 0;
    if (src && src.SO4 == null && src.S != null) out.SO4 = num(src.S);
    return out;
  }
  function sumCat(c, exclude) {
    var s = 0;
    for (var k in CATIONS) if (!exclude || exclude.indexOf(k) < 0) s += CATIONS[k] * num(c[k]);
    return s;
  }
  function sumAn(c, exclude) {
    var s = 0;
    for (var k in ANIONS) if (!exclude || exclude.indexOf(k) < 0) s += ANIONS[k] * num(c[k]);
    return s;
  }
  // 매뉴얼 5장 식 4: EC(mS/cm) ≈ (양이온 당량 + 음이온 당량) / 20. 실용 근사식.
  function ecFromIons(c) { return (sumCat(c) + sumAn(c)) / 20; }

  /* ───────── 1. 목표 조성 만들기 (매뉴얼 6장 1~4단계) ─────────
   * solution: 표준 조성, stage: 생육 단계 조정(가감값), corrections: 근권 분석 보정
   *   corrections = { macro: {K:+1.5, ...}(mmol/L), microPct: {Fe:-25, ...}(%), nh4Extra: 0.6 }
   * ecStd: 표준 조성에 적힌 EC, ecTarget: 원하는 급액 EC(양분 기준, 선택).
   *  - ecTarget 을 주지 않으면 '표준 + 생육 단계 조정' 조성을 그대로 쓴다(근권 분석 보정을 했을 때만 이온합을 그 조성과 같게 되돌림).
   *  - ecTarget 을 주면 양·음이온합이 표준 조성의 이온합 × (ecTarget ÷ ecStd) 가 되도록 K·Ca·Mg, NO3·SO4(·Cl)를 같은 비율로 맞춘다.
   * NH4·P·미량원소는 EC 환산에서 뺀다(매뉴얼 6장 4단계, BAS 3.1: K:Ca:Mg, NO3:SO4 비율 유지).
   * ionSum 을 직접 주면 그 값(meq/L)을 양·음이온합으로 쓴다(매뉴얼 Table 3 예제: 10 × EC).
   * uniform: 국내·일본 처방(원시·야마자키 등)의 관례. 농도를 바꿀 때 다량원소 전체(NH4·P 포함)를 같은 배율로 늘리거나 줄이고
   *   미량원소는 그대로 둔다("표준 농도의 1.5배", "1/2 단위").
   * solution.Urea: 요소태 질소(mmol N/L). 이온이 아니라 EC·전하 계산에 들어가지 않고 그대로 요소 비료로 넣는다(매뉴얼 89쪽 호접란).
   */
  function makeTarget(opts) {
    var std = comp(opts.solution);
    std.Na = 0; std.HCO3 = 0;
    var stage = opts.stage || {};
    var urea = Math.max(0, num(opts.solution && opts.solution.Urea) + num(stage.Urea));
    var adj = comp(std);
    var k;
    for (k in stage) {
      var key = k === "S" ? "SO4" : k;
      if (key in adj) adj[key] = Math.max(0, adj[key] + num(stage[k]));
    }
    var refCat = sumCat(adj), refAn = sumAn(adj);
    var cor = comp(adj);
    var c = opts.corrections || null;
    var corrected = false;
    if (c) {
      for (k in (c.macro || {})) if (k in cor && num(c.macro[k]) !== 0) { cor[k] = Math.max(0, cor[k] + num(c.macro[k])); corrected = true; }
      for (k in (c.microPct || {})) if (k in cor && num(c.microPct[k]) !== 0) { cor[k] = Math.max(0, cor[k] * (1 + num(c.microPct[k]) / 100)); corrected = true; }
      if (num(c.nh4Extra) !== 0) { cor.NH4 = Math.max(0, cor.NH4 + num(c.nh4Extra)); corrected = true; }
    }
    var ecStd = num(opts.ecStd) > 0 ? num(opts.ecStd) : ecFromIons(std);
    var explicit = num(opts.ecTarget) > 0;                       // 급액 EC 를 직접 정했는가
    var ecTarget = explicit ? num(opts.ecTarget) : ecStd;
    var f = ecStd > 0 ? ecTarget / ecStd : 1;
    var baseCat = explicit ? sumCat(std) : refCat, baseAn = explicit ? sumAn(std) : refAn;
    var a = 1, b = 1;
    var uniform = !!opts.uniform && !(num(opts.ionSum) > 0);
    var needScale = corrected || explicit || num(opts.ionSum) > 0;
    if (uniform) {
      needScale = explicit;
      a = b = explicit ? f : 1;
    } else if (needScale) {
      var tCat = num(opts.ionSum) > 0 ? num(opts.ionSum) : f * baseCat;
      var tAn = num(opts.ionSum) > 0 ? num(opts.ionSum) : f * baseAn;
      var varCat = cor.K + 2 * cor.Ca + 2 * cor.Mg;
      var varAn = cor.NO3 + 2 * cor.SO4 + cor.Cl;
      if (varCat > EPS && tCat - cor.NH4 > EPS) a = (tCat - cor.NH4) / varCat;
      if (varAn > EPS && tAn - cor.P > EPS) b = (tAn - cor.P) / varAn;
    }
    var target = comp(cor);
    target.K *= a; target.Ca *= a; target.Mg *= a;
    target.NO3 *= b; target.SO4 *= b; target.Cl *= b;
    if (uniform && explicit) { target.NH4 *= f; target.P *= f; }
    var stdSum = sumCat(std) + sumAn(std);
    var ecNutrient = stdSum > EPS ? (ecStd * (sumCat(target) + sumAn(target))) / stdSum : ecFromIons(target);
    return { standard: std, staged: adj, corrected: cor, target: target, ecStd: ecStd, ecTarget: ecTarget, ecNutrient: ecNutrient,
      factor: f, catFactor: a, anFactor: b, refCat: refCat, refAn: refAn, scaled: needScale, explicitEC: explicit, uniform: uniform, urea: urea };
  }

  /* ───────── 2. 기준수 (원수, 또는 원수 + 재사용 배액) ─────────
   * fraction: 급액에서 배액이 차지하는 부피 비율(0~1). BAS 부록: f = 사전 EC ÷ 배액 EC (원수 EC 가 0 일 때)
   */
  function mixWater(raw, drain, fraction) {
    var f = Math.min(1, Math.max(0, num(fraction)));
    var w = comp(raw), d = comp(drain), out = {};
    for (var i = 0; i < ALL.length; i++) out[ALL[i]] = (1 - f) * w[ALL[i]] + f * d[ALL[i]];
    return { base: out, rawPart: scale(w, 1 - f), drainPart: scale(d, f), fraction: f };
  }
  function scale(c, f) { var o = {}; for (var i = 0; i < ALL.length; i++) o[ALL[i]] = num(c[ALL[i]]) * f; return o; }
  function drainFractionFromEC(preEC, drainEC, rawEC) {
    var g = num(rawEC), d = num(drainEC), p = num(preEC);
    if (!(d - g > EPS)) return 0;
    return Math.min(1, Math.max(0, (p - g) / (d - g)));
  }

  /* ───────── 3. 비료로 채울 양 (매뉴얼 6장 5~6단계) ─────────
   * 목표 − 원수 몫 − 배액 몫. 원수의 Fe 는 빼지 않는다(매뉴얼 1장: 원수의 철은 점적구에서 침전하므로 계산에 넣지 않음).
   * 배액의 Fe 는 킬레이트 상태로 남아 있으므로 빼되, UV·오존 소독을 하면 깨지므로 countDrainFe=false 로 뺀다(BAS 3.1).
   * 중탄산은 keep(mmol/L)만 남기고 산으로 중화한다(매뉴얼 6장: 0.5~0.75 남김).
   */
  function additions(target, mix, opts) {
    opts = opts || {};
    var keep = opts.hco3Keep == null ? 0.5 : Math.max(0, num(opts.hco3Keep));
    var base = mix.base, add = {}, excess = {}, i, ion;
    var list = ["NH4", "K", "Ca", "Mg", "NO3", "SO4", "P", "Cl"];
    for (i = 0; i < list.length; i++) {
      ion = list[i];
      var d = num(target[ion]) - num(base[ion]);
      if (d < -EPS) { excess[ion] = -d; add[ion] = 0; } else add[ion] = clamp0(d);
    }
    for (i = 0; i < MICRO.length; i++) {
      ion = MICRO[i];
      var have = num(base[ion]);
      if (ion === "Fe") have = opts.countDrainFe === false ? 0 : num(mix.drainPart.Fe);
      var dm = num(target[ion]) - have;
      if (dm < -EPS) { excess[ion] = -dm; add[ion] = 0; } else add[ion] = clamp0(dm);
    }
    var acid = clamp0(num(base.HCO3) - keep);
    return { add: add, excess: excess, acid: acid, hco3Left: num(base.HCO3) - acid, hco3Keep: keep };
  }

  /* ───────── 4. 비료 DB (매뉴얼 Table 5 + 화학식량) ─────────
   * g: 공급 단위 1 mmol(미량원소는 1 µmol 이 아니라 '원소 1 mol')을 내는 제품 질량 g/mol
   * ions: 제품 1 mol 이 내는 이온 mol 수. 액상은 density(kg/L)로 부피도 계산.
   */
  var FERT = {
    // 산 (g: H+ 1 mol 당 제품 g)
    hno3_60: { name: "질산 60%", f: "HNO₃", g: 63.012 / 0.60, ions: { NO3: 1 }, acid: true, liquid: 1.37, tank: "B" },
    hno3_68: { name: "질산 68%", f: "HNO₃", g: 63.012 / 0.68, ions: { NO3: 1 }, acid: true, liquid: 1.41, tank: "B" },
    hno3_38: { name: "질산 38%", f: "HNO₃", g: 63.012 / 0.38, ions: { NO3: 1 }, acid: true, liquid: 1.24, tank: "B" },
    h3po4_85: { name: "인산 85%", f: "H₃PO₄", g: 97.994 / 0.85, ions: { P: 1 }, acid: true, liquid: 1.69, tank: "B" },
    h3po4_75: { name: "인산 75%", f: "H₃PO₄", g: 97.994 / 0.75, ions: { P: 1 }, acid: true, liquid: 1.58, tank: "B" },
    h3po4_59: { name: "인산 59%", f: "H₃PO₄", g: 97.994 / 0.59, ions: { P: 1 }, acid: true, liquid: 1.42, tank: "B" },
    // 칼슘
    cn_solid: { name: "질산칼슘 (비료용 고형, N 15.5%·Ca 19%)", f: "5Ca(NO₃)₂·NH₄NO₃·10H₂O", g: 1080.5, ions: { Ca: 5, NH4: 1, NO3: 11 }, tank: "A" },
    cn_tetra: { name: "질산칼슘 4수염", f: "Ca(NO₃)₂·4H₂O", g: 236.15, ions: { Ca: 1, NO3: 2 }, tank: "A" },
    cn_liquid: { name: "질산칼슘 액상 (Ca 12.5%·N 8.7%)", f: "Ca(NO₃)₂", g: AW.Ca / 0.125, ions: { Ca: 1, NO3: 2 }, liquid: 1.5, tank: "A" },
    cacl2: { name: "염화칼슘 (무수)", f: "CaCl₂", g: 110.98, ions: { Ca: 1, Cl: 2 }, tank: "A" },
    cacl2_2h2o: { name: "염화칼슘 2수염", f: "CaCl₂·2H₂O", g: 147.01, ions: { Ca: 1, Cl: 2 }, tank: "A" },
    // 질소·인·칼륨·마그네슘
    an_liquid: { name: "질산암모늄 액상 (N 18%)", f: "NH₄NO₃", g: (2 * AW.N) / 0.18, ions: { NH4: 1, NO3: 1 }, liquid: 1.25, tank: "A" },
    an_solid: { name: "질산암모늄", f: "NH₄NO₃", g: 80.043, ions: { NH4: 1, NO3: 1 }, tank: "A" },
    map: { name: "제일인산암모늄 (MAP)", f: "NH₄H₂PO₄", g: 115.03, ions: { NH4: 1, P: 1 }, tank: "B" },
    mkp: { name: "제일인산칼륨 (MKP)", f: "KH₂PO₄", g: 136.09, ions: { K: 1, P: 1 }, tank: "B" },
    kno3: { name: "질산칼륨", f: "KNO₃", g: 101.10, ions: { K: 1, NO3: 1 }, tank: "B", split: true },
    k2so4: { name: "황산칼륨", f: "K₂SO₄", g: 174.26, ions: { K: 2, SO4: 1 }, tank: "B" },
    kcl: { name: "염화칼륨", f: "KCl", g: 74.55, ions: { K: 1, Cl: 1 }, tank: "B" },
    mgso4: { name: "황산마그네슘 7수염", f: "MgSO₄·7H₂O", g: 246.47, ions: { Mg: 1, SO4: 1 }, tank: "B" },
    mgno3: { name: "질산마그네슘 6수염", f: "Mg(NO₃)₂·6H₂O", g: 256.41, ions: { Mg: 1, NO3: 2 }, tank: "B" },
    // 요소: 이온이 아니므로 ions 는 비워 둔다. 1 mol 이 요소태 N 2 mol. 매뉴얼 89쪽 인쇄 처방에서 A 탱크에 들어간다.
    urea: { name: "요소 (N 46%)", f: "CO(NH₂)₂", g: 60.056, ions: {}, ureaN: 2, tank: "A" },
    // 미량원소 (el: 공급 원소, pct: 원소 함량 %). 킬레이트는 A, 황산염·붕소·몰리브덴은 B (매뉴얼 9장)
    fe_dtpa6: { name: "킬레이트철 Fe-DTPA 6% (액상)", el: "Fe", pct: 6, liquid: 1.3, tank: "A", micro: true },
    fe_dtpa3: { name: "킬레이트철 Fe-DTPA 3% (액상)", el: "Fe", pct: 3, liquid: 1.3, tank: "A", micro: true },
    fe_dtpa11: { name: "킬레이트철 Fe-DTPA 11% (고형)", el: "Fe", pct: 11, tank: "A", micro: true },
    fe_edta13: { name: "킬레이트철 Fe-EDTA 13%", el: "Fe", pct: 13, tank: "A", micro: true },
    fe_eddha6: { name: "킬레이트철 Fe-EDDHA 6%", el: "Fe", pct: 6, tank: "A", micro: true },
    fe_hbed6: { name: "킬레이트철 Fe-HBED 6%", el: "Fe", pct: 6, tank: "A", micro: true },
    mnso4: { name: "황산망간 1수염 (Mn 32.5%)", f: "MnSO₄·H₂O", el: "Mn", pct: 32.5, tank: "B", micro: true },
    mnso4_4h2o: { name: "황산망간 4수염 (Mn 24.6%)", f: "MnSO₄·4H₂O", el: "Mn", pct: 24.63, tank: "B", micro: true },   // 국내 자료(농촌진흥청 수경재배)의 처방이 쓰는 형태
    mn_edta: { name: "킬레이트망간 Mn-EDTA 12.8%", el: "Mn", pct: 12.8, tank: "A", micro: true },
    znso4: { name: "황산아연 7수염 (Zn 22.7%)", f: "ZnSO₄·7H₂O", el: "Zn", pct: 22.7, tank: "B", micro: true },
    zn_edta: { name: "킬레이트아연 Zn-EDTA 14.8%", el: "Zn", pct: 14.8, tank: "A", micro: true },
    borax: { name: "붕사 (B 11.3%)", f: "Na₂B₄O₇·10H₂O", el: "B", pct: 11.3, tank: "B", micro: true },
    boric: { name: "붕산 (B 17.5%)", f: "H₃BO₃", el: "B", pct: 17.5, tank: "B", micro: true },
    cuso4: { name: "황산구리 5수염 (Cu 25.5%)", f: "CuSO₄·5H₂O", el: "Cu", pct: 25.5, tank: "B", micro: true },
    cu_edta: { name: "킬레이트구리 Cu-EDTA 14.8%", el: "Cu", pct: 14.8, tank: "A", micro: true },
    namoo4: { name: "몰리브덴산나트륨 2수염 (Mo 39.6%)", f: "Na₂MoO₄·2H₂O", el: "Mo", pct: 39.6, tank: "B", micro: true },
    ammo: { name: "몰리브덴산암모늄 4수염 (Mo 54.3%)", f: "(NH₄)₆Mo₇O₂₄·4H₂O", el: "Mo", pct: 54.3, tank: "B", micro: true }
  };
  var CHOICES = {
    ca: ["cn_solid", "cn_tetra", "cn_liquid"],
    caAlt: ["cn_tetra", "cn_liquid", "none"],
    nh4: ["map", "an_liquid", "an_solid"],
    acid: ["hno3_60", "hno3_68", "hno3_38", "h3po4_85", "h3po4_75", "h3po4_59"],
    cl: ["cacl2", "cacl2_2h2o", "kcl", "none"],
    Fe: ["fe_dtpa6", "fe_dtpa3", "fe_dtpa11", "fe_edta13", "fe_eddha6", "fe_hbed6"],
    Mn: ["mnso4", "mnso4_4h2o", "mn_edta"], Zn: ["znso4", "zn_edta"], B: ["boric", "borax"], Cu: ["cuso4", "cu_edta"], Mo: ["namoo4", "ammo"]
  };
  var DEFAULT_FERT = { ca: "cn_solid", caAlt: "cn_tetra", nh4: "map", acid: "hno3_60", cl: "cacl2",
    Fe: "fe_dtpa6", Mn: "mnso4", Zn: "znso4", B: "boric", Cu: "cuso4", Mo: "namoo4" };
  // 매뉴얼 13~16장의 인쇄 처방이 쓴 비료 조합 (검증용)
  var MANUAL_FERT = { ca: "cn_solid", caAlt: "none", nh4: "map", acid: "hno3_60", cl: "cacl2",
    Fe: "fe_dtpa6", Mn: "mn_edta", Zn: "zn_edta", B: "borax", Cu: "cu_edta", Mo: "namoo4" };
  // 국내 자료(농촌진흥청 「수경재배」 등)의 비료량 표가 쓴 조합: 질산칼륨·질산칼슘 4수염·황산마그네슘·제일인산암모늄 (검증용)
  var KR_FERT = { ca: "cn_tetra", caAlt: "none", nh4: "map", acid: "hno3_60", cl: "cacl2",
    Fe: "fe_edta13", Mn: "mnso4_4h2o", Zn: "znso4", B: "boric", Cu: "cuso4", Mo: "namoo4" };

  /* ───────── 5. 비료 처방 (매뉴얼 8장 순서: H+, Cl, Ca, NH4, P, Mg, S, K) ─────────
   * 양이온과 P·S 를 먼저 맞추고 NO3 는 결과로 정해지는 균형 이온이다. 어떤 비료량도 음수가 되지 않는다.
   * 반환 amounts: 비료 키 → mmol/L (미량원소 비료는 원소 µmol/L)
   */
  function solve(req, fert) {
    fert = merge(DEFAULT_FERT, fert);
    var add = req.add, notes = [], amt = {};
    function put(key, v) { if (v > EPS) amt[key] = (amt[key] || 0) + v; }
    function note(level, code, text, data) { notes.push({ level: level, code: code, text: text, data: data || null }); }
    var need = {};
    ["NH4", "K", "Ca", "Mg", "NO3", "SO4", "P", "Cl"].forEach(function (k) { need[k] = clamp0(num(add[k])); });

    // (1) 산: 중탄산 중화. 인산은 P 목표까지만 쓰고 나머지는 질산.
    var H = clamp0(num(req.acid));
    var acidKey = FERT[fert.acid] && FERT[fert.acid].acid ? fert.acid : "hno3_60";
    var acidP = 0, acidN = 0, pLeft = need.P;
    if (FERT[acidKey].ions.P) {
      acidP = Math.min(H, pLeft); acidN = clamp0(H - acidP); pLeft = clamp0(pLeft - acidP);
      put(acidKey, acidP);
      if (acidN > EPS) { put("hno3_60", acidN); note("info", "acid_p_limit", "인산은 인(P) 목표량까지만 쓸 수 있어 남은 중화량 " + r2(acidN) + " mmol/L 는 질산 60%로 계산했습니다.", { hn: acidN }); }
    } else { acidN = H; put(acidKey, acidN); }

    // (2) 염소 (목표 조성에 Cl 이 있을 때만)
    var caLeft = need.Ca, kLeft = need.K;
    if (need.Cl > EPS) {
      if (fert.cl === "cacl2" || fert.cl === "cacl2_2h2o") {
        var cc = Math.min(need.Cl / 2, caLeft);
        if (need.Cl / 2 > caLeft + EPS) note("warn", "cl_ca_limit", "Cl 목표를 염화칼슘으로 다 채우면 Ca 가 넘치므로 Ca 목표만큼만 넣었습니다. Cl 이 " + r2(need.Cl - 2 * cc) + " mmol/L 부족합니다.");
        put(fert.cl, cc); caLeft = clamp0(caLeft - cc);
      } else if (fert.cl === "kcl") {
        var kc = Math.min(need.Cl, kLeft);
        if (need.Cl > kLeft + EPS) note("warn", "cl_k_limit", "Cl 목표를 염화칼륨으로 다 채우면 K 가 넘치므로 K 목표만큼만 넣었습니다.");
        put("kcl", kc); kLeft = clamp0(kLeft - kc);
      } else {
        note("info", "cl_skipped", "목표 조성의 Cl " + r2(need.Cl) + " mmol/L 는 넣지 않습니다(염소 비료 '쓰지 않음'). 그만큼 NO₃ 가 늘어납니다.");
      }
    }

    // (3) 칼슘, 그리고 비료용 질산칼슘에 딸려 오는 NH4 (Ca 5몰당 NH4 1몰)
    var nh4Left = need.NH4;
    if (fert.ca === "cn_solid") {
      var x = caLeft / 5;
      if (x > need.NH4 + EPS) {
        if (fert.caAlt && fert.caAlt !== "none" && FERT[fert.caAlt]) {
          var xs = need.NH4, rest = caLeft - 5 * xs;
          put("cn_solid", xs); put(fert.caAlt, rest);
          note("info", "ca_alt_used", "NH₄ 목표가 낮아 비료용 질산칼슘은 Ca " + r2(5 * xs) + " mmol/L 분만 쓰고, 나머지 Ca " + r2(rest) + " mmol/L 는 " + FERT[fert.caAlt].name + "으로 채웠습니다.");
          nh4Left = 0;
        } else {
          put("cn_solid", x);
          note("warn", "nh4_over", "비료용 질산칼슘은 Ca 5몰마다 NH₄ 1몰을 함께 넣기 때문에 NH₄ 가 목표보다 " + r2(x - need.NH4) + " mmol/L 많이 들어갑니다. 4수염이나 액상 질산칼슘을 보조 칼슘 비료로 고르면 맞출 수 있습니다.", { over: x - need.NH4 });
          nh4Left = 0;
        }
      } else { put("cn_solid", x); nh4Left = clamp0(need.NH4 - x); }
    } else { put(FERT[fert.ca] ? fert.ca : "cn_tetra", caLeft); }

    // (4) 남은 NH4: MAP(인 목표 안에서) 또는 질산암모늄
    if (nh4Left > EPS) {
      if (fert.nh4 === "map") {
        var m = Math.min(nh4Left, pLeft);
        put("map", m); nh4Left = clamp0(nh4Left - m); pLeft = clamp0(pLeft - m);
        if (nh4Left > EPS) { put("an_solid", nh4Left); note("info", "map_p_limit", "제일인산암모늄은 인(P) 목표량까지만 쓸 수 있어 남은 NH₄ " + r2(nh4Left) + " mmol/L 는 질산암모늄으로 계산했습니다."); nh4Left = 0; }
      } else { put(fert.nh4 === "an_liquid" ? "an_liquid" : "an_solid", nh4Left); nh4Left = 0; }
    }

    // (5) 인: 제일인산칼륨 (K 목표 안에서)
    var mkp = Math.min(pLeft, kLeft);
    if (pLeft > kLeft + EPS) note("warn", "p_short", "K 목표가 작아 제일인산칼륨을 다 넣지 못했습니다. P 가 " + r2(pLeft - kLeft) + " mmol/L 부족합니다.");
    put("mkp", mkp); kLeft = clamp0(kLeft - mkp);

    // (6) 마그네슘·황: 황산마그네슘 → 남는 Mg 는 질산마그네슘, 남는 S 는 황산칼륨
    var ms = Math.min(need.Mg, need.SO4);
    put("mgso4", ms);
    var mgRest = clamp0(need.Mg - ms), sRest = clamp0(need.SO4 - ms);
    if (mgRest > EPS) put("mgno3", mgRest);
    var ks = Math.min(sRest, kLeft / 2);
    if (sRest > kLeft / 2 + EPS) note("warn", "s_short", "K 목표 한도 때문에 황산칼륨을 줄였습니다. SO₄ 가 " + r2(sRest - ks) + " mmol/L 부족합니다.");
    put("k2so4", ks); kLeft = clamp0(kLeft - 2 * ks);

    // (7) 남은 K 는 질산칼륨
    put("kno3", kLeft);

    // (8) 미량원소
    MICRO.forEach(function (el) {
      var v = clamp0(num(add[el]));
      var key = FERT[fert[el]] && FERT[fert[el]].el === el ? fert[el] : DEFAULT_FERT[el];
      put(key, v);
    });

    // (9) 요소태 질소 (조성에 있을 때만): 요소 1 mol = N 2 mol
    var ureaN = clamp0(num(req.urea));
    put("urea", ureaN / FERT.urea.ureaN);

    // 비료가 실제로 내는 이온
    var supplied = {};
    ALL.forEach(function (k) { supplied[k] = 0; });
    Object.keys(amt).forEach(function (key) {
      var fz = FERT[key];
      if (fz.micro) supplied[fz.el] += amt[key];
      else for (var ion in fz.ions) supplied[ion] += fz.ions[ion] * amt[key];
    });
    supplied.Urea = (amt.urea || 0) * FERT.urea.ureaN;
    var no3Gap = supplied.NO3 - need.NO3;
    return { amounts: amt, supplied: supplied, need: need, acid: { total: H, byP: acidP, byN: acidN, key: acidKey }, no3Gap: no3Gap, notes: notes, fert: fert };
  }
  function r2(v) { return (Math.round(num(v) * 100) / 100).toString(); }
  function merge(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in (b || {})) if (b[k] != null && b[k] !== "") o[k] = b[k]; return o; }

  /* ───────── 6. A·B 원액 탱크 (매뉴얼 9장) ─────────
   * volume: 탱크 하나의 용량(L), factor: 농축 배율. 탱크에 넣을 양 = 급액 1 L 분 × volume × factor.
   * 칼슘 비료와 킬레이트는 A, 황산염·인산염은 B. 질산칼륨은 다량 비료 질량이 비슷해지도록 A 로 나누되
   * 옮길 양이 0.5 mmol/L 미만이면 나누지 않는다(매뉴얼 인쇄 처방과 같은 결과).
   * acidPlace: "B"(B 탱크에 넣음) | "separate"(산 탱크를 따로 둠: 급액 1,000 L 당 양으로 표시)
   */
  function gramsPerLiter(key, amount) {   // 급액 1 L 에 들어가는 제품 g
    var fz = FERT[key];
    if (fz.micro) return (amount * 1e-6 * AW[fz.el]) / (fz.pct / 100);
    return amount * 1e-3 * fz.g;
  }
  function tanks(recipe, opts) {
    opts = opts || {};
    var volume = num(opts.volume) > 0 ? num(opts.volume) : 1000;
    var factor = num(opts.factor) > 0 ? num(opts.factor) : 100;
    var mult = volume * factor;
    var separateAcid = opts.acidPlace === "separate";
    var A = [], B = [], acid = [], massA = 0, massB = 0, kno3 = 0;
    var order = ["cn_solid", "cn_tetra", "cn_liquid", "cacl2", "cacl2_2h2o", "an_liquid", "an_solid", "urea", "kno3",
      "fe_dtpa6", "fe_dtpa3", "fe_dtpa11", "fe_edta13", "fe_eddha6", "fe_hbed6", "mn_edta", "zn_edta", "cu_edta",
      "hno3_60", "hno3_68", "hno3_38", "h3po4_85", "h3po4_75", "h3po4_59", "k2so4", "mkp", "mgso4", "mgno3", "map", "kcl",
      "mnso4", "mnso4_4h2o", "znso4", "borax", "boric", "cuso4", "namoo4", "ammo"];
    function item(key, amount, tank) {
      var fz = FERT[key], gL = gramsPerLiter(key, amount);
      var g = gL * mult;
      var it = { key: key, name: fz.name, formula: fz.f || "", tank: tank, micro: !!fz.micro, acid: !!fz.acid, amount: amount, grams: g, kg: g / 1000 };
      if (fz.liquid) it.liters = g / 1000 / fz.liquid;
      return it;
    }
    order.forEach(function (key) {
      var amount = recipe.amounts[key];
      if (!(amount > EPS)) return;
      var fz = FERT[key];
      if (key === "kno3") { kno3 = amount; return; }
      if (fz.acid && separateAcid) {
        var per = gramsPerLiter(key, amount) * 1000;   // 급액 1,000 L 당 g
        acid.push({ key: key, name: fz.name, amount: amount, gramsPer1000L: per, mlPer1000L: per / fz.liquid });
        return;
      }
      var it = item(key, amount, fz.tank);
      (fz.tank === "A" ? A : B).push(it);
      if (!fz.micro && !fz.acid) { if (fz.tank === "A") massA += it.kg; else massB += it.kg; }
    });
    var toA = 0;
    if (kno3 > EPS) {
      var kgAll = gramsPerLiter("kno3", kno3) * mult / 1000;
      var kgA = Math.min(kgAll, Math.max(0, (massB + kgAll - massA) / 2));
      toA = kno3 * (kgAll > 0 ? kgA / kgAll : 0);
      if (toA < 0.5) toA = 0;
      if (toA > EPS) { var ia = item("kno3", toA, "A"); A.splice(insertAt(A), 0, ia); massA += ia.kg; }
      if (kno3 - toA > EPS) { var ib = item("kno3", kno3 - toA, "B"); B.unshift(ib); massB += ib.kg; }
    }
    return { A: A, B: B, acid: acid, massA: massA, massB: massB, volume: volume, factor: factor, feedVolume: mult, kno3ToA: toA };
  }
  function insertAt(list) { var i = 0; while (i < list.length && !list[i].micro) i++; return i; }

  /* ───────── 7. 한 번에 계산 ───────── */
  function plan(input) {
    var t = makeTarget({ solution: input.solution, stage: input.stage, corrections: input.corrections, ecStd: input.ecStd, ecTarget: input.ecTarget, ionSum: input.ionSum, uniform: input.uniform });
    var recirc = input.drain && num(input.drainFraction) > 0;
    var mix = mixWater(input.raw || {}, recirc ? input.drain : {}, recirc ? input.drainFraction : 0);
    var req = additions(t.target, mix, { hco3Keep: input.hco3Keep, countDrainFe: input.countDrainFe });
    req.urea = t.urea;
    var rec = solve(req, input.fert);
    var tk = tanks(rec, { volume: input.volume, factor: input.factor, acidPlace: input.acidPlace });
    // 최종 급액 = 기준수(중화 뒤) + 비료
    var fin = {};
    ALL.forEach(function (k) { fin[k] = num(mix.base[k]) + num(rec.supplied[k]); });
    fin.HCO3 = req.hco3Left;
    fin.Fe = (input.countDrainFe === false ? 0 : num(mix.drainPart.Fe)) + num(rec.supplied.Fe);
    fin.Urea = num(rec.supplied.Urea);
    var extraEC = ((sumCat(fin) - sumCat(t.target)) + (sumAn(fin) - sumAn(t.target))) / 20;
    var warnings = [];
    Object.keys(req.excess).forEach(function (ion) {
      if (ion === "Cl" && !(num(t.target.Cl) > EPS)) return;
      var unit = isMicro(ion) ? "µmol/L" : "mmol/L";
      warnings.push({ level: "warn", code: "base_over", ion: ion, text: (recirc ? "원수와 배액" : "원수") + "에 든 " + label(ion) + " 농도가 이미 목표보다 " + r2(req.excess[ion]) + " " + unit + " 높습니다. 비료로는 줄일 수 없어 급액에 그대로 남습니다." });
    });
    rec.notes.forEach(function (n) { warnings.push(n); });
    var gap = rec.no3Gap;
    if (Math.abs(gap) > 0.05) {
      // 목표 조성 자체의 전하가 맞지 않을 때(책에 인쇄된 조정값, 직접 넣은 조성, 0 아래로 내려가지 못한 NH4)는 그 사실을 이유로 든다
      var tCat = sumCat(t.target), tAn = sumAn(t.target), tb = tCat - tAn;
      var fromTarget = Math.abs(tb) > 0.05 && Math.abs(gap - tb) <= 0.5 * Math.abs(gap);
      warnings.push({ level: Math.abs(gap) > Math.max(1, 0.1 * num(t.target.NO3)) ? "warn" : "info", code: "no3_gap", ion: "NO3", fromTarget: fromTarget,
        text: "NO₃ 는 양이온과 균형을 이루는 만큼 들어가므로 목표보다 " + r2(Math.abs(gap)) + " mmol/L " + (gap > 0 ? "많이" : "적게") + " 들어갑니다. " +
          (fromTarget ? "목표 조성의 양이온 합(" + r2(tCat) + ")과 음이온 합(" + r2(tAn) + " meq/L)이 서로 다르기 때문입니다."
            : gap > 0 ? "원수의 Na 나 목표를 넘는 Ca·Mg 와 짝을 이룰 음이온이 더 필요하기 때문입니다."
            : "남겨 둔 HCO₃ 와 원수의 Cl·SO₄ 가 그만큼 음이온 자리를 차지하기 때문입니다. 원수 분석값의 양이온·음이온 합이 서로 다를 때도 생깁니다.") });
    }
    return { target: t, mix: mix, request: req, recipe: rec, tanks: tk, final: fin,
      ec: { nutrient: t.ecNutrient, extra: extraEC, meter: t.ecNutrient + extraEC, formulaFinal: ecFromIons(fin) }, warnings: warnings, recirculating: !!recirc };
  }
  var LABEL = { NH4: "NH₄", K: "K", Ca: "Ca", Mg: "Mg", NO3: "NO₃", SO4: "SO₄", P: "P", Cl: "Cl", Na: "Na", HCO3: "HCO₃", Fe: "Fe", Mn: "Mn", Zn: "Zn", B: "B", Cu: "Cu", Mo: "Mo" };
  function label(ion) { return LABEL[ion] || ion; }

  /* ───────── 8. 근권(배액) 분석 평가 ─────────
   * (가) BAS 1999 A.V.W. 방식: 작물별 등급표가 있을 때.
   *   EC(v) = EC − 0.1 × max(Na, Cl) → K·Ca·Mg·NO3·SO4·P 를 EC(c)/EC(v) 배로 환산 → 등급 1~5 → 보정량.
   *   NH4·Na·Cl·HCO3·미량원소는 환산하지 않는다.
   * (나) 2016 매뉴얼 5장 방식: 등급표가 없을 때. 양분 EC = EC − 0.1 × Na, 기준 EC = 목표값 EC − 0.3,
   *   환산값이 목표에서 25% 벗어나면 1단계(10~15% 가감), 50% 벗어나면 2단계(15~25% 가감).
   */
  function parseLimit(s) {           // "< 5.0" | "5.0-6.4" | "> 13.0" | "" → {lo, hi}
    s = String(s == null ? "" : s).replace(/\s+/g, "").replace(/[–—]/g, "-").replace(/,/g, ".");
    if (!s) return null;
    var m;
    if ((m = /^<(=?)([\d.]+)$/.exec(s))) return { lo: -Infinity, hi: parseFloat(m[2]), lt: true };
    if ((m = /^>(=?)([\d.]+)$/.exec(s))) return { lo: parseFloat(m[2]), hi: Infinity, gt: true };
    if ((m = /^([\d.]+)-([\d.]+)$/.exec(s))) return { lo: parseFloat(m[1]), hi: parseFloat(m[2]) };
    return null;
  }
  // limits: 등급 1~5 의 범위 문자열 5개(빈 칸 허용). 값이 속한 등급(1~5)을 돌려준다. 정상 등급은 3.
  function classOf(limits, value) {
    var rs = limits.map(parseLimit), i, v = num(value);
    for (i = 0; i < 5; i++) if (rs[i] && rs[i].lt && v < rs[i].hi) return i + 1;
    for (i = 4; i >= 0; i--) if (rs[i] && rs[i].gt && v > rs[i].lo) return i + 1;
    // 범위 사이의 틈(예: 6.4 와 6.5 사이)은 위쪽 경계가 처음으로 값 이상인 등급에 넣는다
    for (i = 0; i < 5; i++) if (rs[i] && !rs[i].lt && !rs[i].gt && v <= rs[i].hi + EPS) return i + 1;
    for (i = 4; i >= 0; i--) if (rs[i]) return i + 1;
    return 3;
  }
  var CLASS_NAME = { 1: "매우 낮음", 2: "낮음", 3: "알맞음", 4: "높음", 5: "매우 높음" };
  // pH × NH4 × HCO3 조합표 (BAS 3.1, p.22). 0 = 조치 없음, -1 = 있기 어려운 조합
  var NH4_CODES = [
    [[1, 0, 0, 0, 6], [-1, -1, 0, 6, 7], [-1, -1, 6, 7, 8]],
    [[1, 0, 0, 0, 6], [-1, -1, 0, 0, 6], [-1, -1, 0, 6, 7]],
    [[1, 1, 0, 0, 2], [-1, -1, 0, 0, 6], [-1, -1, 0, 2, 6]],
    [[5, 5, 3, 3, 4], [-1, -1, 3, 3, 4], [-1, -1, 3, 4, 4]]
  ];
  var NH4_ADVICE = {
    1: "근권 pH 가 낮습니다. 급액 pH 를 올리되 6.2 를 넘기지 말고, 질산암모늄(NH₄)은 빼세요. 비료용 질산칼슘 대신 NH₄ 가 없는 질산칼슘을 쓰고, 필요하면 중탄산칼륨을 따로 줍니다.",
    2: "급액 pH 를 낮추되 5.0 아래로는 내리지 마세요.",
    3: "NH₄ 가 높은 것은 배지를 적신 직후에 시료를 떴기 때문으로 보입니다. pH 는 곧 내려가므로 따로 조치할 필요는 없습니다.",
    4: "NH₄ 가 높은 것은 배지를 적신 직후에 시료를 떴기 때문으로 보입니다. NH₄ 를 늘리지 말고, pH 가 높으니 급액 pH 를 낮추세요(5.0 이상).",
    5: "NH₄ 가 높습니다. pH 가 더 내려갈 것이므로 당분간 질산암모늄(NH₄)을 모두 빼세요.",
    6: "급액 pH 를 낮추고(5.0 이상) NH₄ 를 늘리세요.",
    7: "급액 pH 를 낮추고(5.0 이상) NH₄ 를 늘리세요.",
    8: "pH 를 낮추기 어려운 조건입니다. 급액 pH 를 5.0 으로 맞추고 NH₄ 를 늘리세요."
  };
  function nh4Code(pH, nh4, hco3) {
    if (!(num(pH) > 0)) return 0;
    var p = pH <= 5.0 ? 0 : pH <= 5.5 ? 1 : pH <= 6.0 ? 2 : pH <= 6.5 ? 3 : 4;
    var n = nh4 < 0.5 ? 0 : nh4 < 1.0 ? 1 : nh4 < 1.5 ? 2 : 3;
    var h = hco3 < 0.5 ? 0 : hco3 <= 1.0 ? 1 : 2;
    return NH4_CODES[n][h][p];
  }

  // rule "bas": EC(v) = EC − 0.1 × max(Na, Cl) (BAS 3.1) / "manual": EC − 0.1 × Na (2016 매뉴얼 5장)
  // 분석값에 EC 가 없으면 이온합으로 추정한다.
  function ecFactors(a, ecRef, rule) {
    var ec = num(a.EC) > 0 ? num(a.EC) : ecFromIons(a);
    var salt = rule === "manual" ? num(a.Na) : Math.max(num(a.Na), num(a.Cl));
    var ecv = ec - 0.1 * salt;
    var f = ecv > EPS ? ecRef / ecv : 1;
    return { ec: ec, ecv: ecv, salt: salt, factor: f, cat: f, an: f, measured: num(a.EC) > 0, rule: rule || "bas" };
  }
  var CONV_CAT = ["K", "Ca", "Mg"], CONV_AN = ["NO3", "SO4", "P"];

  // table: data/nutrient.js 의 BAS 항목 { ecC, limits:{K:[5개], ...}, adjust:{K:[5개], ...}, pLowPh, kCa, nh4Extra, range }
  function evaluateBAS(analysis, table, opts) {
    opts = opts || {};
    var a = comp(analysis); a.EC = num(analysis.EC); a.pH = num(analysis.pH);
    var fc = ecFactors(a, table.ecC, "bas");
    var conv = {}, rows = [], macro = {}, microPct = {}, cls = {};
    CONV_CAT.forEach(function (k) { conv[k] = a[k] * fc.cat; });
    CONV_AN.forEach(function (k) { conv[k] = a[k] * fc.an; });
    var lowPH = a.pH > 0 && a.pH < 6.5;
    ["K", "Ca", "Mg", "NO3", "SO4", "P"].forEach(function (k) {
      var lim = table.limits[k], adj = table.adjust[k];
      if (!lim || !(a[k] > 0)) return;            // 분석하지 않은 성분(빈 칸·0)은 판정하지 않는다
      var c = classOf(lim, conv[k]);
      var step = num(adj[c - 1]) * (c < 3 ? 1 : c > 3 ? -1 : 0);
      if (k === "P" && c === 2 && lowPH && table.pLowPh != null) step = num(table.pLowPh);
      cls[k] = c; if (step) macro[k] = step;
      rows.push({ ion: k, measured: a[k], converted: conv[k], cls: c, normal: lim[2], step: step, unit: "mmol/L" });
    });
    var kCaApplied = false;
    if (table.kCa && cls.K === 3 && cls.Ca === 3 && conv.Ca > EPS && conv.K / conv.Ca > table.kCa.factor) {
      macro.K = (macro.K || 0) + table.kCa.dK; macro.Ca = (macro.Ca || 0) + table.kCa.dCa; kCaApplied = true;
    }
    ["Fe", "Mn", "Zn", "B", "Cu"].forEach(function (k) {
      var lim = table.limits[k], adj = table.adjust[k];
      if (!lim || !(a[k] > 0)) return;
      var c = classOf(lim, a[k]);
      var pct = num(adj[c - 1]) * (c < 3 ? 1 : c > 3 ? -1 : 0);
      cls[k] = c; if (pct) microPct[k] = pct;
      rows.push({ ion: k, measured: a[k], converted: null, cls: c, normal: lim[2], step: pct, unit: "%" });
    });
    if (a.Mo > 0) {   // BAS 3.1: Mo 목표 0.5, 0.2 미만 +50%, 2.0 초과 −50%
      var cm = a.Mo < 0.2 ? 1 : a.Mo > 2.0 ? 5 : 3, pm = cm === 1 ? 50 : cm === 5 ? -50 : 0;
      cls.Mo = cm; if (pm) microPct.Mo = pm;
      rows.push({ ion: "Mo", measured: a.Mo, converted: null, cls: cm, normal: "0.2-2.0", step: pm, unit: "%" });
    }
    var code = nh4Code(a.pH, a.NH4, a.HCO3);
    var extra = code >= 6 && table.nh4Extra ? num(table.nh4Extra[code - 6]) : 0;
    return { method: "BAS", ecRef: table.ecC, factors: fc, converted: conv, rows: rows, classes: cls, kCaApplied: kCaApplied,
      nh4: { code: code, advice: code > 0 ? NH4_ADVICE[code] : "", extra: extra, unlikely: code < 0 },
      corrections: { macro: macro, microPct: microPct, nh4Extra: extra } };
  }

  // target: 매뉴얼 목표값 {EC, K, Ca, ...}. kind: "rootzone"(근권·배액 용액: EC 환산) | "extract"(1:1.5 부피 추출: 환산 없이 비교)
  // strength: [1단계 %, 2단계 %] 기본 [12.5, 20] (매뉴얼: 1단계 10~15%, 2단계 15~25%)
  function evaluateGeneric(analysis, target, solution, opts) {
    opts = opts || {};
    var kind = opts.kind || "rootzone";
    var strength = opts.strength || [12.5, 20];
    var a = comp(analysis); a.EC = num(analysis.EC); a.pH = num(analysis.pH);
    var ecRef = Math.max(0.1, num(target.EC) - 0.3);
    var fc = kind === "extract" ? { ec: a.EC, ecv: a.EC, salt: 0, factor: 1, cat: 1, an: 1, measured: a.EC > 0, rule: "none" } : ecFactors(a, ecRef, "manual");
    var conv = {}, rows = [], macro = {}, microPct = {}, cls = {};
    function judge(k, value, isMacro) {
      var t = num(target[k]);
      if (!(t > 0) || !(a[k] > 0)) return;        // 목표값이 없거나 분석하지 않은 성분은 건너뛴다
      var dev = (value - t) / t * 100;
      var c = dev <= -50 ? 1 : dev <= -25 ? 2 : dev >= 50 ? 5 : dev >= 25 ? 4 : 3;
      var pct = c === 1 ? strength[1] : c === 2 ? strength[0] : c === 4 ? -strength[0] : c === 5 ? -strength[1] : 0;
      cls[k] = c;
      var step = pct;
      if (isMacro) { step = num(solution && solution[k]) * pct / 100; if (step) macro[k] = step; }
      else if (pct) microPct[k] = pct;
      rows.push({ ion: k, measured: a[k], converted: isMacro && kind !== "extract" ? value : null, target: t, deviation: dev, cls: c,
        normal: r2(t * 0.75) + "-" + r2(t * 1.25), step: step, pct: pct, unit: isMacro ? "mmol/L" : "%" });
    }
    CONV_CAT.forEach(function (k) { conv[k] = a[k] * fc.cat; judge(k, conv[k], true); });
    CONV_AN.forEach(function (k) { conv[k] = a[k] * fc.an; judge(k, conv[k], true); });
    MICRO.forEach(function (k) { if (a[k] > 0) judge(k, a[k], false); });
    return { method: "generic", kind: kind, ecRef: kind === "extract" ? null : ecRef, factors: fc, converted: conv, rows: rows, classes: cls,
      nh4: { code: 0, advice: "", extra: 0 }, corrections: { macro: macro, microPct: microPct, nh4Extra: 0 } };
  }

  /* ───────── 9. 원수 판정 (매뉴얼 1장 Table 1, BAS 2장) ───────── */
  function waterClass(w) {
    var na = num(w.Na), cl = num(w.Cl), ec = num(w.EC), m = Math.max(na, cl);
    var c = 1;
    if (m >= 1.5 || ec >= 0.5) c = 2;
    if (m >= 2.5 || ec >= 1.0) c = 3;
    if (m > 4.0 || ec > 1.5) c = 4;
    return c;
  }
  function ionBalance(w) {
    var c = sumCat(w), a = sumAn(w);
    var mean = (c + a) / 2;
    return { cat: c, an: a, diffPct: mean > EPS ? (c - a) / mean * 100 : 0 };
  }

  /* ───────── 10. 조성 데이터 읽기 (data/nutrient.js 의 구조를 화면과 검사가 같은 방법으로 읽도록) ─────────
   * 한 작물에서 고를 수 있는 '조성'은 두 종류다.
   *  - manual: 네덜란드 매뉴얼의 배지별 표. crop.media[key]. 표준 조성 + 단계별 가감(stages)이거나, 시기별 조성이 따로 있는 쪽(variants).
   *  - recipe: 국내·일본 처방. data.recipes[id] (키는 "r:" + id). 자료의 단위(me/L, ppm) 그대로 적혀 있어 여기서 환산한다.
   */
  function fromRecipe(r) {
    var o = {}, k;
    for (k in (r.me || {})) o[k] = toMolar(k, r.me[k], "me", null);
    for (k in (r.ppm || {})) o[k] = toMolar(k, r.ppm[k], "ppm", null);
    if (r.EC != null) o.EC = r.EC;
    if (r.pH != null) o.pH = r.pH;
    return o;
  }
  function entryList(data, crop) {
    var out = [], k;
    for (k in (crop.media || {})) out.push({ key: k, type: "manual", name: data.media[k].name, desc: data.media[k].desc || "" });
    var ids = (crop.recipes || []).slice();
    for (k in (data.recipes || {})) {
      var g = data.recipes[k].general;
      if (g && g.indexOf(crop.group) >= 0 && ids.indexOf(k) < 0) ids.push(k);
    }
    ids.forEach(function (id) {
      var r = (data.recipes || {})[id];
      if (r) out.push({ key: "r:" + id, type: "recipe", name: r.short || r.name, desc: r.origin || "" });
    });
    return out;
  }
  // 고른 조성 하나를 계산에 쓰는 모양으로 푼다. stageKey: 생육 단계(가감) 또는 시기(variants) 키, targetKey: 목표값이 여러 벌일 때의 키
  function resolveEntry(data, crop, key, stageKey, targetKey) {
    var list = entryList(data, crop), found = null, i;
    for (i = 0; i < list.length; i++) if (list[i].key === key) found = list[i];
    if (!found) found = list[0];
    var st = data.stages || {};
    function nm(k) { return st[k] ? st[k].name : k; }
    function opt(k) { return { key: k, name: nm(k), note: (st[k] && st[k].note) || "" }; }
    var e = { key: found.key, type: found.type, name: found.name, desc: found.desc, stageList: [], targetList: [], stage: null, stageKey: "", targetKey: "",
      variant: false, target: null, limit: null, basis: null, page: null, ebb: false, note: "", recipe: null };
    if (found.type === "recipe") {
      var r = data.recipes[found.key.slice(2)];
      e.recipe = r; e.solution = fromRecipe(r); e.uniform = true; e.note = r.note || "";
      e.ecPrinted = r.EC != null; e.ecStd = r.EC != null ? r.EC : ecFromIons(e.solution); e.pH = r.pH != null ? r.pH : null;
      return e;
    }
    var m = crop.media[found.key];
    e.page = m.page; e.basis = data.media[found.key].basis; e.ebb = !!m.ebb; e.note = m.note || ""; e.uniform = false; e.ecPrinted = true;
    if (m.variants) {
      var vk = Object.keys(m.variants);
      e.variant = true;
      e.stageKey = m.variants[stageKey] ? stageKey : vk[0];
      e.stageList = vk.map(opt);
      var v = m.variants[e.stageKey];
      e.solution = v.solution;
      if (v.target) { e.target = v.target; e.limit = v.limit || {}; }
    } else {
      e.solution = m.solution;
      e.stageKey = m.stages && m.stages[stageKey] ? stageKey : "";
      e.stageList = [{ key: "", name: "표준", note: "" }].concat(Object.keys(m.stages || {}).map(opt));
      e.stage = e.stageKey ? m.stages[e.stageKey] : null;
    }
    if (!e.target) {
      if (m.targets) {
        var tk = Object.keys(m.targets);
        e.targetKey = m.targets[targetKey] ? targetKey : tk[0];
        e.targetList = tk.map(opt);
        e.target = m.targets[e.targetKey].target; e.limit = m.targets[e.targetKey].limit || {};
      } else { e.target = m.target || null; e.limit = m.limit || {}; }
    }
    e.ecStd = e.solution.EC; e.pH = e.solution.pH != null ? e.solution.pH : null;
    return e;
  }
  // 분석 시료의 종류(kind: "rootzone" 근권·배액 용액 | "extract" 1:1.5 부피 추출)에 맞는 목표값을 가진 조성을 찾는다.
  // 고른 조성의 기준이 시료와 같으면 그것을, 다르면 같은 작물의 다른 배지 표를 쓴다. 국내·일본 처방에는 목표값이 없다.
  function targetEntry(data, crop, entry, kind, stageKey, targetKey) {
    if (!entry || entry.type !== "manual") return null;
    if (entry.basis === kind && entry.target) return entry;
    var order = kind === "extract" ? ["organic"] : entry.key === "organic" ? ["organicDrain", "inert", "water", "bark"] : ["inert", "water", "organicDrain", "bark"];
    for (var i = 0; i < order.length; i++) {
      var k = order[i];
      if (crop.media[k] && data.media[k].basis === kind) {
        var t = resolveEntry(data, crop, k, stageKey, targetKey);
        if (t.target) return t;
      }
    }
    return null;
  }

  return {
    MACRO: MACRO, MICRO: MICRO, ALL: ALL, CATIONS: CATIONS, ANIONS: ANIONS, AW: AW, MASS_BASIS: MASS_BASIS, DEFAULT_BASIS: DEFAULT_BASIS, ME_VALENCE: ME_VALENCE,
    FERT: FERT, CHOICES: CHOICES, DEFAULT_FERT: DEFAULT_FERT, MANUAL_FERT: MANUAL_FERT, KR_FERT: KR_FERT, CLASS_NAME: CLASS_NAME, NH4_ADVICE: NH4_ADVICE, LABEL: LABEL,
    num: num, comp: comp, label: label, isMicro: isMicro, toMolar: toMolar, fromMolar: fromMolar, massPerMmol: massPerMmol,
    sumCat: sumCat, sumAn: sumAn, ecFromIons: ecFromIons, makeTarget: makeTarget, mixWater: mixWater, drainFractionFromEC: drainFractionFromEC,
    additions: additions, solve: solve, tanks: tanks, gramsPerLiter: gramsPerLiter, plan: plan,
    parseLimit: parseLimit, classOf: classOf, nh4Code: nh4Code, ecFactors: ecFactors, evaluateBAS: evaluateBAS, evaluateGeneric: evaluateGeneric,
    waterClass: waterClass, ionBalance: ionBalance,
    fromRecipe: fromRecipe, entryList: entryList, resolveEntry: resolveEntry, targetEntry: targetEntry
  };
});
