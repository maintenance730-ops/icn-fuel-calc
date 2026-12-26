// ===== Fuel calc core v2 (DOM-free) =====
const USG_L = 3.78541, IG_L = 4.54609;
const UNIT_L = { L: 1, USG: USG_L, IG: IG_L };
const N = x => (x === '' || x == null || x === '-' || isNaN(+x)) ? null : +x;
const sumN = arr => { const v = arr.map(N).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
const sub = (a, b) => (a == null || b == null) ? null : a - b;
const pct = (a, b) => (a == null || !b) ? null : a / b * 100;

// uplifts: [{v, r}], unit: 'L'|'USG'|'IG'  → raw (no rounding)
function fuelCalc(uplifts, unit, sgIn) {
  const sg = N(sgIn), m = UNIT_L[unit] || 1;
  const vals = (uplifts || []).map(u => N(u.v)).filter(x => x != null);
  if (!vals.length) return { sg, m, vol: null, L: null, USG: null, IG: null, kg: null };
  const vol = vals.reduce((a, b) => a + b, 0), L = vol * m;
  return { sg, m, vol, L, USG: L / USG_L, IG: L / IG_L, kg: sg ? Math.round(L * sg) : null };  // kg는 정수로 반올림 (11/9 사용자 요청)
}
const toL = (kg, sg) => (kg == null || !sg) ? null : kg / sg;

const AIRLINES = {
  EK: { code: 'EK', name: 'Emirates', types: ['B777/A380'], units: ['L', 'USG'],
    form: 'Aircraft Fuel and Fluids Servicing Record',
    compute(v, f) {
      // B(지상 사용)를 입력 → C(급유 전 FOB) = A − B 자동  (예전 저장값 v.C는 B가 비어 있을 때만 사용)
      const A = N(v.A), D = N(v.D), G = N(v.G), Bin = N(v.B);
      const C = Bin != null ? sub(A, Bin) : N(v.C);
      const B = Bin != null ? Bin : sub(A, C), E = sub(D, C), F = f.kg, H = sub(G, C), J = sub(F, H);
      return { B, C, E, reqL: toL(E, f.sg), F, H, J, Jp: pct(J, H), disc: J };
    } },
  UL: { code: 'UL', name: 'SriLankan', types: ['A330'], units: ['L', 'USG'],
    form: 'Aircraft Journey Log — Fuel Data',
    tanks: ['L/O', 'L/I', 'CTR', 'R/I', 'R/O', 'TRIM'],
    compute(v, f) {
      // E(DEP FUEL)는 기장 기입값, F(PRE UPLIFT)는 실제 기입값 — 비워두면 탱크 합(Departure) / TTL L 자동
      const L = sumN(this.tanks.map((_, i) => v['pre_' + i])), Esum = sumN(this.tanks.map((_, i) => v['dep_' + i]));
      const J = N(v.J), K = N(v.K) ?? 0;
      const JKL = (J == null || L == null) ? null : J - K - L;
      const E = N(v.Ein) ?? Esum, F = N(v.Fin) ?? L;
      const H = sub(E, F), GH = sub(f.kg, H);
      return { L, Esum, E, F, Eauto: N(v.Ein) == null, Fauto: N(v.Fin) == null, EvsSum: (N(v.Ein) != null && Esum != null) ? E - Esum : null,
        JKL, G: f.kg, H, GH, GHp: pct(GH, H), disc: GH };
    } },
  LOT: { code: 'LO', name: 'LOT Polish', types: ['B787'], units: ['USG', 'L'],  // 영수증은 USG, 양식에는 리터로 기입 (12/26)
    form: 'Aircraft Technical Report — Fuel Record',
    tanks: ['Left', 'Center', 'Right'],
    // Depart 1/2는 직접 입력 가능 (비우면 아래 탱크 합). 추가 급유: Adjustment [Litres] = 2번째 영수증 × S.G.2(없으면 S.G.1) → Depart 2
    compute(v, f) {
      const T1 = sumN(this.tanks.map((_, i) => v['dep_' + i]));
      const T2 = sumN(this.tanks.map((_, i) => v['adj_' + i]));
      const D1in = N(v.D1in), D1 = D1in ?? T1;
      const sg2 = N(v.sg2) || f.sg, aIn = N(v.adjLin), aQ = N(v.adjQ);
      const aL = aIn ?? (aQ == null ? null : aQ * f.m);  // 추가 급유: 리터 직접 입력, 없으면 추가 영수증(맨 위 단위) → 리터
      const aKg = (aL != null && sg2) ? Math.round(aL * sg2) : null;
      const D2in = N(v.D2in), D2g = D2in ?? T2;
      const D2c = (aKg != null && D1 != null) ? D1 + aKg : null;
      const D2 = D2g ?? D2c, D2src = D2in != null ? 'in' : T2 != null ? 'tank' : D2c != null ? 'calc' : null;
      const gAdj = sub(D2g, D1);
      const adj = aKg ?? gAdj;
      const adjLa = toL(gAdj, f.sg), adjL = aL ?? adjLa;
      const up = f.kg, rem = sub(D1, up), arr = N(v.arr), diff = sub(rem, arr);
      const req = sub(N(v.plan), arr);
      return { T1, T2, D1, D1auto: D1in == null, D2, D2src, D2a: T2 ?? D2c, adj, adjL, adjLa: aIn != null ? null : aL ?? adjLa, adjFromQ: aIn == null && aQ != null, adjFromL: aKg != null, sg2,
        adjChk: aKg != null ? gAdj : null, up, upL: f.L, rem, diff, diffp: pct(diff, up), req, reqL: toL(req, f.sg), disc: diff };
    } },
  KC: { code: 'KC', name: 'Air Astana', types: ['B767'], units: ['USG', 'L'],
    form: 'Technical Report KC/ENG/001A — Fuel Record',
    tanks: ['Left', 'Right', 'Centre'],
    // 탱크 값 단위 자동: 100 미만이면 t(×1000), 100 이상이면 kg  (B767 탱크는 kg로 100 미만일 수 없음)
    compute(v, f) {
      const T = this.tanks.map((_, i) => i);
      const kg = x => x == null ? null : (Math.abs(x) < 100 ? x * 1000 : x);
      const col = p => T.map(i => N(v[p + i]));
      const isT = arr => !arr.some(x => x != null && Math.abs(x) >= 100);
      const tx = (x, t) => x == null ? null : (t ? (x / 1000).toFixed(1) : String(Math.round(x * 10) / 10));
      const preR = col('pre_'), depR = col('dep_'), adjR = col('adj_');
      const preK = preR.map(kg), depK = depR.map(kg), adjK = adjR.map(kg);
      const preT = isT(preR), depT = isT(depR);
      const sumK = a => { const x = a.filter(y => y != null); return x.length ? x.reduce((p, q) => p + q, 0) : null; };
      const pre = sumK(preK), dep = sumK(depK);
      const hasAdj = adjK.some(x => x != null);
      const adjDepK = T.map(i => depK[i] == null ? null : depK[i] + (adjK[i] ?? 0));
      const adjTot = hasAdj ? sumK(adjDepK) : null;
      const finalKg = hasAdj ? adjTot : dep;
      const calc = sub(finalKg, pre), dsc = sub(calc, f.kg);
      const o = { pre, dep, adjTot, preT, depT, preTxt: tx(pre, preT), depTxt: tx(dep, depT), adjTxt: hasAdj ? tx(adjTot, depT) : null,
        calc, bowL: f.L, bow: f.kg, dsc, dscp: pct(dsc, f.kg), disc: dsc };
      T.forEach(i => { o['adjDep_' + i] = hasAdj ? tx(adjDepK[i], depT) : null; });
      return o;
    } },
  AI: { code: 'AI', name: 'Air India', types: ['B787/B777'], units: ['L'],
    form: 'Tech Log — Fuel Distribution / Fuel Uplift Data',
    tanks: ['LH', 'CWT/CTR', 'AUX/ACT FWD', 'ACT AFT1', 'ACT AFT2', 'RH'],
    compute(v, f) {
      if (v.mode !== 'paper') {
        // ELB 전자로그 (11/3 실제 화면으로 확인):
        //   Total fuel(자동) = 도착 FOB + Volume × SG
        //   Fuel on board after uplift = 계기값 직접 입력
        //   Fuel difference(자동) = Total fuel − FOB after uplift,  % = ÷ Total fuel
        const q = N(v.eq), sg = N(v.esg);
        const eL = q == null ? null : q * (v.eu === 'USG' ? USG_L : 1);
        const eKg = (eL == null || !sg) ? null : Math.round(eL * sg);
        const fob = N(v.efob), aft = N(v.eaft);
        const etot = (fob == null || eKg == null) ? null : fob + eKg;
        const ediff = sub(etot, aft);
        const tsum = sumN(['elh', 'ectr', 'erh'].map(k => v[k]));
        return { eL, eLh: v.eu === 'USG' ? eL : null, eq: q, eKg, etot, ediff, edp: pct(ediff, etot), tsum, tchk: sub(aft, tsum), disc: ediff };
      }
      const X = sumN(this.tanks.map((_, i) => v['pre_' + i])), Y = sumN(this.tanks.map((_, i) => v['dep_' + i]));
      const calc = sub(Y, X), dkg = sub(f.kg, calc);
      return { X, Y, gnd: sub(N(v.arr), X), planL: toL(N(v.plan), f.sg), upL: f.L, act: f.kg, calc, dkg, dp: pct(dkg, f.kg), disc: dkg };
    } },
  '3S': { code: '3S', name: 'AeroLogic', types: ['B777F'], units: ['USG', 'L'],
    form: 'Aircraft Journey Log B777F — Fuel',
    // FUEL UPLIFT = SUPPL.QTY × DENSITY, CALC FOB = UPLIFT + FOB PRIOR(자유 입력), 확인 = IND FOB − CALC FOB
    compute(v, f) {
      const up = f.kg, prior = N(v.prior), ind = N(v.ind);
      const calc = (up == null || prior == null) ? null : up + prior;
      const diff = sub(ind, calc);
      return { up, upL: f.L, calc, diff, diffp: pct(diff, up), disc: diff };
    } },
};

function runAirline(id, st) {
  const a = AIRLINES[id];
  const f = fuelCalc(st.uplifts, st.bu || a.units[0], st.sg);
  return { f, o: a.compute(st.vals || {}, f) };
}

if (typeof module !== 'undefined') module.exports = { AIRLINES, fuelCalc, runAirline };
