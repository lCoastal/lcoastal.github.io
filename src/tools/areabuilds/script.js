// Best build for each area: shows the stored builds in data.js
const $ = (id) => document.getElementById(id);
const PW = window.parent;
const ico = (kind, n) => { let p = ""; try { p = PW.ptIcon(kind, n); } catch (e) {} return p ? `<img src="${p}" alt="" loading="lazy">` : ""; };
const AREAS = ptAreas();
const GOALS = [
  ["onetap", "Find rare minerals", "The most rare finds per minute: lots of luck, then minerals per pan and speed."],
  ["money", "Make money", "The most money per minute from everything you pan."],
  ["items", "Get lots of minerals", "The most minerals per minute, for crafting and Dredge Master requests."],
];
const EQB = Object.fromEntries(P.equip.map((e) => [e.n, e]));
const GEARB = Object.fromEntries([...P.gear.pans, ...P.gear.shovels].map((g) => [g.name, g]));
const PCT = /Boost|Speed/;
let S = { area: "", goal: "onetap", rings: 0 };
try { Object.assign(S, JSON.parse(localStorage.getItem("pt-areabuilds") || "{}")); } catch (e) {}
const save = () => { try { localStorage.setItem("pt-areabuilds", JSON.stringify(S)); } catch (e) {} };
const area = () => (AREAS.includes(S.area) ? S.area : AREAS[Math.max(0, ptLastIdx())]);
const rings = () => S.rings || ((+ptInv.prog().rings || 8) < 8 ? 6 : 8);
const build = (a) => AB[[a, S.goal, rings()].join("|")];
const names = (b) => (b ? [b.p[0], b.s[0], b.t, b.n, b.c, ...b.r] : []);
const cell = (kind, n, sub, isNew, k) => `<div class="it">${ico(kind, n)}<span>${k > 1 ? k + "× " : ""}${esc(n)}${isNew ? ' <b class="new">New</b>' : ""}${sub ? `<small>${esc(sub)}</small>` : ""}</span></div>`;
function draw() {
  const a = area(), i = AREAS.indexOf(a), b = build(a), pv = new Set(i ? names(build(AREAS[i - 1])) : []), nw = (n) => i > 0 && !pv.has(n);
  $("area").innerHTML = AREAS.map((r) => `<option value="${esc(r)}"${r === a ? " selected" : ""}>${esc(r)}${ptAreaList(r) ? `: ${esc(ptAreaList(r))}` : ""}</option>`).join("");
  $("rg").innerHTML = [8, 6].map((n) => `<button type="button" class="chip" data-n="${n}" aria-pressed="${n === rings()}">${n} ring slots</button>`).join("");
  $("goal").innerHTML = GOALS.map(([k, l]) => `<button type="button" class="chip" data-g="${k}" aria-pressed="${k === S.goal}">${l}</button>`).join("");
  const pharaoh = /Pharaoh/.test(b.p[0] + b.s[0]);
  $("sum").textContent = GOALS.find((g) => g[0] === S.goal)[2] + (b.z ? ` Farm in ${b.z}.` : ` The shovel can dig every zone in ${a} (Toughness ${b.T}).`) + (pharaoh ? " Stats are with Sun Blessing fully charged." : "");
  $("st").innerHTML = AB_STATS.map((k, j) => (b.st[j] ? `<span><i style="color:${statVar(k)}">${k}</i> <b>${fmt(b.st[j], b.st[j] < 100 && !PCT.test(k) ? 1 : 0)}${PCT.test(k) ? "%" : ""}</b></span>` : "")).join("") + `<span><i>Digs and shakes per pan</i> <b>${b.d[0]} / ${b.d[1]}</b></span>`;
  const gear = (kind, [n, en]) => { const g = GEARB[n] || {}; return cell(kind, n, `${en || "any enchant"}${g.price ? ` · ${/^[\d,]+$/.test(g.price) ? "$" : ""}${g.price}` : ""}${g.location ? ", " + g.location : ""}`, nw(n)); };
  const eq = (n, k) => { const e = EQB[n] || {}; return cell("Equipment", n, ptNeedsBp(e) ? "Blueprint" : "Craft", nw(n), k); };
  const rc2 = []; b.r.forEach((n) => { const x = rc2.find((y) => y[0] === n); if (x) x[1]++; else rc2.push([n, 1]); });
  const grp = (l, x) => `<h3>${l}</h3><div class="ig">${x.join("")}</div>`;
  $("bt").innerHTML = grp(i ? "Tools and equipment <em>New = not in the build for " + esc(AREAS[i - 1]) + "</em>" : "Tools and equipment", [gear("Pan", b.p), gear("Shovel", b.s)].concat(b.t ? [cell("Trinket", b.t, "Trinket", nw(b.t))] : [], [eq(b.n, 1), eq(b.c, 1)])) +
    grp("Rings <em>most useful first</em>", rc2.map(([n, k]) => eq(n, k))) +
    `<h3>Museum <em>any copy works, modifiers are a bonus</em></h3><div class="mu">${Object.entries(b.m).filter(([, l]) => l.length).map(([r, l]) => `<div class="mr"><span class="rl">${r}</span>${l.map((n) => cell("Mineral", n, whereMin(n, i))).join("")}</div>`).join("")}</div>`;
  const need = {}; [b.n, b.c, ...b.r].forEach((n) => ((EQB[n] || {}).rec || []).forEach(([q, m]) => (need[m] = (need[m] || 0) + q)));
  $("mat").innerHTML = Object.entries(need).sort((x, y) => y[1] - x[1]).map(([m, q]) => cell("Mineral", m, whereMin(m, i), false, q > 1 ? q : 1)).join("");
}
// where a mineral is most common, up to this area
const MB = Object.fromEntries(P.mins.map((m) => [m.n, m]));
function whereMin(n, ti) {
  const z = ((MB[n] || {}).ch || []).map((c) => [c[0].replace(/\s*\(.*\)$/, ""), +String(c[2] || "").replace(/^1 in /, "").replace(/,/g, "")]).filter((x) => { const i = AREAS.indexOf(ptAreaOf(x[0])); return i >= 0 && i <= ti && x[1] > 0; }).sort((x, y) => x[1] - y[1])[0];
  return z ? z[0] : n === "Voidstone" ? "The Void" : n === "Feather of Ma'at" ? "Tomb chests" : "";
}
$("area").addEventListener("change", () => { S.area = $("area").value; save(); draw(); });
document.addEventListener("click", (e) => {
  const g = e.target.closest("[data-g]"), n = e.target.closest("[data-n]");
  if (g) { S.goal = g.dataset.g; save(); draw(); }
  if (n) { S.rings = +n.dataset.n; save(); draw(); }
});
$("adv").onclick = () => { try { PW.ptCallTool("bestbuild", "ptAdvOpen", area(), S.goal, rings()); } catch (e) {} };
window.ptInvChanged = draw;
draw();
