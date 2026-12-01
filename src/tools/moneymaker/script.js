// ---- Money maker: the best farming build and the best selling build, no settings to weigh ----
const $ = (id) => document.getElementById(id);
const PW = window.parent;
const lg = (v) => Math.log(Math.max(1e-300, v));
%%MONEYMODEL%%
let S = { mine: false, boosts: false, mode: "two" };
try { Object.assign(S, JSON.parse(localStorage.getItem("pt-moneymaker") || "{}")); } catch (e) {}
const save = () => { try { localStorage.setItem("pt-moneymaker", JSON.stringify(S)); } catch (e) {} };
// one build that farms and sells (auto-sell), or a farming build plus a selling build to swap into
const drawMode = () => ($("mode").innerHTML = [["two", "Two builds: farm, then swap to sell"], ["one", "One build: farm and sell (auto-sell)"]].map(([k, l]) => `<button type="button" class="chip" data-mode="${k}" aria-pressed="${S.mode === k}">${l}</button>`).join(""));
drawMode();
document.addEventListener("click", (e) => { const b = e.target.closest("[data-mode]"); if (b) { S.mode = b.dataset.mode; save(); drawMode(); } });
["mine", "boosts"].forEach((k) => { $(k).checked = !!S[k]; $(k).addEventListener("change", () => { S[k] = $(k).checked; save(); }); });
const REG = ptRegions();
// every zone you can farm (never the Pharaoh's Tomb); with "Only what I have", only up to your furthest area
function zones() {
  const prog = ptInv.prog(), top = prog.top || REG[0], ti = REG.indexOf(top);
  return Object.keys(LOC).filter((z) => fullList(z).length && (LOC[z].length > 1 || baseLoc(z) !== z) && !isTomb(z)).map((z) => {
    const l = LOCS.find((x) => x.n === z || x.n === baseLoc(z));
    return { z, rg: l ? l.rg : "", t: toughOf(z), mx: fullList(z).map((y) => ({ m: y.m, f: effFn(z, y.m) })).filter((y) => y.f) };
  }).filter((x) => !S.mine || !x.rg || REG.indexOf(x.rg) <= ti);
}
// one mineral's average value before Sell Boost, in the richest zone the shovel can dig
function model() {
  const ZS = zones(), C = {};
  const mixVal = (x, L) => { let tot = 0, val = 0; x.mx.forEach((y) => { const p = y.f(L); tot += p; val += p * price(y.m) * (y.m.bw || 0); }); return tot > 0 ? (val / tot) * zoneSize(x.z) : 0; };
  const zoneFor = (t) => {
    const L = Math.max(1, t.Luck), tough = +t.Toughness || 0, key = Math.round(Math.log(L) * 40) + "|" + tough;
    if (C[key]) return C[key];
    let b = { z: "", v: 0 };
    ZS.forEach((x) => { if (x.t > tough) return; const v = mixVal(x, L); if (v > b.v) b = { z: x.z, v }; });
    return (C[key] = b);
  };
  // money per pan = minerals per pan × the zone's average money per mineral × average size increase × average modifier increase
  const parts = (t) => {
    const zb = zoneFor(t);
    return { n: panItems(t.Capacity), zone: zb.z, base: zb.v / Math.max(1e-9, zoneSize(zb.z || "")), zf: zoneSize(zb.z || ""), size: (1 + t["Size Boost"] / 100) * wt(t.Capacity).mean, mod: modVal(t["Modifier Boost"], t.Luck, false) };
  };
  const perMineral = (t) => { const p = parts(t); return p.base * p.zf * p.size * p.mod; };
  const perMin = (t) => (panItems(t.Capacity) * 60) / panTime(t);
  return { zoneFor, parts, perMineral, perMin, farm: (t) => perMineral(t) * panItems(t.Capacity) };
}
const own = (n) => ptInv.status("item", n) === "own";
function cfg(cw, extra) {
  const all = !S.mine;
  const noBoosts = { b: { luckTotem: false, strTotem: false, lumTotem: false, daily: false, dailyStr: false, meteor: false, weather: false }, n: { friendTotem: -1 }, pots: [], cons: [] };
  return Object.assign({
    buffs: S.boosts ? null : noBoosts, perfect: true, streak: true, sun: true, nomad: true, trkMax: false, night: false,
    avail: all ? (n) => ptInv.status("item", n) !== "skip" : (n) => own(n) || (P.equip.some((e) => e.n === n && !e.ev && (!ptNeedsBp(e) || ptInv.bp(n) === true))),
    availEn: all ? (n) => ptInv.status("en", n) !== "skip" : (n) => ptInv.status("en", n) === "own",
    canNew: all ? null : (n) => P.equip.some((e) => e.n === n && !e.ev && (!ptNeedsBp(e) || ptInv.bp(n) === true)),
    reforge: true, muts: ["None", "Silver", "Gold", "Diamond", "Granite", "Overclocked", "Sunforged", "Prismatic"],
    ringSlots: all ? 8 : +ptInv.prog().rings || 8, runeSlots: all ? 5 : +ptInv.prog().runes || 0,
    runes: ((P.x2 || {}).runes || []).map((r) => r.n).filter((r) => all || own(r)),
    museum: true, musAvail: all ? null : (n) => ptInv.status("min", n) === "own",
    reqs: [], skip: ptSkipSet(), restarts: 6,
  }, extra || {});
}
const fv = (k, v) => (!isFinite(v) ? "-" : /Boost|Speed/.test(k) ? fmt(v, 0) + "%" : fmt(v, v < 10 ? 2 : 0));
const money = (v) => "$" + fmt(v, 0);
let LAST = null;
$("run").onclick = async () => {
  const btn = $("run"); btn.disabled = true;
  const prog = (lab) => (i, n) => ($("prog").textContent = `${lab}… ${i + 1} of ${n}`);
  $("prog").textContent = "Loading My setup…";
  let cw = null;
  try { cw = await PW.ptCalcWin(); } catch (e) {}
  if (!cw || !cw.ptAdv) { btn.disabled = false; $("prog").textContent = ""; ptToast("Couldn't load My setup"); return; }
  const A = cw.ptAdv, M = model();
  // 1. farming: most money per pan before selling (Sell Boost only counts when you sell, so it isn't counted here)
  const cF = cfg(cw, { useful: ["Luck", "Capacity", "Size Boost", "Modifier Boost", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed", "Toughness"], musUseful: ["Luck", "Capacity", "Size Boost", "Modifier Boost", "Dig Strength", "Shake Strength"] });
  const one = S.mode === "one";
  if (one) { cF.useful = cF.useful.concat(["Sell Boost"]); cF.musUseful = cF.musUseful.concat(["Sell Boost"]); }
  // one build: Sell Boost counts too, since it sells as it goes
  const F = await A.search(cF, one ? (t) => lg(M.farm(t) * (1 + t["Sell Boost"] / 100)) : (t) => lg(M.farm(t)), prog(one ? "Build" : "Farming build"));
  if (one) { const tF = A.evalBuild(F.st, cF); btn.disabled = false; $("prog").textContent = ""; LAST = { A, cw, F: F.st, SL: F.st, tF, tS: tF, M, cF, cS: cF, one: true }; show(); $("resCard").scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  // 2. selling: the same pan, shovel and museum, equipment, trinket and runes swapped for the most Sell Boost.
  // A farming build that also has some Sell Boost can come out ahead once the swap is counted, so the best one-build
  // result is tried as the farming build too, and whichever pair makes the most per pan wins.
  const cO = Object.assign({}, cF, { useful: cF.useful.concat(["Sell Boost"]), musUseful: cF.musUseful.concat(["Sell Boost"]) });
  const F1 = await A.search(cO, (t) => lg(M.farm(t) * (1 + t["Sell Boost"] / 100)), prog("Farming build, second try"));
  let best = null;
  for (const [i, Fx] of [F, F1].entries()) {
    const cS = cfg(cw, { lock: { pan: true, shovel: true, museum: true, slots: {} }, startSt: Fx.st, useful: ["Sell Boost"], musUseful: ["Sell Boost"] });
    const SLx = await A.search(cS, (t) => lg(1 + t["Sell Boost"] / 100), prog("Selling build" + (i ? ", second try" : "")));
    const tF = A.evalBuild(Fx.st, cF), tS = A.evalBuild(SLx.st, cS);
    const v = M.farm(tF) * (1 + tS["Sell Boost"] / 100);
    if (!best || v > best.v) best = { v, F: Fx, SL: SLx, tF, tS, cS };
  }
  const SL = best.SL, tF = best.tF, tS = best.tS, cS = best.cS;
  F.st = best.F.st;
  btn.disabled = false; $("prog").textContent = "";
  LAST = { A, cw, F: F.st, SL: SL.st, tF, tS, M, cF, cS, one: false };
  show();
  $("resCard").scrollIntoView({ behavior: "smooth", block: "start" });
};
function show() {
  $("resCard").hidden = false;
  const L = LAST, M = L.M, tF = L.tF, tS = L.tS;
  const p = M.parts(tF), pm = M.perMin(tF);
  const sellF = 1 + tF["Sell Boost"] / 100, sellS = 1 + tS["Sell Boost"] / 100;
  const perPan = p.n * p.base * p.zf * p.size * p.mod * sellS;
  const K = ["Luck", "Capacity", "Size Boost", "Modifier Boost", "Sell Boost", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed", "Toughness"];
  $("res").innerHTML = `<div class="sum">
      <div><span class="lab">Money per pan</span><b>${money(perPan)}</b><span class="hint">on average${L.one ? "" : ", sold with the selling build"}</span></div>
      <div><span class="lab">Farm in</span><b>${esc(p.zone || "-")}</b><span class="hint">richest zone this shovel can dig</span></div>
      <div><span class="lab">Money per hour</span><b>${money(perPan * (pm / Math.max(1e-9, p.n)) * 60)}</b><span class="hint">${fmt(pm / Math.max(1e-9, p.n), 1)} pans a minute</span></div>
    </div>
    <div class="mmf"><span><b>${fmt(p.n, 1)}</b><small>minerals per pan</small></span><i>×</i><span><b>${money(p.base)}</b><small>average money per mineral in the zone</small></span><i>×</i><span><b>×${fmt(p.zf * p.size, 2)}</b><small>average size increase (Size Boost, zone, roll spread)</small></span><i>×</i><span><b>×${fmt(p.mod, 2)}</b><small>average modifier increase</small></span><i>×</i><span><b>×${fmt(sellS, 2)}</b><small>Sell Boost${L.one ? "" : " (selling build)"}</small></span><i>=</i><span><b>${money(perPan)}</b><small>per pan</small></span></div>
    ${L.one ? `<div class="tw"><table class="mmt"><thead><tr><th></th><th>Build</th></tr></thead><tbody>${K.map((k) => `<tr><th>${esc(k)}</th><td>${fv(k, tF[k])}</td></tr>`).join("")}</tbody></table></div>
    <h2>Your build</h2>
    <p class="hint">Farms and sells with the same gear, for auto-sell.</p>
    ${ptBuildCards(L.F, L.cw, { skip: true })}
    <div class="acts"><button type="button" class="btn pri" data-use="F">Load into My setup</button><button type="button" class="btn" data-sheet="F">Save as build sheet</button></div>` : `<p class="hint">Swapping to the selling build before you sell takes Sell Boost from ${fmt(tF["Sell Boost"], 0)}% to ${fmt(tS["Sell Boost"], 0)}%, ${sellF > 0 ? "×" + fmt(sellS / sellF, 2) : ""} on every sale.</p>
    <div class="tw"><table class="mmt"><thead><tr><th></th><th>Farming build</th><th>Selling build</th></tr></thead><tbody>${K.map((k) => `<tr><th>${esc(k)}</th><td>${fv(k, tF[k])}</td><td>${fv(k, tS[k])}</td></tr>`).join("")}</tbody></table></div>
    <h2>Farming build</h2>
    ${ptBuildCards(L.F, L.cw, { skip: true })}
    <div class="acts"><button type="button" class="btn pri" data-use="F">Load into My setup</button><button type="button" class="btn" data-sheet="F">Save as build sheet</button></div>
    <h2>Selling build</h2>
    <p class="hint">Same pan, shovel and museum. Swap these in just before you sell.</p>
    ${ptBuildCards(L.SL, L.cw, { skip: true })}
    <div class="acts"><button type="button" class="btn pri" data-use="S">Load into My setup</button><button type="button" class="btn" data-sheet="S">Save as build sheet</button></div>`}
    <details class="advd"><summary><b>What this assumes</b></summary><ul class="bfas">
      <li>${S.mine ? "Only what you marked in What I have, plus what's in My setup" : "Anything in the game: every piece at 6★ with a 100% roll and its best mutation"}</li>
      <li>${S.boosts ? "Your boosts from My setup" : "No totems, potions, relics or events"}; perfect digs with a full streak; daytime</li>
      <li>Every zone except the Pharaoh's Tomb${S.mine ? ", up to your furthest area" : ""}; travel time isn't counted</li>
      <li>One mineral's value: the zone's mix at your luck × price × average size (Size Boost, zone factor and the capacity's roll spread, top roll 15.5) × the average modifier increase (from the measured modifier model)</li>
      <li>Estimates from the toolkit's fitted formulas, so good for comparing builds, not an exact payout</li>
    </ul></details>`;
}
document.addEventListener("click", (e) => {
  if (!LAST) return;
  const u = e.target.closest("[data-use]");
  if (u) { const st = u.dataset.use === "F" ? LAST.F : LAST.SL; LAST.A.use(st, { museum: true, runes: true, buffs: S.boosts ? null : LAST.cF.buffs }); ptToast("Loaded into My setup"); return; }
  const sh = e.target.closest("[data-sheet]");
  if (sh) { const st = sh.dataset.sheet === "F" ? LAST.F : LAST.SL; const txt = LAST.cw.ptBuildTextOf(st).replace(/^(Title:[^\n]*\n)/, `$1Subtitle: Money maker: ${sh.dataset.sheet === "F" ? "farming" : "selling"} build\n`); try { PW.ptCallTool("builds", "ptAddBuildText", txt); ptToast("Saved to Build sheets"); } catch (err) { ptToast("Couldn't reach Build sheets"); } }
});
const drawSkips = () => {};
document.addEventListener("pt-skips", (e) => { if (e.detail && e.detail.rerun && LAST && !$("run").disabled) $("run").click(); });
