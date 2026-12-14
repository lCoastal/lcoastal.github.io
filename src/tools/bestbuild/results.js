// ---- Build advisor: the search runs, the results, alternatives, museum options, upgrade plan and hand-offs ----
let LAST = null;
const pct = (a, b) => (b > 0 ? (a / b - 1) * 100 : 0);
const pctTxt = (p) => (Math.abs(p) < 0.05 ? "same" : p >= 1e6 ? "over ×10,000" : p >= 1000 ? "×" + fmt(p / 100 + 1, 0) : (p > 0 ? "+" : "") + fmt(p, Math.abs(p) < 10 ? 1 : 0) + "%");
const fv = (k, v) => (!isFinite(v) ? "-" : k === "Walk Speed" ? fmt(v, 1) : /Boost|Speed/.test(k) ? fmt(v, 0) + "%" : fmt(v, v < 10 ? 2 : 0));
// stats only shown when the goal or a stat limit uses them
const extraStats = () => ["Walk Speed", "Inventory Size", "Toughness"].filter((k) => usefulOf().includes(k) || (S.lims || []).some((l) => l.s === k && (+l.min > 0 || +l.max > 0)));
const itemLabel = (v) => (v && v.n ? v.n + (v.m && v.m !== "None" ? ` (${v.m})` : "") : "Empty");
const maxKg = (m) => (m ? (m.n === "Sandsteel" ? 150 : 200) * (m.bw || 0) : 0);
// cost of getting a piece: price and where it comes from
function costOf(n) {
  const e = EQB[n];
  if (e) return (e.cur === "$" ? "$" + fmt(e.price, 0) : fmt(e.price, 0) + " " + e.cur) + (e.ev ? ", limited-time" : "") + (ptNeedsBp(e) && ptInv.bp(n) !== true ? ", no blueprint" : "");
  const g = GEARB[n];
  if (g) return (g.price ? "$" + g.price : "") + (g.location ? ", " + g.location : "");
  return "";
}
// where to find a mineral: the zone you can be in with the best odds
function whereMin(n) {
  const z = ((MINB[n] || {}).ch || []).map((c) => [baseLoc(c[0]), +String(c[2] || "").replace(/^1 in /, "").replace(/,/g, "")]).filter((x) => ptAreas().includes(ptAreaOf(x[0])) && reached(x[0]) && x[1] > 0).sort((a, b) => a[1] - b[1])[0];
  return z ? `find one in ${z[0]}` : ptMinLim(n) ? "limited-time: from its event, or The Void" : "find one";
}
// Have and Want tags (not with "Anything in the game", where what you own doesn't matter)
const statusTag = (k, n) => { if (S.budget === "all" || !S.gear || k === "en") return ""; const s = k === "min" ? (ownsMin(n) ? "own" : ptInv.status("min", n)) : k === "en" ? (ownsEn(n) ? "own" : ptInv.status("en", n)) : owns(n) ? "own" : ptInv.status("item", n); return s === "own" ? '<span class="tg tg-own">Have</span>' : s === "want" ? '<span class="tg tg-want">Want</span>' : ""; };

const modP = (p) => (!(p > 0) ? "Never" : p >= 0.01 ? fmt(p * 100, p < 0.1 ? 1 : 0) + "%" : "1 in " + fmt(1 / p, 0));
// Dig Strength to spare over what fills the pan in one dig (below 0: how much is missing)
// (with every dig a crit, half the Dig Strength does it)
const tapSpare = (t) => t["Dig Strength"] - t.Capacity / digFill(1) / ptCritX(t);
// one build's numbers under a set of buffs
function numbers(A, st, c, fns, both) {
  const sb = both ? buffSet("both") : null;
  const t = sb ? A.evalBuild(st, c, sb.b, { n: sb.n, pots: sb.pots, cons: sb.cons }) : A.evalBuild(st, c);
  const noStr = A.evalBuild(st, c, { strTotem: false });
  const v = fns.g.val(t, st);
  const r = { t, v, digs: digsOf(t), shakes: shakesOf(t), margin: tapSpare(t), marginNoStr: tapSpare(noStr), perMin: fns.perMin(t) };
  if (fns.each) { const e = fns.each(effL(t, st)); r.finds = e.p * panKept(panItems(t.Capacity), st && st.trinket) * fns.perMin(t); r.cap = e.cap; }
  r.mus = fns.musShare(t, st);
  if (S.goal === "modifier") r.modP = modChance(S.mod, t, st, nightOn());
  if (S.goal === "hybrid") { r.musA = fns.musAvg(t, st); r.musM = fns.musMod(t, st); }
  if ((fns.Z || fns.useBest) && fns.mixN) { r.money = fns.moneyPerPan(t, st); r.sell1 = fns.perMineral(t, st); r.zone = fns.zoneFor(t, st).z; }
  return r;
}

$("run").onclick = async () => {
  const btn = $("run");
  if (ptLastIdx() < 0 && S.budget !== "all") { ptToast("Pick your area first (step 1)"); $("areas").scrollIntoView({ block: "center" }); $("areas").firstElementChild.focus({ preventScroll: true }); return; }
  btn.disabled = true;
  $("prog").textContent = "Loading My setup…";
  let cw = null;
  try { cw = await PW.ptCalcWin(); } catch (e) {}
  if (!cw || !cw.ptAdv) { btn.disabled = false; $("prog").textContent = ""; ptToast("Couldn't load My setup"); return; }
  const A = cw.ptAdv;
  CUR = A.snapshot();
  CUR.museumBoardCur = A.currentBoard();
  const fns = goalFns();
  if ((S.goal === "money" || S.goal === "persell") && !fns.Z && !fns.useBest) { btn.disabled = false; $("prog").textContent = ""; ptToast("Pick the zone you farm first (step 3)"); return; }
  const some = someOn();
  const sbBoth = some ? buffSet("both") : null;
  const mkSf = (c, scn) => {
    const w = scn === "always" ? +S.pSome || 0 : 0;
    return (t, st) => {
      let v = lg(fns.g.val(t, st));
      if (w > 0 && sbBoth) { const t2 = A.evalBuild(st, c, sbBoth.b, { n: sbBoth.n, pots: sbBoth.pots, cons: sbBoth.cons }); v = (1 - w) * v + w * lg(fns.g.val(t2, st)); }
      if (S.pCheap) Object.values(st.slots || {}).forEach((x) => { if (x && x.n && !owns(x.n)) { const e = EQB[x.n]; if (e && e.cur === "$") v -= 0.004 * Math.log10(1 + e.price / 1e4); } });
      return v;
    };
  };
  const prog = (lab) => (i, n) => ($("prog").textContent = `${lab}… ${i + 1} of ${n}`);
  const cO = cfg("owned", "always"), sfO = mkSf(cO, "always");
  const O = S.gear ? await A.search(cO, sfO, prog("With what you own")) : null;
  let U = null, cU = null, sfU = null, plan = null, UB = null;
  if (S.budget !== "owned") {
    cU = cfg("up", "always"); sfU = mkSf(cU, "always");
    U = await A.search(cU, sfU, prog(S.gear ? "With upgrades" : "Finding your build"));
    $("prog").textContent = "Working out the steps…";
    await new Promise((r) => setTimeout(r, 10));
    plan = makePlan(A, O ? O.st : fromNothing(U.st), U.st, cU, sfU);
    if (S.budget === "few") { const n = Math.min(+S.nUp || 3, plan.steps.length); UB = n < plan.steps.length ? plan.steps[n - 1].state : U.st; }
  }
  // with your occasional buffs on, is a different build better?
  let B = null, cB = null;
  if (some) {
    cB = cfg(S.budget === "owned" ? "owned" : "up", "both");
    const sfB = (t, st) => lg(fns.g.val(t, st));
    B = await A.search(cB, sfB, prog("With your occasional buffs"));
  }
  const cNow = Object.assign({}, cO, { runes: null });
  const nowSt = A.base(cNow);
  btn.disabled = false;
  $("prog").textContent = "";
  const chosen = U ? (UB || U.st) : O.st;
  const keepSel = LAST && LAST.keepSel;
  LAST = { A, cw, fns, O, U, UB, plan, B, cO, cU, cB, sfO, sfU, nowSt, sel: keepSel && (keepSel === "owned" ? O : U) ? keepSel : U ? "up" : "owned", builds: { owned: O && clone(O.st), up: clone(chosen) }, some, highest: highestArea(fns), shot: shotName(fns) };
  showRes();
  $("resCard").scrollIntoView({ behavior: "smooth", block: "start" });
};
const clone = (o) => JSON.parse(JSON.stringify(o));
// what everyone starts with: the steps count from here when your own gear isn't used
const fromNothing = (st) => Object.assign(clone(st), { pan: "Rusty Pan", panEn: "", shovel: "Rusty Shovel", shEn: "", trinket: "", slots: {}, museumBoard: {}, mus: "custom", runes: [], advRunes: [], b: Object.assign({}, st.b, { sun: false, solo: false, purity: false, vet: false }) });
// no zone or mineral picked: name your highest area instead of one zone ("" when that's the last one in the game). null: there is a zone to name
const highestArea = (fns) => { if (fns.m || fns.useBest || farmZone()) return null; const A = ptAreas(), i = ptLastIdx(); return S.budget === "all" || i < 0 || i >= A.length - 1 ? "" : A[i]; };
const upTo = () => (S.budget === "all" ? "Anything in the game" : "Up to " + (ptAreas()[ptLastIdx()] || "my area"));

// ---- upgrade plan: from the owned build to the upgrade build, best gain first; parts that only help together go together ----
// where a ring sits doesn't matter, so b's rings take the slots a has the same ones in: only real changes are steps
function alignRings(a, b) {
  const ks = ["r0", "r1", "r2", "r3", "r4", "r5", "r6", "r7"], A0 = a.slots || {}, left = ks.map((k) => (b.slots || {})[k]).filter((x) => x && x.n), got = {};
  const eq = (x, y) => x.n === y.n && x.m === y.m && x.l === y.l && (x.q ?? 100) === (y.q ?? 100);
  [eq, (x, y) => x.n === y.n].forEach((f) => ks.forEach((k) => { if (got[k] || !A0[k] || !A0[k].n) return; const i = left.findIndex((y) => f(A0[k], y)); if (i >= 0) got[k] = left.splice(i, 1)[0]; }));
  // the others replace the rings that go; an empty slot is only used when there are more new rings than that
  const full = (k) => !!(A0[k] && A0[k].n), free = ks.filter((k) => !got[k]), old = free.filter(full);
  free.filter((k) => !full(k)).slice(0, Math.max(0, left.length - old.length)).concat(old).forEach((k) => { if (left.length) got[k] = left.shift(); });
  const s = Object.assign({}, b.slots); ks.forEach((k) => { if (got[k]) s[k] = got[k]; else delete s[k]; });
  return Object.assign({}, b, { slots: s });
}
// the same goes for the order of a museum row: minerals both have keep a's display
function alignMuseum(a, b) {
  const A0 = a.museumBoard || {}, B0 = b.museumBoard; if (!B0) return b;
  const bd = Object.fromEntries(Object.entries(B0).map(([r, row]) => {
    const ra = A0[r] || [], left = (row || []).slice(), n = Math.max(ra.length, left.length), out = new Array(n).fill(null), got = new Array(n).fill(false);
    [(x, y) => x.m === y.m && (x.u || "None") === (y.u || "None"), (x, y) => x.m === y.m].forEach((f) => ra.forEach((x, i) => { if (got[i] || !x || !x.m) return; const j = left.findIndex((y) => y && y.m && f(x, y)); if (j >= 0) { out[i] = left.splice(j, 1)[0]; got[i] = true; } }));
    out.forEach((_, i) => { if (!got[i] && left.length) out[i] = left.shift(); });
    return [r, out];
  }));
  return Object.assign({}, b, { museumBoard: bd });
}
function diffParts(a, b) {
  b = alignMuseum(a, alignRings(a, b));
  const P0 = [];
  if (a.pan !== b.pan || (a.panEn || "") !== (b.panEn || "")) P0.push({ k: "pan", tool: "Pan", n: b.pan, en: b.panEn !== a.panEn ? b.panEn : "", nw: a.pan !== b.pan, apply: (s) => Object.assign(s, { pan: b.pan, panEn: b.panEn || "" }), txt: () => (a.pan !== b.pan ? `Get the ${b.pan}` : "Pan enchant") + (b.panEn && b.panEn !== a.panEn ? ` with ${b.panEn}` : ""), cost: () => (a.pan !== b.pan && !owns(b.pan) ? costOf(b.pan) : ""), names: [b.pan] });
  if (a.shovel !== b.shovel || (a.shEn || "") !== (b.shEn || "")) P0.push({ k: "shovel", tool: "Shovel", n: b.shovel, en: b.shEn !== a.shEn ? b.shEn : "", nw: a.shovel !== b.shovel, apply: (s) => Object.assign(s, { shovel: b.shovel, shEn: b.shEn || "" }), txt: () => (a.shovel !== b.shovel ? `Get the ${b.shovel}` : "Shovel enchant") + (b.shEn && b.shEn !== a.shEn ? ` with ${b.shEn}` : ""), cost: () => (a.shovel !== b.shovel && !owns(b.shovel) ? costOf(b.shovel) : ""), names: [b.shovel] });
  if ((a.trinket || "") !== (b.trinket || "")) P0.push({ k: "trinket", apply: (s) => Object.assign(s, { trinket: b.trinket || "" }), txt: () => (b.trinket ? `Use the ${b.trinket} trinket` : "Take the trinket off"), cost: () => "", names: [b.trinket] });
  const keys = [...new Set(Object.keys(a.slots || {}).concat(Object.keys(b.slots || {})))].sort();
  keys.forEach((k) => {
    const x = (a.slots || {})[k], y = (b.slots || {})[k];
    const same = (x && y && x.n === y.n && x.m === y.m && x.l === y.l && (x.q ?? 100) === (y.q ?? 100)) || (!x && !y);
    if (same) return;
    P0.push({ k: "slot:" + k, x, y, apply: (s) => { s.slots = Object.assign({}, s.slots); if (y) s.slots[k] = Object.assign({}, y); else delete s.slots[k]; }, names: y ? [y.n] : [],
      txt: () => { if (!y) return `Take off ${itemLabel(x)}`; if (x && x.n === y.n) return x.m !== y.m && x.l === y.l && (x.q ?? 100) === (y.q ?? 100) ? `Switch your ${y.n} to ${y.m}` : `Reforge your ${y.n} to ${y.l}★ at ${y.q ?? 100}%`; return (owns(y.n) ? `Put on your ${y.n}` : ptNeedsBp(EQB[y.n]) && ptInv.bp(y.n) !== true ? `Get the ${y.n} blueprint and craft it` : `Craft ${y.n}`) + (y.m && y.m !== "None" ? `, ${y.m}` : "") + `, ${y.l}★ ${y.q ?? 100}%` + (x && x.n ? ` instead of ${itemLabel(x)}` : ""); },
      cost: () => (y && !owns(y.n) ? costOf(y.n) : "") });
  });
  const ra = (a.advRunes || []).slice().sort().join(","), rb = (b.advRunes || []).slice().sort().join(",");
  if (ra !== rb) P0.push({ k: "runes", apply: (s) => Object.assign(s, { b: Object.assign({}, s.b, { sun: b.b.sun, solo: b.b.solo, purity: b.b.purity, vet: b.b.vet }), runes: (b.runes || []).slice(), advRunes: (b.advRunes || []).slice() }), txt: () => `Runes: ${(b.advRunes || []).join(", ") || "none"}`, cost: () => "", names: b.advRunes || [] });
  const MB = b.museumBoard || {}, MA = a.museumBoard || {};
  Object.keys(Object.assign({}, MA, MB)).forEach((r) => {
    const n = Math.max((MA[r] || []).length, (MB[r] || []).length);
    for (let i = 0; i < n; i++) {
      const x = (MA[r] || [])[i] || { m: "Any", u: "None" }, y = (MB[r] || [])[i] || { m: "Any", u: "None" };
      if (x.m === y.m && (x.u || "None") === (y.u || "None")) continue;
      const mm = MINB[y.m];
      P0.push({ k: `mus:${r}:${i}`, r, y, apply: (s) => { s.museumBoard = clone(s.museumBoard || {}); s.museumBoard[r] = (s.museumBoard[r] || []).slice(); s.museumBoard[r][i] = { m: y.m, u: y.u }; s.mus = "custom"; },
        txt: () => (y.m === "Any" ? (y.u && y.u !== "None" ? `Museum ${r} ${i + 1}: any ${r} mineral with ${y.u}` : `Empty ${r} display ${i + 1}`) : `Museum ${r} ${i + 1}: ${y.m}${y.u && y.u !== "None" ? " (" + y.u + ")" : ""}` + (mm ? `, ${fmt(maxKg(mm), 1)} kg for the full boost` : "")),
        cost: () => (y.m === "Any" ? (y.u && y.u !== "None" ? "Find one" : "") : ownsMin(y.m) ? "" : whereMin(y.m)), names: [], mus: true });
    }
  });
  return P0;
}
function makePlan(A, from, to, c, sf) {
  const score = (st) => { const t = A.evalBuild(st, c); const q = A.checkReqs(st, c); return { v: sf(t, st) - 60 * q.v, raw: sf(t, st), q }; };
  let cur = clone(from);
  let parts = diffParts(from, to);
  const steps = [];
  let sc = score(cur);
  const start = sc;
  let guard = 0;
  while (parts.length && guard++ < 80) {
    let best = null;
    parts.forEach((p) => { const s2 = clone(cur); p.apply(s2); const r = score(s2); if (!best || r.v > best.r.v) best = { ps: [p], s2, r }; });
    // nothing helps alone (or it breaks a rule): try two together
    if (best && best.r.v <= sc.v + 1e-9 && parts.length > 1) {
      let pair = null;
      const lim = parts.slice(0, 30);
      for (let i = 0; i < lim.length; i++) for (let j = i + 1; j < lim.length; j++) { const s2 = clone(cur); lim[i].apply(s2); lim[j].apply(s2); const r = score(s2); if (!pair || r.v > pair.r.v) pair = { ps: [lim[i], lim[j]], s2, r }; }
      if (pair && pair.r.v > best.r.v + 1e-9) best = pair;
    }
    const gain = Math.exp(best.r.raw - sc.raw) - 1;
    steps.push({ parts: best.ps, state: clone(best.s2), gain, fails: best.r.q.fails, together: best.ps.length > 1 });
    cur = best.s2; sc = best.r;
    parts = parts.filter((p) => !best.ps.includes(p));
  }
  return { steps, startRaw: start.raw };
}

// ---- results ----
function curBuild() { return LAST.builds[LAST.sel]; }
function curCfg() { return LAST.sel === "up" ? LAST.cU : LAST.cO; }
function showRes() {
  const L = LAST;
  if (!L) { $("resCard").hidden = true; return; }
  $("resCard").hidden = false;
  const { A, fns } = L;
  // rings in order of how much they help the goal
  const gv = (t, st) => lg(fns.g.val(t, st));
  if (L.O) L.builds.owned = A.orderRings(L.builds.owned, L.cO, gv);
  if (L.U) L.builds.up = A.orderRings(L.builds.up, L.cU, gv);
  if (L.B) L.B.st = A.orderRings(L.B.st, L.cB, gv);
  // museum rows from the biggest boost to the smallest, "Any" last
  const us = usefulOf();
  [L.builds.owned, L.builds.up, L.B && L.B.st].forEach((b) => { if (b && b.museumBoard) b.museumBoard = ptSortBoard(b.museumBoard, us); });
  // every main stat, so nothing that matters is missing (the goal's own stats first)
  const MAIN = ["Luck", "Capacity", "Size Boost", "Modifier Boost", "Sell Boost", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed"].concat(extraStats());
  const keyStats = [...new Set(usefulOf().filter((k) => MAIN.includes(k)).concat(MAIN))];
  // Now and With what you own can be hidden (With what you own only when there's another build to show; hiding it hides the upgrade plan too)
  const hideOwn = !L.O || (S.showOwn === false && !!L.U);
  if (hideOwn && L.sel === "owned") L.sel = "up";
  const cols = [];
  if (L.O && S.showNow !== false) cols.push(["Now", L.nowSt, L.cO, "now"]);
  if (!hideOwn) cols.push(["With what you own", L.builds.owned, L.cO, "owned"]);
  if (L.U) cols.push([S.budget === "few" && L.UB ? `With ${Math.min(+S.nUp, L.plan.steps.length)} upgrade${+S.nUp > 1 ? "s" : ""}` : upTo(), L.builds.up, L.cU, "up"]);
  const N = cols.map(([, st, c]) => numbers(A, st, c, fns, false));
  const NB = L.some ? cols.map(([, st, c]) => numbers(A, st, c, fns, true)) : null;
  const base = N[0].v;
  const zi = zoneInfo();
  const row = (lab, f, cls) => `<tr${cls ? ` class="${cls}"` : ""}><th>${lab}</th>${N.map((n, i) => `<td>${f(n, i)}</td>`).join("")}</tr>`;
  const goalRow = (arr) => `<tr class="goal"><th>${esc(fns.g.lab)}</th>${arr.map((n, i) => `<td><b>${fns.g.fmt(n.v)}</b>${i ? `<small class="${n.v > base * 1.0005 ? "pos" : n.v < base * 0.9995 ? "neg" : ""}">${pctTxt(pct(n.v, base))}${fns.g.time && n.v > base * 1.0005 ? " faster" : ""}</small>` : ""}</td>`).join("")}</tr>`;
  const tap = (m) => (m >= 0 ? `<span class="pos">One dig</span> <small>+${fmt(m, 0)} spare</small>` : `<span class="neg">${fmt(-m, 0)} short</span>`);
  let tbl = `<table class="advt"><thead><tr><th></th>${cols.map(([l, , , k]) => `<th>${k !== "now" ? `<button type="button" class="lnk" data-sel="${k}"${L.sel === k ? ' aria-current="true"' : ""}>${esc(l)}</button>` : esc(l)}</th>`).join("")}</tr></thead><tbody>
    ${goalRow(N)}
    ${fns.each && S.goal !== "onetap" && S.goal !== "items" ? row(`${esc(fns.m.n)} per minute`, (n) => rateFmt(n.finds)) : ""}
    ${fns.each ? row("Luck cap", (n) => (n.cap ? fmt(n.cap, 0) : "None")) : ""}
    ${fns.useBest ? row("Best zone", (n) => esc(n.zone || "-")) : ""}
    ${S.goal === "persell" && fns.mixN ? row("A full backpack (× Inventory Size)", (n) => (n.t["Inventory Size"] > 0 ? "$" + fmt(n.sell1 * n.t["Inventory Size"], 0) : "-")) : ""}
    ${S.goal === "modifier" ? row(`Chance a find is ${esc(huntLab())}`, (n) => modP(n.modP)) : ""}
    ${S.goal === "hybrid" ? row("Finds with Cosmic or better", (n) => fmt(n.musM * 100, n.musM < 0.1 ? 2 : 1) + "%") + row("Average museum boost of a find", (n) => fmt(n.musA * 100, 0) + "% of full") + row("Finds at museum weight", (n) => fmt(n.mus * 100, 1) + "%") : ""}
    ${(fns.Z || fns.useBest) && fns.mixN ? row("Money per pan (estimate)", (n) => "$" + fmt(n.money, 0)) : ""}
    ${keyStats.map((k) => row(esc(k), (n) => fv(k, n.t[k]))).join("")}
    ${row("Digs and shakes per pan", (n) => `${digsTxt(n.digs)} / ${n.shakes}`)}
    ${row("One-tap margin", (n) => tap(n.margin))}
    ${row("Without the Strength Totem", (n) => tap(n.marginNoStr), "sub")}
    ${row("Pans per minute", (n) => fmt(n.perMin, 2))}
  </tbody>${NB ? `<tbody class="both"><tr><th colspan="${cols.length + 1}">With your occasional buffs on too: ${esc(someNames().join(", "))}</th></tr>${goalRow(NB)}${keyStats.slice(0, 5).map((k) => `<tr><th>${esc(k)}</th>${NB.map((n) => `<td>${fv(k, n.t[k])}</td>`).join("")}</tr>`).join("")}<tr><th>One-tap margin</th>${NB.map((n) => `<td>${tap(n.margin)}</td>`).join("")}</tr></tbody>` : ""}</table>`;
  const notes = [zi.note].filter(Boolean);
  const ea = emptyAreas();
  const emptyBox = ea.length ? `<p class="pt-emptybox"><b>Nothing selected for:</b> ${ea.map(esc).join(", ")}. These count as nothing unlocked, so the builds below leave them out. <button type="button" class="lnk" data-editinv>Mark them in What I have</button></p>` : "";
  const failsOf = (R) => (R && R.fails && R.fails.length ? `<div class="pt-warnbox"><b>No build meets every rule.</b> This is the closest. It misses: ${R.fails.map((f) => esc(failTxt(f))).join("; ")}.</div>` : "");
  // the occasional-buff build, if it's a different build and clearly better with them on
  let bSec = "";
  if (L.B) {
    const cmpWith = L.U ? L.builds.up : L.builds.owned;
    const nb = numbers(A, L.B.st, L.cB, fns, true), nc = numbers(A, cmpWith, L.cB, fns, true);
    const nbA = numbers(A, L.B.st, L.cO, fns, false);
    if (nb.v > nc.v * 1.02) {
      const strSome = bState("strTotem") === "some";
      const needStr = strSome && nb.margin >= 0 && nbA.margin < 0;
      let fb = "";
      if (needStr) {
        const rk = A.rankParts(L.B.st, Object.assign({}, cfg(S.budget === "owned" ? "owned" : "up", "always"), { reqs: [{ k: "onetap" }] }), (t, st) => lg(fns.g.val(t, st)), 8);
        let best = null;
        rk.parts.forEach((p) => p.alts.forEach((a) => { if (!a.fails.some((f) => f.r.k === "onetap") && (!best || a.d > best.a.d)) best = { p, a }; }));
        fb = best ? `When it runs out, swap <b>${esc(best.p.cur)}</b> for <b>${esc(best.a.label)}</b> to keep one dig (${pctTxt((Math.exp(best.a.d) - 1) * 100)} for the goal).` : "No single swap keeps one dig without it.";
      }
      bSec = `<div class="advb"><h3 class="sec">A different build while your occasional buffs are on</h3>
        <p class="hint">With ${esc(someNames().join(", "))} active, this build scores ${pctTxt(pct(nb.v, nc.v))} more than the one above.${needStr ? ` It only fills the pan in one dig with the Strength Totem: <b>${fmt(nb.margin, 0)} spare</b> with it, <b>${fmt(-nbA.margin, 0)} short</b> once it runs out. ${fb}` : ""}</p>
        ${ptBuildCards(L.B.st, L.cw, { skip: false, rings: L.cB.ringSlots, stats: usefulOf() })}
        <div class="acts"><button type="button" class="btn" data-usebuild="B">Load this one into My setup…</button><button type="button" class="btn" data-shot="B">Save as image</button></div></div>`;
    }
  }
  const sel = curBuild();
  // one line in plain words: how much better than what you wear now
  const easyLine = () => {
    const a = numbers(A, L.nowSt, L.cO, fns, false), b = numbers(A, sel, curCfg(), fns, false), x = b.v / a.v, t = b.t;
    const gain = !L.O || !(x > 0) || !isFinite(x) ? "" : x >= 50 ? "<b>Far better</b> for this goal than what's in My setup now. " : x >= 2 ? `<b>${fmt(x, x < 10 ? 1 : 0)}× as good</b> for this goal as what's in My setup now. ` : x > 1.005 ? `<b>${fmt((x - 1) * 100, 0)}% better</b> for this goal than what's in My setup now. ` : "About as good as what's in My setup now. ";
    const hunt = S.goal === "modifier" ? `${esc(fns.g.lab.replace(/ per minute$/, ""))}: <b>${fns.g.fmt(b.v)}${b.v >= 0.1 ? " per minute" : ""}</b>${fns.m ? `. One ${esc(fns.m.n)} in ${b.modP > 0 ? fmt(1 / b.modP, b.modP > 0.1 ? 1 : 0) : "-"} is ${esc(huntLab())}` : ""}. ` : "";
    return `<p class="easy">${hunt}${gain}${(S.goal === "custom" && usefulOf().length ? usefulOf().slice(0, 3) : [...new Set(["Luck", "Capacity"].concat(leanStats()))].slice(0, 4)).map((k) => `${k} ${fv(k, t[k])}`).join(", ")}, ${b.digs} dig${b.digs === 1 ? "" : "s"} and ${b.shakes} shake${b.shakes === 1 ? "" : "s"} per pan.</p>`;
  };
  const R = L.sel === "up" ? L.U : L.O;
  const head = `<div class="advhead"><h2>${L.sel === "up" ? (S.budget === "few" ? "Your build with a few upgrades" : S.budget === "all" ? "The best build in the game" : "Your build: " + esc(upTo().replace(/^U/, "u"))) : "Your best build with what you own"}</h2><div class="acts"><button type="button" class="btn" data-shot="sel">Save as image</button><button type="button" class="btn" data-shotpick aria-controls="shotPick" aria-expanded="${shotPickOpen}">Choose stats</button>${S.simple ? "" : `<button type="button" class="btn" data-towhy>Why this build ↓</button>`}</div></div>`;
  $("res").innerHTML = `${head}<div class="chips colsh" id="shotPick" role="group" aria-label="Stats in the picture"${shotPickOpen ? "" : " hidden"}>${shotPickHTML()}</div>
    ${emptyBox}
    ${notes.length ? `<p class="hint">${notes.map(esc).join(" ")}</p>` : ""}
    ${S.simple ? easyLine() + `<details class="advd"><summary><b>${L.O ? "Compare the numbers" : "See the numbers"}</b> <span class="hint">${L.O ? "every stat, now and with these builds" : "every stat of this build"}</span></summary>` : ""}
    ${!L.O ? "" : `<div class="chips colsh" role="group" aria-label="Columns to show"><span class="lab">Show</span><button type="button" class="chip" data-showcol="showNow" aria-pressed="${S.showNow !== false}">Now</button>${L.U ? `<button type="button" class="chip" data-showcol="showOwn" aria-pressed="${S.showOwn !== false}">With what you own and the steps</button>` : ""}</div>`}
    <div class="tw">${tbl}</div>
    ${L.O ? `<p class="hint">Click a column's name to see that build below. Every column uses the same zone and buffs, so they compare fairly.</p>` : ""}${S.simple ? "</details>" : ""}
    ${failsOf(R)}
    ${L.U && !hideOwn ? `<div class="chips" role="group" aria-label="Which build"><button type="button" class="chip" data-sel="owned" aria-pressed="${L.sel === "owned"}">With what you own</button><button type="button" class="chip" data-sel="up" aria-pressed="${L.sel === "up"}">${S.budget === "few" ? "With upgrades" : esc(upTo())}</button></div>` : ""}
    ${ptBuildCards(sel, L.cw, { skip: true, unown: L.sel === "owned", rings: curCfg().ringSlots, stats: usefulOf() })}
    <p class="hint">Rings are in order of how much they help this goal, the most important first.${S.simple ? " Mutations like Prismatic and museum modifiers like Treasured are the best case: the same piece or mineral without them still works, it just gives less." : ""}</p>
    ${L.O ? unownBar() : ""}
    ${S.simple ? (L.plan && (!L.O || !hideOwn) ? planHTML() : "") + checklistHTML() : whyHTML()}
    <div class="acts"><button type="button" class="btn pri" data-usebuild="sel">Load into My setup…</button><button type="button" class="btn" id="toSheet">Save as build sheet</button><button type="button" class="btn" id="toPlanner">Open its museum in Museum planner</button>${L.U ? `<button type="button" class="btn" id="toCheck">Add materials to What to craft</button>` : ""}</div>
    <div id="usePrev"></div>
    ${S.simple ? `<details class="advd"><summary><b>Why this build</b> <span class="hint">what each piece does for it</span></summary>${whyHTML()}</details>` + (bSec ? `<details class="advd"><summary><b>A better build while your totems are on</b></summary>${bSec}</details>` : "") : bSec + (L.plan && (!L.O || !hideOwn) ? planHTML() : "") + checklistHTML()}
    <details class="advd" id="altBox"><summary><b>Show alternatives</b> <span class="hint">the best swaps for every part, one at a time</span></summary><div id="alts"></div></details>
    <details class="advd" id="musBox"><summary><b>Museum options</b> <span class="hint">whole boards and single displays</span></summary><div id="mus"></div></details>
    <details class="advd"><summary><b>What this assumes</b></summary>${assumeHTML()}</details>`;
  drawTicks();
}
function failTxt(f) {
  const r = f.r;
  if (r.k === "onetap") return (r.noStr ? "one dig without the Strength Totem" : "one dig per pan") + ` (${fmt(Math.ceil(f.min - f.have), 0)} Dig Strength short)`;
  if (r.k === "tough") return `Toughness ${r.v} (has ${fmt(f.have, 0)})`;
  if (r.k === "must") return `using ${r.n}`;
  if (r.k === "rings") return `${r.n} rings (has ${f.have})`;
  if (r.k === "stat") return `${r.s} ${f.need} (has ${fmt(f.have, 0)})`;
  return f.need || "";
}
// why the main pieces were picked: what you'd lose by swapping each for its best alternative
function whyHTML() {
  const L = LAST, A = L.A;
  const c = curCfg(), sf = (t, st) => lg(L.fns.g.val(t, st));
  const rk = A.rankParts(curBuild(), c, sf, 1);
  L.rank1 = rk;
  const rows = rk.parts.filter((p) => p.alts[0] && p.cur !== "Empty").map((p) => ({ p, a: p.alts[0], loss: (Math.exp(p.alts[0].d) - 1) * 100 })).sort((a, b) => a.loss - b.loss);
  const imp = rows.filter((r) => r.loss < -0.5);
  const free = rows.filter((r) => Math.abs(r.loss) <= 0.5).map((r) => r.p.cur);
  if (!imp.length && !free.length) return "";
  const runes0 = curBuild().advRunes || [];
  // Summit Seeker in the build both before and after the swap (a swap of Summit Seeker itself changes speed directly)
  const summit = (r) => runes0.includes("Summit Seeker") && !(r.p.part === "Rune" && r.p.cur === "Summit Seeker");
  return `<div class="advwhy" id="whyBox"><h3 class="sec">Why this build</h3><p class="hint">Each piece is the best the advisor found for your goal (${esc(L.fns.g.lab)}). Below: what you'd lose by swapping it for the next best, the biggest first, and how the whole build's stats would change (including knock-on effects from other parts).</p><ul>${imp.map((r) => `<li><b>${esc(r.p.cur)}</b> (${esc(r.p.part.toLowerCase())}): the next best, ${esc(r.a.label)}, would be ${fmt(-r.loss, -r.loss < 10 ? 1 : 0)}% worse${keyDiff(r.a.tot, L.rank1.tot, summit(r), r.p.cur)}.</li>`).join("")}</ul>${free.length ? `<p class="hint">Near ties, so use whatever you have: ${free.map(esc).join(", ")}.</p>` : ""}</div>`;
}
// the stats a swap changes most. With Summit Seeker (+5% dig and shake speed per walk speed), a walk speed change is
// shown as that, instead of as speed changes the swapped piece doesn't have. When every stat shown goes up and the swap
// is still worse, the piece being replaced does something that isn't a stat (like Tempered's minerals per pan).
function keyDiff(t, t0, summit, cur) {
  const dv = (k) => (t[k] || 0) - (t0[k] || 0);
  const show = (k, d) => `${k} ${(d > 0 ? "+" : "") + (Math.abs(d) >= 100 && !/Speed|Boost/.test(k) ? fmt(d, 0) : fv(k, d))}`;
  const dW = dv("Walk Speed"), viaWalk = summit && Math.abs(dW) > 1e-6 ? 5 * dW : 0;
  // speed changes that are only Summit Seeker's share of the walk speed change aren't listed on their own
  const own = (k) => (viaWalk && /^(Dig|Shake) Speed$/.test(k) ? dv(k) - viaWalk : dv(k));
  const ks = usefulOf().filter((k) => Math.abs(own(k)) > (viaWalk && /Speed$/.test(k) ? 0.5 : 1e-6)).slice(0, 3);
  const parts = ks.map((k) => show(k, own(k)));
  if (viaWalk && Math.abs(viaWalk) >= 0.5) parts.push(`Walk Speed ${(dW > 0 ? "+" : "") + fmt(dW, 2)}, which Summit Seeker turns into Dig and Shake Speed ${(viaWalk > 0 ? "+" : "") + fv("Dig Speed", viaWalk)}`);
  let s = parts.length ? ": " + parts.join(", ") : "";
  if (ks.length && ks.every((k) => own(k) > 0) && !(viaWalk < 0)) s += ` (all better, but it loses what ${cur} does that isn't a stat)`;
  return s;
}
// the steps, as a list to tick off. Museum minerals are one step, and so are copies of the same ring
const placeMin = (n) => whereMin(n).replace(/^find one( in )?/, "");
function planRows() {
  const L = LAST, n = S.budget === "few" ? Math.min(+S.nUp, L.plan.steps.length) : L.plan.steps.length, rows = [];
  L.plan.steps.forEach((s, i) => {
    const later = i >= n, p = s.parts[0], one = s.parts.length === 1, mus = s.parts.every((x) => x.mus);
    const key = mus ? "mus" : one && p.y && !owns(p.y.n) && !(p.x && p.x.n === p.y.n) ? "eq:" + p.y.n + "|" + p.y.m : "";
    const to = key && rows.find((r) => r.key === key && r.later === later);
    if (to) { to.parts.push(...s.parts); to.gain = (1 + to.gain) * (1 + s.gain) - 1; to.fails = s.fails; } else rows.push({ key, later, parts: s.parts.slice(), gain: s.gain, fails: s.fails });
  });
  return rows;
}
// one thing to do: its picture, what to do, and where to get it
function stepBits(parts) {
  const ic = (k, n) => { let u = ""; try { u = PW.ptIcon(k, n); } catch (e) {} return u; };
  const p = parts[0];
  if (p.mus) {
    const li = parts.filter((x) => x.y && (x.y.m !== "Any" || (x.y.u && x.y.u !== "None")));
    if (!li.length) return { t: "Clear these museum displays", d: [parts.map((x) => esc(x.txt())).join(", ")] };
    return { ic: ic("Mineral", (li.find((x) => x.y.m !== "Any") || li[0]).y.m), t: li.length === 1 ? "Put this in your museum" : `Put these ${li.length} minerals in your museum`, d: li.some((x) => x.y.u && x.y.u !== "None") ? ["Any copy works. The modifier named is the best one to have, not a must."] : [], li: li.map((x) => {
      const m = x.y.m, mm = MINB[m], w = m === "Any" ? "" : ownsMin(m) ? "you have it" : placeMin(m);
      return `<li><b>${m === "Any" ? "Any " + esc(x.r) : esc(m)}</b><small>${[w && esc(w), x.y.u && x.y.u !== "None" ? (m === "Any" ? "" : "best: ") + esc(x.y.u) : "", mm ? fmt(maxKg(mm), 1) + " kg for the full boost" : ""].filter(Boolean).join(" · ")}</small></li>`;
    }) };
  }
  if (p.tool) {
    const g = GEARB[p.n] || {}, have = owns(p.n), d = [];
    const pr = g.price ? (/^[\d,.]+$/.test(String(g.price)) ? "$" : "") + g.price : "";
    if (p.nw && !have && (pr || g.location)) d.push(esc([pr, g.location && "in " + g.location].filter(Boolean).join(" ")));
    if (p.en && p.nw) d.push(`Then enchant it with <b>${esc(p.en)}</b>`);
    return { ic: ic(p.tool, p.n), t: !p.nw ? (p.en ? `Enchant your ${p.n} with ${p.en}` : `Take the enchant off your ${p.n}`) : have ? `Use your ${p.n}` : `Get the ${p.n}`, d };
  }
  if (p.y && !(p.x && p.x.n === p.y.n)) {
    const n = p.y.n, k = parts.length, e = EQB[n] || {}, have = owns(n), d = [];
    if (!have) {
      if (ptNeedsBp(e) && ptInv.bp(n) !== true) d.push("Get its blueprint first");
      if ((e.rec || []).length) d.push(`${k > 1 ? `Materials for all ${k}` : "Materials"}: ${e.rec.map(([q, m, u]) => { const w = placeMin(m); return `<b>${fmt(q * k, 0)} ${u && u !== "None" ? esc(u) + " " : ""}${esc(m)}</b>${w ? ` (${esc(w)})` : ""}`; }).join(", ")}`);
      if (e.price) d.push("Crafting costs " + esc(e.cur === "$" ? "$" + fmt(e.price * k, 0) : fmt(e.price * k, 0) + " " + e.cur) + (k > 1 ? " in total" : ""));
    }
    if (p.y.m && p.y.m !== "None") d.push(`Best with the ${esc(p.y.m)} mutation`);
    const old = [...new Set(parts.map((x) => x.x && x.x.n).filter(Boolean))];
    if (old.length) d.push("Replaces " + esc(old.join(", ")));
    return { ic: P.eimg && P.eimg[e.img], t: have ? `Put on your ${n}` : `Craft ${k > 1 ? k + "× " : "the "}${n}`, d };
  }
  if (p.k === "trinket" && p.names[0]) { const t = TRINKB[p.names[0]] || {}; return { ic: ic("Trinket", t.n), t: p.txt(), d: owns(t.n) ? [] : [t.where && "From " + t.where, t.how].filter(Boolean).map(esc) }; }
  const c = p.cost();
  return { ic: p.k === "trinket" ? ic("Trinket", p.names[0]) : p.y ? P.eimg && P.eimg[(EQB[p.y.n] || {}).img] : "", t: p.txt(), d: c ? [esc(c)] : [] };
}
const gainTxt = (g) => (g >= 9 ? "Huge help" : g > 0.0005 ? "+" + fmt(g * 100, g < 0.1 ? 1 : 0) + "%" : "");
function planHTML() {
  const L = LAST, rows = planRows();
  if (!rows.length) return `<div class="advplan"><h3 class="sec">What to get, step by step</h3><p class="hint">Nothing to get: what you own is already the best build for this.</p></div>`;
  S.ticks = S.ticks || {};
  const html = rows.map((r) => {
    // parts that only help together stay in one step
    const gs = r.key ? [r.parts] : r.parts.map((p) => [p]), bits = gs.map(stepBits), key = bits.map((b) => b.t).join(" + "), on = !!S.ticks[key];
    return `<li class="${on ? "done" : ""}${r.later ? " later" : ""}"><input type="checkbox" data-tick="${esc(key)}"${on ? " checked" : ""} aria-label="Done: ${esc(key)}"><div class="sbs">${bits.map((b) => `<div class="sb">${b.ic ? `<img src="${b.ic}" alt="" loading="lazy">` : '<span class="noimg" aria-hidden="true"></span>'}<div><b class="sbt">${esc(b.t)}</b>${b.d.map((x) => `<small>${x}</small>`).join("")}${b.li ? `<ul class="sbm">${b.li.join("")}</ul>` : ""}</div></div>`).join("")}${bits.length > 1 ? "<small class=\"sbn\">Do these together: one without the other doesn't help.</small>" : ""}${L.O && r.fails.length ? `<small class="sbn">Still misses: ${esc(r.fails.map(failTxt).join(", "))}</small>` : ""}</div><span class="sbg">${gainTxt(r.gain)}</span></li>`;
  }).join("");
  return `<div class="advplan"><h3 class="sec">What to get, step by step</h3><p class="hint">${L.O ? "Start at the top: each step is the biggest help from where you are by then." : "Start at the top: the biggest help comes first. Already have something? Tick it and go on to the next."}${S.budget === "few" ? " The faded steps aren't in the build with a few upgrades." : ""} <span id="tickN"></span></p><ol class="steps">${html}</ol></div>`;
}
// the count, and which step is next
function drawTicks() {
  const li = [...document.querySelectorAll(".steps > li")], n = li.filter((x) => x.classList.contains("done")).length, nx = li.find((x) => !x.classList.contains("done"));
  li.forEach((x) => x.classList.toggle("next", x === nx));
  if ($("tickN")) $("tickN").textContent = n ? (n === li.length ? "All done." : `${n} of ${li.length} done.`) : "";
}
document.addEventListener("change", (e) => {
  const t = e.target.closest("[data-tick]"); if (!t) return;
  S.ticks = S.ticks || {}; if (t.checked) S.ticks[t.dataset.tick] = 1; else delete S.ticks[t.dataset.tick];
  save(); t.closest("li").classList.toggle("done", t.checked); drawTicks();
});
// how to run the build
// (shot: in a saved picture the consumables have their own list)
function checklistHTML(st = curBuild(), c = curCfg(), shot = false) {
  const L = LAST, fns = L.fns, n = numbers(L.A, st, c, fns, false);
  const items = [];
  if (S.goal === "dredge" && fns.DR && fns.DR.length) { const t = numbers(L.A, st, curCfg(), fns, false).t; fns.DR.forEach((d) => { const b = fns.drBest(d, t, st); const cap = fns.needsCap(d); items.push(`${d.c}× ${d.m.n}: ${cap ? "capped" : "uncapped"} loadout, farm in ${b.z || "no zone your shovel can dig"}${b.cap ? ` with a luck cap of ${fmt(b.cap, 0)}` : ""}${b.z && cap === (S.drMode === "capped") ? ` (about ${fns.timeFmt(d.c / b.r)} with this build)` : ""}`); }); }
  else if (fns.useBest && n.zone) items.push(`Farm in ${n.zone} (the best zone for this build)`);
  else if (L.highest != null) { if (L.highest) items.push(`Farm in your highest area: ${L.highest}`); }
  else if (fns.Z) items.push(`Farm in ${fns.Z}` + (n.cap ? ` with a luck cap of ${fmt(n.cap, 0)}` : ""));
  if (!shot && S.showCons !== false) {
    const PK = pickedSet(), picked = new Set([...PK.b.map((k) => (BUFF_B.find((x) => x[0] === k) || [])[1]), ...PK.pots, ...PK.cons]);
    const alw = buffRows().filter((r) => bState(r.k) === "always" && !picked.has(r.n)).map((r) => r.n);
    if (alw.length) items.push("Keep these up: " + alw.join(", "));
    if (L.some) items.push("When you have them, also use: " + someNames().join(", "));
    if (S.pick) {
      const use = consGains(L.A, st, c, fns);
      items.push(use.length ? "Use these (what each adds): " + use.map((u) => `${u.n} (+${fmt(u.g * 100, u.g < 0.1 ? 1 : 0)}%)`).join(", ") : PK.b.length + PK.pots.length + PK.cons.length ? "None of the consumables you ticked helps this goal" : S.budget === "all" ? "Tick at least one kind of consumable for the advisor to pick from" : "You don't own any of the consumables you ticked (mark them in What I have)");
    }
  }
  if (PROG().play === "auto") items.push(st.shEn === "Mastered" ? "Auto-pan with Mastered on the shovel" : "Auto-pan (about two thirds of your luck without Mastered)");
  else if (S.perfect && /Rhythmic|Non Euclidean/.test(st.shEn || "")) items.push(`Keep your perfect-dig streak going for ${st.shEn}`);
  if (S.goal === "modifier" && S.mod === "Lunar") items.push("Only pan at night: Lunar can't drop during the day");
  const crit = n.t.crit || 0, critBy = [st.shEn === "Overdrive" ? "Overdrive" : "", (st.runes || []).includes("Critical I") && (st.runes || []).includes("Critical II") ? "both Critical runes" : (st.runes || []).some((r) => /^Critical/.test(r)) ? "the Critical rune" : ""].filter(Boolean).join(" and ");
  const oneCrit = digFill(n.t["Dig Strength"]) * 2 >= n.t.Capacity;
  if (n.margin < 0) items.push(crit ? `It takes ${digsTxt(n.digs)} digs on average to fill the pan: ${fmt(crit * 100, 0)}% of digs crit for 2× Dig Strength (${critBy})${oneCrit ? ", and a crit on the first one fills it" : ""}` : `It takes ${n.digs} digs to fill the pan`);
  else if (crit > 0.999 && digFill(n.t["Dig Strength"]) < n.t.Capacity) items.push(`Every dig crits for 2× Dig Strength (${critBy}), so one perfect dig fills the pan`);
  // why Toughened: it only adds Toughness, which counts for the zone's Toughness rule
  if (st.shEn === "Toughened" || st.panEn === "Toughened") { const zt = fns.Z ? toughOf(fns.Z) : 0, tt = +n.t.Toughness || 0; items.push(S.rTough && zt > 0 ? `Toughened is there for ${fns.Z}'s Toughness ${zt}: you'd have ${fmt(tt - 2, 0)} without it` : "Toughened only adds Toughness, which this goal doesn't use: any other enchant does the same here"); }
  if (st.trinket === "Nomad's Compass") items.push("Stack Nomad's Compass before you start");
  if (/Pharaoh/.test(st.pan + st.shovel)) items.push("Keep Sun Blessing charged");
  return items.length ? `<div class="advrun"><h3 class="sec">${shot ? "Running it" : "How to use it"}</h3><ul>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "";
}
function assumeHTML() {
  const L = LAST, p = PROG(), out = [];
  const z = zoneInfo().z;
  out.push(z ? `Zone: ${z}` : "No farming zone set");
  out.push(S.budget === "all" ? "Gear and minerals from the whole game" : ptLastIdx() >= 0 ? `Your newest area is ${ptAreas()[ptLastIdx()]}: pans, shovels, trinkets, craftable equipment and museum minerals from later areas are left out${S.gear ? ", unless you own or want them" : ""}. Limited-time minerals count if The Void can drop them${ptVoidOk() ? ", and so do Voidstone and the Galactic tools" : ""}` : "No area picked, so only the first one counts");
  out.push(`${p.rings} ring slots, ${p.runes} rune slots`);
  out.push(p.play === "auto" ? "Auto-pan" + (S.mastered ? " with Mastered available" : "") : S.perfect ? "Panning by hand with perfect digs" + (S.streak ? " and a full streak" : "") : "Panning by hand, no perfect digs");
  out.push(!S.gear ? "Gear you already have isn't counted, so the steps start from the Rusty Pan and Rusty Shovel" : S.curOwned ? "Everything in My setup counts as owned" : "Only what you marked counts as owned");
  if (!S.gear && S.budget !== "all") out.push("Runes are left out, because the toolkit doesn't know which area they come from. Turn on “Use the gear I already have” to count yours");
  if (S.gear && (S.unown || []).length) out.push("You said you don't have: " + S.unown.map((x) => x.slice(x.indexOf("|") + 1)).join(", "));
  out.push(S.craft ? (S.gear ? "Equipment you can craft counts as available: anything that needs no blueprint, plus the blueprints you have" : "Equipment counts if its materials come from areas you've unlocked. The steps say when a piece needs its blueprint") : "Crafting is off: only equipment in My setup and limited-time pieces you have");
  emptyAreas().forEach((a) => out.push("Nothing selected for " + a + ": counted as nothing unlocked"));
  out.push(S.reforge ? "New pieces at 6★ with a 100% roll (reforged)" : "New pieces at 5★ with a 50% roll (no reforging)");
  if (S.goal === "modifier") out.push("Modifier chances come from the same model as Modifier odds, a rough guess since the December update. The Alchemist's Crucible can upgrade modifiers, but its order isn't known, so it isn't counted");
  out.push("Museum minerals at their full boost (the weight shown in Museum options)");
  out.push("Luck, size, speed and money are estimates from the toolkit's fitted formulas (Formulas, How it works)");
  out.push("The search tries each part in turn from a few starting points, so it's the best build found, not every combination");
  return `<ul class="bfas">${out.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
}

// ---- alternatives: every part, the best replacements with the rest kept ----
function altsHTML() {
  const L = LAST, A = L.A, c = curCfg(), sf = (t, st) => lg(L.fns.g.val(t, st));
  const rk = A.rankParts(curBuild(), c, sf, 5);
  // every stat that any swap in a part changes, and only those (the goal's stats first)
  const ALL = [...new Set(usefulOf().concat(["Luck", "Capacity", "Size Boost", "Modifier Boost", "Sell Boost", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed", "Walk Speed", "Inventory Size", "Toughness"]))];
  const dOf = (a, k) => (+a.tot[k] || 0) - (+rk.tot[k] || 0);
  const tap = tapSpare;
  const tapC = (t) => { const m = tap(t); return m >= 0 ? `<span class="pos">+${fmt(m, 0)}</span>` : `<span class="neg">${fmt(m, 0)}</span>`; };
  return rk.parts.filter((p) => p.alts.length).map((p) => {
    const ks = ALL.filter((k) => p.alts.some((a) => Math.abs(dOf(a, k)) > 1e-6));
    const tapChg = p.alts.some((a) => Math.abs(tap(a.tot) - tap(rk.tot)) > 1e-6);
    return `<div class="altp"><h4>${esc(p.part)}: <span class="hint">${esc(p.cur)}</span></h4><div class="tw"><table class="altt"><tr><th>Instead</th><th>Goal</th>${ks.map((k) => `<th>${esc(k)}</th>`).join("")}${tapChg ? "<th>One-tap margin</th>" : ""}</tr>${p.alts.map((a) => {
      const pc = (Math.exp(a.d) - 1) * 100;
      return `<tr><td>${esc(a.label)} ${a.n ? statusTag(p.key === "panEn" || p.key === "shEn" ? "en" : "item", a.n) : ""}${a.fails.length ? `<br><small class="neg">misses: ${esc(a.fails.map(failTxt).join(", "))}</small>` : ""}</td><td class="${pc > 0.05 ? "pos" : pc < -0.05 ? "neg" : ""}">${pctTxt(pc)}</td>${ks.map((k) => { const d = dOf(a, k); return `<td class="${d > 1e-6 ? "pos" : d < -1e-6 ? "neg" : ""}">${Math.abs(d) < 1e-6 ? "" : (d > 0 ? "+" : "") + fv(k, d)}</td>`; }).join("")}${tapChg ? `<td>${tapC(a.tot)}</td>` : ""}</tr>`;
    }).join("")}</table></div></div>`;
  }).join("");
}
// ---- museum: whole boards, then single displays ----
async function musHTML() {
  const L = LAST, A = L.A, c = curCfg(), sf = (t, st) => lg(L.fns.g.val(t, st));
  const st = curBuild();
  const v0 = L.fns.g.val(A.evalBuild(st, c), st);
  const lockAll = { pan: true, shovel: true, trinket: true, runes: true, slots: Object.fromEntries(Object.keys(st.slots || {}).map((k) => [k, true])) };
  const BOARDS = [];
  const add = (lab, note, board) => { const s2 = Object.assign({}, st, { museumBoard: board, mus: "custom" }); const t = A.evalBuild(s2, c); BOARDS.push({ lab, note, board, v: L.fns.g.val(t, s2), t }); };
  add("This build's board", "", clone(st.museumBoard || {}));
  if (L.O) add("Your current museum", "From My setup", clone((CUR && CUR.museumBoardCur) || {}));
  const runBoard = async (lab, note, extra) => {
    const R = await A.search(Object.assign({}, c, { lock: lockAll, startSt: st }, extra), sf);
    add(lab, note, R.st.museumBoard || {});
  };
  $("mus").innerHTML = '<p class="hint">Working out boards…</p>';
  if (L.O) await runBoard("Only minerals you own", "Cheapest: nothing to find", { musPairs: ownedPairs(), musAvail: null });
  await runBoard("No Exotic or Mythic", "Easier to fill", { musPairs: null, musAvail: (n) => canGetMin(n) && (ownsMin(n) || ["Common", "Uncommon", "Rare", "Epic", "Legendary"].includes((MINB[n] || {}).r)) });
  {
    const noMod = {}; A.morder().forEach((r) => (noMod[r] = P.mins.filter((m) => m.r === r && m.mu && m.mu.b && canGetMin(m.n)).map((m) => ({ m: m.n, u: "None" }))));
    await runBoard("No modifiers needed", "Any copy of each mineral will do", { musPairs: noMod, musAvail: null });
  }
  // boards that come out the same as another (same stats) are one row: the build's board already meets those
  const sameT = (a, b) => Math.abs(a.v - b.v) <= Math.abs(a.v) * 1e-9 && ["Luck", "Capacity", "Size Boost", "Modifier Boost", "Sell Boost", "Dig Strength", "Shake Strength"].every((k) => Math.abs((+a.t[k] || 0) - (+b.t[k] || 0)) < 1e-6);
  const U = [];
  BOARDS.forEach((b) => { const g = U.find((x) => sameT(x, b)); if (g) (g.also = g.also || []).push(b.lab); else U.push(b); });
  BOARDS.length = 0; U.forEach((b) => BOARDS.push(b));
  BOARDS.sort((a, b) => b.v - a.v);
  const ks = usefulOf().filter((k) => !/Speed/.test(k)).slice(0, 4);
  const alsoTxt = (b) => b.also && b.also.length ? `<br><small class="hint">${b.lab === "This build's board" ? "Already" : "Also"}: ${b.also.map((x) => x.replace(/^Only minerals you own$/, "only minerals you own").replace(/^No Exotic or Mythic$/, "no Exotic or Mythic").replace(/^No modifiers needed$/, "no modifiers needed").replace(/^Your current museum$/, "same as your current museum")).map(esc).join(", ")}</small>` : "";
  const boardsHTML = `<h4>Whole boards</h4><p class="hint">Other ways to fill the museum with the rest of the build kept, compared with this build's board. Ones that come out the same are shown once.</p><div class="tw"><table class="altt"><tr><th>Board</th><th>Goal</th>${ks.map((k) => `<th>${esc(k)}</th>`).join("")}<th></th></tr>${BOARDS.map((b, i) => { const base = b.lab === "This build's board"; return `<tr><td><b>${esc(b.lab)}</b>${b.note && !base ? `<br><small class="hint">${esc(b.note)}</small>` : ""}${alsoTxt(b)}</td><td>${base ? "" : pctTxt(pct(b.v, v0))}</td>${ks.map((k) => `<td>${fv(k, b.t[k])}</td>`).join("")}<td>${base ? "" : `<button type="button" class="btn sm" data-board="${i}">Use</button>`}</td></tr>`; }).join("")}</table></div>`;
  L.boards = BOARDS;
  // single displays
  const sw = A.museumSwaps(st, c, sf, 4);
  const mrow = (a) => { const m = MINB[a.m]; const sec = m && m.mu ? m.mu.b.map(([s, v]) => `${s} +${fmt(v, 2)}`).join(", ") : ""; return `<tr><td>${a.m === "Any" ? (a.u && a.u !== "None" ? "Any " + esc(a.r) : "Empty") : esc(a.m)}${a.u && a.u !== "None" ? ` <small>(${esc(a.u)})</small>` : ""} ${a.m !== "Any" ? statusTag("min", a.m) : ""}${a.tie ? ' <span class="tg">tied</span>' : ""}</td><td class="${a.d > 1e-9 ? "pos" : a.d < -1e-9 ? "neg" : ""}">${pctTxt((Math.exp(a.d) - 1) * 100)}</td><td><small>${esc(sec)}</small></td><td>${m ? fmt(maxKg(m), 1) + " kg" : ""}</td><td>${m ? esc(m.r) : ""}</td><td>${a.m !== "Any" || (a.u && a.u !== "None") ? `<button type="button" class="btn sm" data-swap="${esc(JSON.stringify([a.r, a.i, a.m, a.u]))}">Swap</button>` : ""}</td></tr>`; };
  const slotsHTML = `<h4>Single displays</h4><p class="hint">Each display's best replacements with the rest of the board kept. Tied ones give the same boost for this goal: pick by weight, what you have, or the other stats. Swapping works the suggestions out again.</p>${sw.slots.filter((s) => s.alts.length).map((s) => `<div class="altp"><h4>${esc(s.r)} ${s.i + 1}: <span class="hint">${s.cur.m === "Any" && !(s.cur.u && s.cur.u !== "None") ? "Empty" : (s.cur.m === "Any" ? "Any " + esc(s.r) : esc(s.cur.m)) + (s.cur.u && s.cur.u !== "None" ? ` (${esc(s.cur.u)})` : "")}</span></h4><div class="tw"><table class="altt"><tr><th>Instead</th><th>Goal</th><th>Its boost</th><th>Full boost at</th><th>Rarity</th><th></th></tr>${s.alts.map((a) => mrow(Object.assign({ r: s.r, i: s.i }, a))).join("")}</table></div></div>`).join("")}`;
  $("mus").innerHTML = boardsHTML + slotsHTML;
}
document.addEventListener("toggle", async (e) => {
  if (!LAST) return;
  if (e.target.id === "altBox" && e.target.open) { $("alts").innerHTML = '<p class="hint">Working out…</p>'; await new Promise((r) => setTimeout(r, 10)); $("alts").innerHTML = altsHTML(); }
  if (e.target.id === "musBox" && e.target.open) musHTML();
}, true);
document.addEventListener("click", async (e) => {
  if (!LAST) return;
  const L = LAST;
  const sc = e.target.closest("[data-showcol]"); if (sc && LAST) { const k = sc.dataset.showcol; S[k] = S[k] === false; save(); showRes(); return; }
  const sl = e.target.closest("[data-sel]");
  if (sl) { L.sel = sl.dataset.sel; showRes(); return; }
  const bd = e.target.closest("[data-board]");
  if (bd) { curBuild().museumBoard = clone(L.boards[+bd.dataset.board].board); curBuild().mus = "custom"; showRes(); $("musBox").open = true; ptToast("Board swapped in"); return; }
  const sw = e.target.closest("[data-swap]");
  if (sw) { const [r, i, m, u] = JSON.parse(sw.dataset.swap); const st = curBuild(); st.museumBoard = clone(st.museumBoard || {}); st.museumBoard[r] = (st.museumBoard[r] || []).slice(); st.museumBoard[r][i] = { m, u }; st.mus = "custom"; showRes(); $("musBox").open = true; ptToast(`${m === "Any" ? `Any ${r} (${u})` : m} in ${r} ${i + 1}`); return; }
  const sh = e.target.closest("[data-shot]");
  if (sh) { sh.disabled = true; try { await saveShot(sh.dataset.shot); } finally { sh.disabled = false; } return; }
  const ub = e.target.closest("[data-usebuild]");
  if (ub) { const st = ub.dataset.usebuild === "B" ? L.B.st : curBuild(); previewUse(st, ub.dataset.usebuild === "B" ? "both" : "always"); return; }
  if (e.target.closest("#useApply")) { const st = L.pending; L.A.use(st.st, { museum: true, runes: true, buffs: buffSet(st.scn) }); const t = L.A.totals(), t2 = L.A.evalBuild(st.st, curCfg(), st.scn === "both" ? buffSet("both").b : null, st.scn === "both" ? { n: buffSet("both").n, pots: buffSet("both").pots, cons: buffSet("both").cons } : null); const ok = ["Luck", "Capacity", "Dig Strength"].every((k) => Math.abs((t[k] || 0) - (t2[k] || 0)) < 1e-6 * Math.max(1, Math.abs(t2[k] || 0))); ptToast(ok ? "Loaded into My setup: same stats as shown here" : "Loaded into My setup"); $("usePrev").innerHTML = ""; return; }
  if (e.target.closest("#useSheet") || e.target.closest("#toSheet")) { const st = e.target.closest("#useSheet") ? L.pending.st : curBuild(); try { PW.ptCallTool("builds", "ptAddBuildText", sheetText(st)); ptToast("Saved to Build sheets"); } catch (err) { ptToast("Couldn't reach Build sheets"); } $("usePrev").innerHTML = ""; return; }
  if (e.target.closest("#useCancel")) { $("usePrev").innerHTML = ""; return; }
  if (e.target.closest("#toPlanner")) { const bd = curBuild().museumBoard || {}; try { PW.ptSaveLoadout("Build advisor", bd); PW.ptSendMuseum("planner", bd, "Build advisor"); ptToast("Opened in Museum planner (also saved as “Build advisor”)"); } catch (err) { ptToast("Couldn't reach Museum planner"); } return; }
  if (e.target.closest("#toCheck")) { const st = curBuild(); const need = Object.values(st.slots || {}).filter((x) => x && x.n && !owns(x.n)); if (!need.length) { ptToast("Nothing to craft: you own every piece"); return; } try { need.forEach((x) => PW.ptCallTool("checklist", "addGoal", x.n, x.l === "6" ? 2 : 1)); PW.show("bestbuild"); ptToast(`Added ${need.length} piece${need.length > 1 ? "s" : ""} to What to craft`); } catch (err) { ptToast("Couldn't reach What to craft"); } return; }
});
// ---- a picture of one build, to share: what it's for, its stats, every part, its runes and how to run it ----
// (only that build: nothing about what you own or wear now). The name is taken when the search runs, not from the form as it is now.
function shotName(fns) {
  const g = GOALS.find((x) => x[0] === S.goal), dr = S.goal === "dredge";
  if (S.goal === "modifier") return { title: huntLab().replace(/^./, (c) => c.toUpperCase()) + " hunting build", sub: [fns.m && fns.m.n, fns.Z && !fns.useBest && highestArea(fns) === null && "in " + fns.Z].filter(Boolean).join(" "), pk: pickedSet(), set: buffSet("both"), some: someNames(), state: Object.fromEntries(buffRows().map((r) => [r.k, bState(r.k)])) };
  const sub = dr ? (fns.DR || []).map((d) => `${fmt(d.c, 0)}× ${d.m.n}`).join(", ") : [fns.m && fns.m.n, fns.Z && !fns.useBest && highestArea(fns) === null && "in " + fns.Z].filter(Boolean).join(" ");
  return { title: (g ? g[1] : "Best") + (dr ? (S.drMode === "capped" ? ", capped" : ", uncapped") : "") + " build", sub, pk: pickedSet(), set: buffSet("both"), some: someNames(), state: Object.fromEntries(buffRows().map((r) => [r.k, bState(r.k)])) };
}
// the stats a picture can show, in its order: [name, shown unless you change it]. S.shotSt keeps your own picks, for every build
const SHOT_MAIN = ["Luck", "Capacity", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed", "Size Boost", "Modifier Boost", "Sell Boost"];
const SHOT_DIGS = "Digs and shakes per pan", SHOT_PPM = "Pans per minute", SHOT_GOAL = "Goal score";
const shotList = () => { const ex = extraStats(); return [[SHOT_GOAL, true]].concat(ex.map((k) => [k, true]), SHOT_MAIN.map((k) => [k, true]), ["Walk Speed", "Inventory Size", "Toughness", "Jump Power"].filter((k) => !ex.includes(k)).map((k) => [k, false]), [[SHOT_DIGS, true], [SHOT_PPM, true]]); };
const shotShows = ([k, def]) => { const v = (S.shotSt || {})[k]; return v == null ? def : v; };
let shotPickOpen = false;
const shotPickHTML = () => `<span class="lab">Stats in the picture</span>${shotList().map((x) => `<button type="button" class="chip" data-shotst="${esc(x[0])}" aria-pressed="${shotShows(x)}">${esc(x[0])}</button>`).join("")}${shotList().some((x) => shotShows(x) !== x[1]) ? '<button type="button" class="lnk" data-shotreset>Reset</button>' : ""}`;
const drawShotPick = () => { const b = $("shotPick"); if (b) { b.hidden = !shotPickOpen; b.innerHTML = shotPickHTML(); } document.querySelectorAll("[data-shotpick]").forEach((x) => x.setAttribute("aria-expanded", String(shotPickOpen))); };
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-shotpick]")) { shotPickOpen = !shotPickOpen; drawShotPick(); return; }
  const r = e.target.closest("[data-shotreset]"), c = e.target.closest("[data-shotst]");
  if (!r && !c) return;
  if (r) delete S.shotSt;
  else { const k = c.dataset.shotst, x = shotList().find((y) => y[0] === k), v = !shotShows(x); S.shotSt = Object.assign({}, S.shotSt, { [k]: v }); if (v === x[1]) delete S.shotSt[k]; }
  save(); drawShotPick();
  // the chips were drawn again: keep the keyboard where it was
  const f = c ? [...document.querySelectorAll("[data-shotst]")].find((b) => b.dataset.shotst === c.dataset.shotst) : document.querySelector("[data-shotst]"); if (f) f.focus({ preventScroll: true });
});
function shotHTML(st, c, both) {
  const L = LAST, fns = L.fns, n = numbers(L.A, st, c, fns, both);
  const tile = (k, v, cls) => `<div${cls ? ` class="${cls}"` : ""}><span class="lab"${statKey(k) ? ` style="color:${statVar(k)}"` : ""}>${esc(k)}</span><b>${v}</b></div>`;
  const tiles = shotList().filter(shotShows).map(([k]) => (k === SHOT_GOAL ? tile(fns.g.lab, fns.g.fmt(n.v), "main") : k === SHOT_DIGS ? tile(k, `${digsTxt(n.digs)} / ${n.shakes}`) : k === SHOT_PPM ? tile(k, fmt(n.perMin, 2)) : tile(k, fv(k, n.t[k]))));
  const runes = st.advRunes || st.runes || [];
  return `${tiles.length ? `<div class="shstats">${tiles.join("")}</div>` : ""}
    ${ptBuildCards(st, L.cw, { skip: false, rings: c.ringSlots, stats: usefulOf() })}
    ${runes.length ? `<h3 class="sec">Runes</h3><div class="shrunes">${runes.map((r) => `<span>${ptBkPic(ptBkIC("Rune", r), r)}${esc(r)}</span>`).join("")}</div>` : ""}
    ${shotCons(st, c, both)}
    ${checklistHTML(st, c, true)}`;
}
// the consumables and boosts a build's numbers count on. Ones the advisor picked are only listed when they help the goal
function shotCons(st, c, both) {
  const L = LAST, SH = L.shot, bs = both ? SH.set : { b: st.b || {}, n: st.n || {}, pots: st.pots || [], cons: st.cons || [] };
  const picked = new Set(), PK = SH.pk;
  PK.b.forEach((k) => picked.add((BUFF_B.find((x) => x[0] === k) || [])[1])); PK.pots.concat(PK.cons).forEach((n) => picked.add(n));
  const helps = new Set(picked.size ? consGains(L.A, st, c, L.fns, PK).map((u) => u.n) : []);
  const fxOf = Object.fromEntries(potList().concat(CONSL.map((x) => [x.n, x.fx])));
  const all = BUFF_B.filter(([k]) => (k === "friendTotem" ? bs.n && bs.n.friendTotem >= 0 : bs.b[k])).map(([k, n, fx]) => ({ k, n, fx }))
    .concat(bs.pots.map((n) => ({ k: "pot:" + n, n, fx: fxOf[n] })), bs.cons.map((n) => ({ k: "cons:" + n, n, fx: fxOf[n] })));
  const use = (x) => !picked.has(x.n) || SH.state[x.k] === "always" || (both && SH.state[x.k] === "some") || helps.has(x.n);
  const on = all.filter(use), idle = all.filter((x) => !use(x)).map((x) => x.n);
  // stat names start with a capital and take their colour; in "Dig and Shake Strength" Dig does too
  const ttl = (w) => w.replace(/\b[a-z]/g, (c) => c.toUpperCase()), col = (k, w) => `<span style="color:${statVar(k)}">${w}</span>`;
  const fxT = (t) => esc(String(t).replace(/ *\([^()]*\)$/, "")).replace(/\b(dig|shake) (and|&amp;) (dig|shake) (strength|speed)\b|\b(luck|capacity|(?:size|sell|modifier) boost|(?:dig|shake) (?:strength|speed)|walk ?speed|jump power|inventory size)\b/gi, (w, a, and, b, k) => (a ? `${col(a + " " + k, ttl(a))} ${and} ${col(b + " " + k, ttl(b + " " + k))}` : col(w, ttl(w))));
  const item = (x) => { const ic = ptBkIC("Consumable", x.n); return `<div>${ic ? `<img src="${ic}" alt="">` : '<span class="noimg" aria-hidden="true"></span>'}<span><b>${esc(x.n)}</b>${x.fx ? `<small>${fxT(x.fx)}</small>` : ""}</span></div>`; };
  const some = !both && L.some ? SH.some : [];
  return `<h3 class="sec">Consumables and boosts</h3>${on.length ? `<div class="shcons">${on.map(item).join("")}</div>` : '<p class="hint">None: these numbers are without potions, totems or events.</p>'}${idle.length ? `<p class="hint">Also counted in the stats, but no help for this goal: ${esc(idle.join(", "))}</p>` : ""}${some.length ? `<p class="hint">Not in these numbers, but use when you have them: ${esc(some.join(", "))}</p>` : ""}`;
}
async function saveShot(which) {
  const L = LAST, B = which === "B";
  const box = document.createElement("section");
  box.className = "card shot";
  box.innerHTML = shotHTML(B ? L.B.st : curBuild(), B ? L.cB : curCfg(), B);
  // stat names on museum minerals take their stat colour
  box.querySelectorAll(".pt-mls .pt-ml").forEach((x) => { const t = x.firstChild, k = t && t.nodeType === 3 ? t.textContent.trim() : ""; if (!statKey(k)) return; const s = document.createElement("span"); s.style.color = statVar(k); s.textContent = k; t.replaceWith(s, " "); });
  await ptExportSave(L.shot.title, { els: box, subtitle: L.shot.sub });
}
// what loading changes in My setup, before it does
function previewUse(st, scn) {
  const L = LAST, now = L.nowSt;
  const ch = diffParts(now, st).map((p) => p.txt()).slice(0, 30);
  const bs = buffSet(scn), on = buffRows().filter((r) => (r.k.startsWith("pot:") ? bs.pots.includes(r.n) : r.k.startsWith("cons:") ? bs.cons.includes(r.n) : r.k === "friendTotem" ? bs.n.friendTotem >= 0 : bs.b[r.k])).map((r) => r.n);
  L.pending = { st, scn };
  $("usePrev").innerHTML = `<div class="advprev"><b>Loading changes My setup:</b><ul>${ch.map((x) => `<li>${esc(x)}</li>`).join("") || "<li>Nothing in the gear</li>"}<li>Boosts set to: ${esc(on.join(", ") || "none")}</li></ul><div class="acts"><button type="button" class="btn pri" id="useApply">Apply to My setup</button><button type="button" class="btn" id="useSheet">Save as a build sheet instead</button><button type="button" class="btn" id="useCancel">Cancel</button></div></div>`;
  $("usePrev").scrollIntoView({ block: "nearest" });
}
function sheetText(st) {
  const L = LAST;
  let txt = L.cw.ptBuildTextOf(st);
  const g = GOALS.find((x) => x[0] === S.goal);
  return txt.replace(/^(Title:[^\n]*\n)/, `$1Subtitle: Build advisor: ${g ? g[1] : ""}${L.fns.m ? ", " + L.fns.m.n : ""}${L.fns.Z && !L.fns.useBest && L.highest == null ? " in " + L.fns.Z : ""}\n`);
}
// the "Don't have" list: shown under the build, each one can be taken off again
function unownBar() {
  const u = S.unown || [];
  if (!u.length) return LAST && LAST.sel === "owned" ? '<p class="hint">Something here you don\'t actually have? Press <b>Don\'t have</b> on it and the next best build you own is found.</p>' : "";
  return `<div class="skipbar"><span class="lab">Don't have</span>${u.map((x) => `<button type="button" class="chip" data-reown="${esc(x)}" title="I have it after all">${esc(x.slice(x.indexOf("|") + 1))} ×</button>`).join("")}<button type="button" class="lnk" data-reown="*">Clear</button></div>`;
}
document.addEventListener("click", (e) => {
  const u = e.target.closest("[data-bunown]");
  if (u) { e.preventDefault(); e.stopPropagation(); S.unown = [...new Set((S.unown || []).concat([u.dataset.bunown]))]; save(); if (LAST) LAST.keepSel = "owned"; $("run").click(); return; }
  const r = e.target.closest("[data-reown]");
  if (r) { S.unown = r.dataset.reown === "*" ? [] : (S.unown || []).filter((x) => x !== r.dataset.reown); save(); if (LAST) LAST.keepSel = LAST.sel; $("run").click(); }
}, true);
// a skipped part reruns the search
const drawSkips = () => { const b = $("skipBar"); if (b) b.innerHTML = ptSkipBar(); };
drawSkips();
document.addEventListener("pt-skips", (e) => { drawSkips(); drawForm(); if (e.detail && e.detail.rerun && LAST && !$("run").disabled) $("run").click(); });

// the picked consumables that help: the goal with each one taken off, best first
function consGains(A, st, c, fns, PK = pickedSet()) {
  const v0 = fns.g.val(A.evalBuild(st, c), st), out = [];
  if (!(v0 > 0)) return out;
  const test = (n, mod) => { const s2 = JSON.parse(JSON.stringify(st)); mod(s2); const v = fns.g.val(A.evalBuild(s2, c), s2); const g = v0 / Math.max(1e-300, v) - 1; if (g > 0.001) out.push({ n, g }); };
  PK.b.forEach((k) => test((BUFF_B.find((x) => x[0] === k) || [])[1], (s2) => { s2.b = Object.assign({}, s2.b, { [k]: false }); }));
  PK.pots.forEach((p) => test(p, (s2) => { s2.pots = (s2.pots || []).filter((x) => x !== p); }));
  PK.cons.forEach((p) => test(p, (s2) => { s2.cons = (s2.cons || []).filter((x) => x !== p); }));
  return out.sort((a, b) => b.g - a.g);
}

document.addEventListener("click", (e) => { if (e.target.closest("[data-towhy]")) { const w = $("whyBox"); if (w) w.scrollIntoView({ block: "start", behavior: "smooth" }); } });
