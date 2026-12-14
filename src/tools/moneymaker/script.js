// ---- Money maker: the best farming build and the best selling build, no settings to weigh ----
const $ = (id) => document.getElementById(id);
const PW = window.parent;
const lg = (v) => Math.log(Math.max(1e-300, v));
%%MONEYMODEL%%
let S = { mine: false, streak: false, tap: true, boostMode: "none", picks: {}, mode: "two" };
let NEW = true; // first visit: nothing saved yet
try { const v = localStorage.getItem("pt-moneymaker"); NEW = !v; Object.assign(S, JSON.parse(v || "{}")); } catch (e) {}
// area: "my" is the area shared with the Build advisor, "all" the whole game, "" not picked yet
if (S.area === undefined) S.area = !NEW && !S.mine ? "all" : ptLastIdx() >= 0 ? "my" : "";
const save = () => { try { localStorage.setItem("pt-moneymaker", JSON.stringify(S)); } catch (e) {} };
// one build that farms and sells (auto-sell), or a farming build plus a selling build to swap into
const drawMode = () => ($("mode").innerHTML = [["two", "Two builds: farm, then swap to sell"], ["one", "One build: farm and sell (auto-sell)"]].map(([k, l]) => `<button type="button" class="chip" data-mode="${k}" aria-pressed="${S.mode === k}">${l}</button>`).join(""));
drawMode();
document.addEventListener("click", (e) => { const b = e.target.closest("[data-mode]"); if (b) { S.mode = b.dataset.mode; save(); drawMode(); } });
["mine", "tap", "streak"].forEach((k) => { $(k).checked = !!S[k]; $(k).addEventListener("change", () => { S[k] = $(k).checked; save(); }); });
function drawArea() {
  const i = ptLastIdx();
  if (S.area === "my" && i < 0) S.area = "";
  const v = S.area === "my" ? ptAreas()[i] : S.area;
  $("area").innerHTML = (S.area === "" ? '<option value="">Pick your area</option>' : "") + ptAreas().map((r) => `<option${r === v ? " selected" : ""}>${esc(r)}</option>`).join("") + `<option value="all"${v === "all" ? " selected" : ""}>Everything in the game</option>`;
  $("areaTxt").textContent = S.area === "my" ? "Only gear, minerals and zones up to there. Shared with the Build advisor." : S.area === "all" ? "Any gear in the game, even if you can't get it yet." : "The build only uses gear you can get up to there.";
}
drawArea();
$("area").addEventListener("change", () => { const v = $("area").value; if (!v) return; S.area = v === "all" ? "all" : "my"; save(); if (v !== "all") ptInv.setProg({ top: v }); drawArea(); });
const drawRings = () => ($("rings").innerHTML = ptInv.ringOpts());
drawRings();
$("rings").addEventListener("change", () => ptInv.setProg({ rings: +$("rings").value }));
window.ptInvChanged = () => { drawRings(); drawMine(); drawArea(); };
// ---- boosts and events: anything that adds money ----
const X2 = P.x2 || {};
const EXTRAS = [
  ["Totems", [["b:luckTotem", "Luck Totem", "+1× Luck"], ["b:strTotem", "Strength Totem", "+1× Dig and Shake Strength"], ["b:lumTotem", "Luminant Totem", "+0.5× Capacity, +50% Dig and Shake Speed"], ["n:friendTotem", "Friendship Totem", "Luck from players nearby"]]],
  ["Events and time", [["b:meteor", "Meteor Shower", "×2 Luck"], ["b:weather", "Weather event", "×1.5 Luck"], ["x:eruption", "Volcanic Eruption", "×1.5 size and minerals in its zones"], ["x:night", "Night", "Night Luck and the Lunar modifier"]]],
  ["Held items", [["x:mag", "Solar Magnifier", "×1.5 weight"]]],
  ["Daily", [["b:daily", "Daily login luck", "2× Luck"], ["b:dailyStr", "Daily login strength", "2× Dig Strength"]]],
  ["Potions", (X2.potions || []).map((p) => ["pot:" + p.n, p.n, p.fx])],
  ["Relics", []],
];
// potions bought with money ($), ticked all at once
const MONEY_POTS = (X2.potions || []).filter(ptMoneyPot).map((p) => p.n);
const on = (k) => S.boostMode === "pick" && !!S.picks[k];
function drawBoosts() {
  $("bmode").innerHTML = [["none", "None"], ["pick", "Pick them"], ["mine", "As in My setup"]].map(([k, l]) => `<button type="button" class="chip" data-bm="${k}" aria-pressed="${S.boostMode === k}">${l}</button>`).join("");
  $("bpick").hidden = S.boostMode !== "pick";
  $("bpick").innerHTML = EXTRAS.filter(([, l]) => l.length).map(([g, l]) => `<div class="bg"><span class="lab">${esc(g)}${g === "Potions" ? ` <label class="ck mpall"><input type="checkbox" data-mpall${MONEY_POTS.every((n) => S.picks["pot:" + n]) ? " checked" : ""}> All money potions <small>(${MONEY_POTS.length} bought with $ from an Alchemist)</small></label>` : ""}</span><div class="bgl">${l.map(([k, n, fx]) => `<label class="ck"><input type="checkbox" data-pk="${esc(k)}"${S.picks[k] ? " checked" : ""}> <span><b>${window.ptIc ? ptIc(n, "Consumable") : ""}${esc(n)}</b><small>${esc(fx)}</small></span></label>`).join("")}</div></div>`).join("");
  const n = Object.values(S.picks).filter(Boolean).length;
  $("bsum").textContent = S.boostMode === "none" ? "No totems, potions, relics or events (they cost money or come and go)." : S.boostMode === "mine" ? "The boosts turned on in My setup." : n ? `${n} picked.` : "Tick what you'll have on.";
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-bm]"); if (b) { S.boostMode = b.dataset.bm; save(); drawBoosts(); } });
document.addEventListener("change", (e) => { if (e.target.closest("[data-mpall]")) { const v = e.target.checked; MONEY_POTS.forEach((n) => (S.picks["pot:" + n] = v)); save(); drawBoosts(); return; } const c = e.target.closest("[data-pk]"); if (c) { S.picks[c.dataset.pk] = c.checked; save(); drawBoosts(); } });
(async () => { try { const cw = await PW.ptCalcWin(); EXTRAS.find((x) => x[0] === "Relics")[1] = (cw.ptConsumables ? cw.ptConsumables() : []).map((c) => ["cons:" + c.n, c.n, c.fx]); } catch (e) {} drawBoosts(); })();
drawBoosts();
// the boosts for the search: none, the picked ones, or My setup's (null)
function buffSet() {
  if (S.boostMode === "mine") return null;
  const b = { luckTotem: false, strTotem: false, lumTotem: false, daily: false, dailyStr: false, meteor: false, weather: false };
  Object.keys(b).forEach((k) => (b[k] = on("b:" + k)));
  return { b, n: { friendTotem: on("n:friendTotem") ? 0 : -1 }, pots: (X2.potions || []).map((p) => p.n).filter((n) => on("pot:" + n)), cons: Object.keys(S.picks).filter((k) => k.startsWith("cons:") && on(k)).map((k) => k.slice(5)) };
}
// every zone you can farm (never the Pharaoh's Tomb), up to your area if you picked one
function zones() {
  const lim = S.area === "my", A = ptAreas(), ti = ptLastIdx();
  return Object.keys(LOC).filter((z) => fullList(z).length && (LOC[z].length > 1 || baseLoc(z) !== z) && !isTomb(z)).map((z) => {
    const l = LOCS.find((x) => x.n === z || x.n === baseLoc(z));
    return { z, rg: l ? l.rg : "", t: toughOf(z), mx: fullList(z).map((y) => ({ m: y.m, f: effFn(z, y.m) })).filter((y) => y.f) };
  }).filter((x) => !lim || (x.rg && A.includes(x.rg) && A.indexOf(x.rg) <= ti));
}
// one mineral's average value before Sell Boost, in the richest zone the shovel can dig
let nightMine = false;
function model() {
  const ZS = zones();
  const zf = (z) => zoneSize(z) * (on("x:eruption") && ERUPT_ZONES.has(baseLoc(z)) ? ERUPT_X : 1);
  const itemX = (z) => (on("x:eruption") && ERUPT_ZONES.has(baseLoc(z)) ? 1.5 : 1); // an eruption also gives 1.5× the minerals in its zones
  const mixVal = (x, L) => { let tot = 0, val = 0; x.mx.forEach((y) => { const p = y.f(L); tot += p; val += p * price(y.m) * (y.m.bw || 0); }); return tot > 0 ? (val / tot) * zf(x.z) : 0; };
  ZS.forEach((x) => (x.val = lukCurve((L) => mixVal(x, L) * itemX(x.z))));
  const zoneFor = (t) => {
    return richest(ZS, t.Luck, +t.Toughness || 0);
  };
  // money per pan = minerals per pan × the zone's average money per mineral × average size increase × average modifier increase
  const parts = (t, st) => {
    const zb = zoneFor(t), mv = modValSt(t, st, on("x:night") || (S.boostMode === "mine" && nightMine));
    return { n: panKept(panItems(t.Capacity) * itemX(zb.z || "") * temperedX(st, t, zb.z), st && st.trinket), zone: zb.z, base: zb.v / itemX(zb.z || "") / Math.max(1e-9, zf(zb.z || "")), zf: zf(zb.z || ""), size: (1 + t["Size Boost"] / 100) * wt(t.Capacity).mean * (on("x:mag") ? 1.5 : 1) * volcMoney(t, mv), mod: mv };
  };
  const perMineral = (t, st) => { const p = parts(t, st); return p.base * p.zf * p.size * p.mod; };
  const perMin = (t, st) => (parts(t, st).n * 60) / panTime(t);
  return { zoneFor, parts, perMineral, perMin, farm: (t, st) => { const p = parts(t, st); return p.n * p.base * p.zf * p.size * p.mod; } };
}
const own = (n) => ptInv.status("item", n) === "own";
// what My setup is wearing also counts as yours
let CUR = null;
const worn = (n) => Object.values((CUR || {}).slots || {}).filter((v) => v && v.n === n);
const has = (n) => ptInv.status("item", n) !== "skip" && (own(n) || (!!CUR && (CUR.pan === n || CUR.shovel === n || CUR.trinket === n || (CUR.runes || []).includes(n) || worn(n).length > 0)));
const hasMin = (n) => ptInv.status("min", n) !== "skip" && (ptInv.status("min", n) === "own" || Object.values((CUR || {}).museumBoardCur || {}).flat().some((x) => x && x.m === n));
// more copies of a ring you have, when you can craft it
const canMore = (n) => has(n) && P.equip.some((e) => e.n === n && !e.ev && (!ptNeedsBp(e) || own(n) || ptInv.bp(n) === true));
const detailOf = (n) => { if (!has(n)) return null; const v = worn(n)[0]; return ptInv.detail(n) || (v ? { l: v.l || "6", m: v.m || "None", q: v.q ?? 100 } : { l: "6", m: "None", q: 100 }); };
// what you can have got by your area
const EQN = Object.fromEntries(P.equip.map((e) => [e.n, e])), GRN = Object.fromEntries([...P.gear.pans, ...P.gear.shovels].map((g) => [g.name, g])), TRN = Object.fromEntries(((P.x2 || {}).trinkets || []).map((t) => [t.n, t]));
const inArea = (n) => {
  const st = ptInv.status("item", n);
  if (st === "skip") return false;
  if (st === "own") return true;
  if (EQN[n]) return ptEqReach(EQN[n]);
  if (GRN[n]) return ptGearReach(GRN[n]);
  if (TRN[n]) { const i = ptAreas().indexOf(ptAreaOf(TRN[n].where)); return i >= 0 && i <= ptLastIdx(); }
  return false;
};
const minInArea = (n) => ptInv.status("min", n) !== "skip" && (ptInv.status("min", n) === "own" || ptMinReach(n));
const drawMine = () => ($("mineNote").hidden = !S.mine || ptInv.counts().own > 0);
drawMine();
$("mine").addEventListener("change", drawMine);
$("goInv").onclick = () => { try { PW.openHubTab("calc", "inv"); } catch (e) {} };
function cfg(cw, extra) {
  const all = !S.mine && S.area !== "my", near = !S.mine && S.area === "my";
  const early = S.area === "my" && ptLastIdx() < ptAreas().indexOf("Pharaoh's Tomb");
  const noBoosts = { b: { luckTotem: false, strTotem: false, lumTotem: false, daily: false, dailyStr: false, meteor: false, weather: false }, n: { friendTotem: -1 }, pots: [], cons: [] };
  return Object.assign({
    buffs: S.boostMode === "none" ? noBoosts : buffSet(), perfect: true, streak: !!S.streak, sun: true, nomad: true, trkMax: false, night: S.boostMode === "mine" ? null : on("x:night"),
    avail: all ? (n) => ptInv.status("item", n) !== "skip" : near ? inArea : has,
    availEn: all ? () => true : (n) => ptEnReach(n) || (!!CUR && (CUR.panEn === n || CUR.shEn === n)),
    ...(all || near ? {} : { canNew: canMore, detail: detailOf, countOf: (n) => (has(n) ? Math.max(1, worn(n).length) : 0) }),
    reforge: !(near && early), newRoll: { l: "5", q: 50 }, muts: ["None", "Silver", "Gold", "Diamond", "Granite", "Overclocked", "Sunforged", "Prismatic"].filter((m) => !early || m !== "Sunforged"),
    ringSlots: +ptInv.prog().rings || 8, runeSlots: all ? 5 : +ptInv.prog().runes || 0,
    runes: ((P.x2 || {}).runes || []).map((r) => r.n).filter((r) => all || has(r)),
    museum: true, musAvail: all ? null : near ? minInArea : hasMin,
    reqs: S.tap ? [{ k: "onetap" }] : [], skip: ptSkipSet(),
  }, extra || {});
}
const fv = (k, v) => (!isFinite(v) ? "-" : /Boost|Speed/.test(k) ? fmt(v, 0) + "%" : fmt(v, v < 10 ? 2 : 0));
const money = (v) => "$" + fmt(v, 0);
let LAST = null;
$("run").onclick = async () => {
  if (S.area === "") { ptToast("Pick your area first"); $("area").focus(); return; }
  const btn = $("run"); btn.disabled = true;
  const prog = (lab) => (i, n) => ($("prog").textContent = `${lab}… ${i + 1} of ${n}`);
  $("prog").textContent = "Loading My setup…";
  let cw = null;
  try { cw = await PW.ptCalcWin(); } catch (e) {}
  if (!cw || !cw.ptAdv) { btn.disabled = false; $("prog").textContent = ""; ptToast("Couldn't load My setup"); return; }
  const A = cw.ptAdv;
  try { CUR = A.snapshot(); CUR.museumBoardCur = A.currentBoard(); nightMine = !!(CUR.b || {}).night; } catch (e) {}
  const M = model();
  // money per second is what counts: money per pan (before selling) over the time a pan takes
  const rate = (t, st) => lg(M.farm(t, st)) - lg(panTime(t));
  const USE = ["Luck", "Capacity", "Size Boost", "Modifier Boost", "Sell Boost", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed", "Toughness"];
  const one = S.mode === "one";
  const useF = one ? USE : USE.filter((k) => k !== "Sell Boost");
  const cF = cfg(cw, { runs: 12, n: 60000, useful: useF, musUseful: useF.slice(0, -1) });
  if (one) {
    const F = await A.search(cF, (t, st) => rate(t, st) + lg(1 + t["Sell Boost"] / 100), prog("Build"));
    const tF = A.evalBuild(F.st, cF); btn.disabled = false; $("prog").textContent = ""; LAST = { A, cw, F: F.st, SL: F.st, tF, tS: tF, M, cF, cS: cF, one: true, tap: S.tap }; show(); $("resCard").scrollIntoView({ behavior: "smooth", block: "start" }); return;
  }
  // two separate builds, each with its own museum. Farming never counts Sell Boost (it only matters when you sell), and
  // selling counts nothing else (an ore's size and modifier are set when it's panned)
  const F = await A.search(cF, rate, prog("Farming build"));
  const cS = cfg(cw, { lock: { runes: true, slots: {} }, startSt: F.st, reqs: [], useful: ["Sell Boost"], musUseful: ["Sell Boost"], runs: 4, again: 2 });
  const SL = await A.search(cS, (t) => lg(1 + t["Sell Boost"] / 100), prog("Selling build"));
  // the same pan or shovel keeps its enchant: nobody enchants it again before every sale
  [["pan", "panEn"], ["shovel", "shEn"]].forEach(([k, e]) => { if (SL.st[k] === F.st[k]) { SL.st[e] = F.st[e]; if (SL.st.anyParts) delete SL.st.anyParts[e]; } });
  const tF = A.evalBuild(F.st, cF), tS = A.evalBuild(SL.st, cS);
  btn.disabled = false; $("prog").textContent = "";
  LAST = { A, cw, F: F.st, SL: SL.st, tF, tS, M, cF, cS, one: false, tap: S.tap };
  show();
  $("resCard").scrollIntoView({ behavior: "smooth", block: "start" });
};
function show() {
  $("resCard").hidden = false;
  const L = LAST, M = L.M, tF = L.tF, tS = L.tS;
  // rings in order of how much money they make
  const sellV = (t) => lg(1 + t["Sell Boost"] / 100), farmV = (t, st) => lg(M.farm(t, st)) - lg(panTime(t)) + (L.one ? sellV(t) : 0);
  L.F = L.A.orderRings(L.F, L.cF, farmV);
  L.SL = L.one ? L.F : L.A.orderRings(L.SL, L.cS, sellV);
  const p = M.parts(tF, L.F), pm = M.perMin(tF, L.F);
  const sellF = 1 + tF["Sell Boost"] / 100, sellS = 1 + tS["Sell Boost"] / 100;
  const perPan = p.n * p.base * p.zf * p.size * p.mod * sellS;
  const K = ["Luck", "Capacity", "Size Boost", "Modifier Boost", "Sell Boost", "Dig Strength", "Dig Speed", "Shake Strength", "Shake Speed", "Toughness"];
  $("res").innerHTML = `<div class="sum">
      <div><span class="lab">Money per pan</span><b>${money(perPan)}</b><span class="hint">on average${L.one ? "" : ", sold with the selling build"}</span></div>
      <div><span class="lab">Farm in</span><b>${esc(p.zone || "-")}</b><span class="hint">richest zone this shovel can dig</span></div>
      <div><span class="lab">Money per hour</span><b>${money(perPan * (pm / Math.max(1e-9, p.n)) * 60)}</b><span class="hint">${fmt(pm / Math.max(1e-9, p.n), 1)} pans a minute</span></div>
    </div>
    ${digFill(tF["Dig Strength"]) * ptCritX(tF) >= tF.Capacity ? (digFill(tF["Dig Strength"]) >= tF.Capacity ? "" : `<p class="hint">Every dig crits for 2× Dig Strength (Overdrive and both Critical runes), so one perfect dig fills the pan.</p>`) : !L.tap ? `<p class="hint">This build fills a pan in <b>${digsTxt(digsOf(tF))} digs</b>${tF.crit ? ` on average, with ${fmt(tF.crit * 100, 0)}% of them crits for 2× Dig Strength` : `: Dig Strength ${fmt(tF["Dig Strength"], 0)}, and Capacity ${fmt(tF.Capacity, 0)} needs at least ${fmt(Math.ceil(tF.Capacity / digsOf(tF) / digFill(1)), 0)} for that`}. Lag on every dig costs it more than a one-tap build.</p>` : `<p class="hint neg">No build found that fills a pan in one dig: Dig Strength ${fmt(tF["Dig Strength"], 0)}, and Capacity ${fmt(tF.Capacity, 0)} needs ${fmt(Math.ceil(tF.Capacity / digFill(1) / ptCritX(tF)), 0)}.</p>`}
    ${S.area === "my" && !S.mine ? '<p class="hint"><b>This is the best case.</b> Mutations like Prismatic and museum modifiers like Perfect take a long time to get. The same gear and minerals work without them, they just make less.</p>' : ""}
    <div class="mmf"><span><b>${fmt(p.n, 1)}</b><small>minerals per pan</small></span><i>×</i><span><b>${money(p.base)}</b><small>average money per mineral in the zone</small></span><i>×</i><span><b>×${fmt(p.zf * p.size, 2)}</b><small>average size increase (Size Boost, zone, roll spread)</small></span><i>×</i><span><b>×${fmt(p.mod, 2)}</b><small>average modifier increase</small></span><i>×</i><span><b>×${fmt(sellS, 2)}</b><small>Sell Boost${L.one ? "" : " (selling build)"}</small></span><i>=</i><span><b>${money(perPan)}</b><small>per pan</small></span></div>
    ${L.one ? `<div class="tw"><table class="mmt"><thead><tr><th></th><th>Build</th></tr></thead><tbody>${K.map((k) => `<tr><th>${esc(k)}</th><td>${fv(k, tF[k])}</td></tr>`).join("")}</tbody></table></div>
    <h2>Your build</h2>
    <p class="hint">Farms and sells with the same gear, for auto-sell.</p>
    ${ptBuildCards(L.F, L.cw, { skip: true, rings: L.cF.ringSlots })}
    <div class="acts"><button type="button" class="btn pri" data-use="F">Load into My setup</button><button type="button" class="btn" data-sheet="F">Save as build sheet</button>${musBtns("F")}</div>` : `<p class="hint">Swapping to the selling build before you sell takes Sell Boost from ${fmt(tF["Sell Boost"], 0)}% to ${fmt(tS["Sell Boost"], 0)}%, ${sellF > 0 ? "×" + fmt(sellS / sellF, 2) : ""} on every sale.</p>
    <div class="tw"><table class="mmt"><thead><tr><th></th><th>Farming build</th><th>Selling build</th></tr></thead><tbody>${K.map((k) => `<tr><th>${esc(k)}</th><td>${fv(k, tF[k])}</td><td>${fv(k, tS[k])}</td></tr>`).join("")}</tbody></table></div>
    <h2>Farming build</h2>
    ${ptBuildCards(L.F, L.cw, { skip: true, rings: L.cF.ringSlots })}
    <div class="acts"><button type="button" class="btn pri" data-use="F">Load into My setup</button><button type="button" class="btn" data-sheet="F">Save as build sheet</button>${musBtns("F")}</div>
    <h2>Selling build</h2>
    <p class="hint">Only Sell Boost counts here. Swap it in just before you sell, museum included.</p>
    ${ptBuildCards(L.SL, L.cw, { skip: true, rings: L.cS.ringSlots, stats: ["Sell Boost"] })}
    <div class="acts"><button type="button" class="btn pri" data-use="S">Load into My setup</button><button type="button" class="btn" data-sheet="S">Save as build sheet</button>${musBtns("S")}</div>`}
    <details class="advd"><summary><b>What this assumes</b></summary><ul class="bfas">
      <li>${S.mine ? "Only what you marked in What I have, plus what's in My setup, counted at 6★ with a 100% roll and its best mutation. More copies of a ring you have count if you can craft it" : S.area === "my" ? `Gear and minerals you can get up to ${esc(ptAreas()[ptLastIdx()] || "")}, plus what you own: every piece ${L.cF.reforge ? "at 6★ with a 100% roll" : "at 5★ with a 50% roll"} and its best mutation. Some pieces need a blueprint first, and runes only count if you marked them` : "Anything in the game: every piece at 6★ with a 100% roll and its best mutation"}; ${L.cF.ringSlots} ring slots, rings in order of how much they help</li>
      <li>${S.boostMode === "mine" ? "Your boosts from My setup" : S.boostMode === "pick" ? "Boosts and events: " + (EXTRAS.flatMap(([, l]) => l).filter(([k]) => on(k)).map((x) => x[1]).join(", ") || "none") : "No totems, potions, relics or events"}; perfect digs${S.streak ? " with a full streak" : ", but no streak, so Rhythmic and Non Euclidean count as nothing"}; Tempered: +5% minerals per pan for each point of Toughness above the zone's, up to +25%</li>
      <li>Picked for the most money per hour${L.one ? "" : ". The farming build ignores Sell Boost and the selling build counts nothing else, so each has its own museum"}</li>
      <li>${L.tap ? "One tap: every pan fills in one dig (Dig Strength × 1.5 at least Capacity)" : "Any number of digs per pan, whichever makes the most per hour; each dig's time comes from the Pan speed model"}</li>
      <li>Every zone except the Pharaoh's Tomb${S.area === "my" ? ", up to your area" : ""}; travel time isn't counted</li>
      <li>One mineral's value: the zone's mix at your luck × price × average size (Size Boost, zone factor and the capacity's roll spread, top roll 15.5) × the average modifier increase (from the measured modifier model)</li>
      <li>Estimates from the toolkit's fitted formulas, so good for comparing builds, not an exact payout</li>
    </ul></details>`;
}
function musBtns(k) { return `<button type="button" class="btn" data-musroute="${k}">Open its museum in Farm route</button><button type="button" class="btn" data-muscopy="${k}">Copy its museum as text</button>`; }
document.addEventListener("click", (e) => {
  if (!LAST) return;
  const mr = e.target.closest("[data-musroute],[data-muscopy]");
  if (mr) {
    const bd = ((mr.dataset.musroute || mr.dataset.muscopy) === "F" ? LAST.F : LAST.SL).museumBoard;
    if (mr.dataset.musroute) { try { PW.ptSendMuseum("route", bd); } catch (err) { ptToast("Couldn't reach Museum farm route"); } }
    else ptCopyText(PW.ptMuseumText(bd)).then((ok) => ptToast(ok ? "Copied the museum as text" : "Couldn't copy here"));
    return;
  }
  const u = e.target.closest("[data-use]");
  if (u) { const st = u.dataset.use === "F" ? LAST.F : LAST.SL; LAST.A.use(st, { museum: true, runes: true, buffs: LAST.cF.buffs }); ptToast("Loaded into My setup"); return; }
  const sh = e.target.closest("[data-sheet]");
  if (sh) { const st = sh.dataset.sheet === "F" ? LAST.F : LAST.SL; const txt = LAST.cw.ptBuildTextOf(st).replace(/^(Title:[^\n]*\n)/, `$1Subtitle: Money maker: ${sh.dataset.sheet === "F" ? "farming" : "selling"} build\n`); try { PW.ptCallTool("builds", "ptAddBuildText", txt); ptToast("Saved to Build sheets"); } catch (err) { ptToast("Couldn't reach Build sheets"); } }
});
const drawSkips = () => {};
document.addEventListener("pt-skips", (e) => { try { drawBoosts(); } catch (err) {} if (e.detail && e.detail.rerun && LAST && !$("run").disabled) $("run").click(); });
