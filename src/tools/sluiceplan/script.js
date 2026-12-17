const byId = (id) => document.getElementById(id);
const UPGRADES = gameData.gear.upg || {};
const SLUICES = gameData.gear.sluices.filter((s) => UPGRADES[s.name]);
let pageState = { sl: SLUICES[0] ? SLUICES[0].name : "", t: {} };
try {
  Object.assign(pageState, JSON.parse(localStorage.getItem("psp-s") || "{}"));
} catch (e) {}
if (!UPGRADES[pageState.sl]) pageState.sl = SLUICES[0].name;
const save = () => {
  try {
    localStorage.setItem("psp-s", JSON.stringify(pageState));
  } catch (e) {}
};
const parseAmount = (v) => parseFloat(String(v).replace(/[$,+]/g, "")) || 0;
// "+100 / +1,000" -> per tier 100, max tiers 10; "+1" -> a perk
function parseRow([stat, cost, mat, pc, gain]) {
  const g = String(gain)
    .split("/")
    .map((x) => parseAmount(x));
  const perk = g.length < 2;
  const per = g[0],
    max = perk ? 1 : Math.max(1, Math.round(g[1] / g[0]));
  return { stat, cost: parseAmount(cost), mat, pc: parseInt(pc) || 1, per, max, perk };
}
function rows() {
  return UPGRADES[pageState.sl].rows.map(parseRow);
}
const rowKey = (r) => pageState.sl + "|" + r.stat;
function used() {
  return rows().reduce((s, r) => s + (pageState.t[rowKey(r)] || 0) * r.pc, 0);
}
byId("sl").innerHTML = SLUICES.map(
  (s) => `<option${s.name === pageState.sl ? " selected" : ""}>${escapeHtml(s.name)}</option>`,
).join("");
function render() {
  const R = rows(),
    pts = UPGRADES[pageState.sl].points,
    u = used();
  byId("pts").className = "pts" + (u > pts ? " over" : "");
  byId("pts").innerHTML = `${u} / ${pts} <small>points used</small>`;
  byId("ups").innerHTML = R.map((r, i) => {
    const t = pageState.t[rowKey(r)] || 0;
    const m = MINERAL_BY_NAME[r.mat.toLowerCase()];
    const left = pts - u + t * r.pc;
    const maxNow = Math.min(r.max, Math.floor(left / r.pc));
    return `<div class="up"><div><b>${escapeHtml(r.stat)}</b><span class="c">$${formatNumber(r.cost, 0)} per tier, ${r.pc} pt${r.pc > 1 ? "s" : ""}${r.perk ? "" : " per tier"}</span><br><span class="mat" data-mineral="${escapeHtml(r.mat)}" title="Ctrl+click to open ${escapeHtml(r.mat)}">${m && m.ic ? `<img src="${m.ic}" alt="">` : ""}${escapeHtml(r.mat)}</span></div>
      ${
        r.perk
          ? `<label class="sw rng"><input type="checkbox" data-perk="${i}"${t ? " checked" : ""}${!t && maxNow < 1 ? " disabled" : ""}> ${t ? "Unlocked" : "Unlock"}${!t && maxNow < 1 ? " (not enough points)" : ""}</label><div class="gain${t ? "" : " zero"}">${t ? "on" : "off"}</div>`
          : `<div class="rng"><input type="range" min="0" max="${r.max}" value="${t}" data-tier="${i}" aria-label="${escapeHtml(r.stat)} tiers"><output>${t} / ${r.max}</output></div><div class="gain${t ? "" : " zero"}">+${formatNumber(r.per * t, 2)}</div>`
      }</div>`;
  }).join("");
  const s = gameData.gear.sluices.find((x) => x.name === pageState.sl);
  const base = {
    Luck: parseAmount(s.luck),
    Capacity: parseAmount(s.capacity),
    Efficiency: parseAmount(s.efficiency),
    Toughness: parseAmount(s.toughness),
    "Size Boost": 0,
  };
  const add = {};
  R.forEach((r) => {
    if (!r.perk) add[r.stat] = (add[r.stat] || 0) + r.per * (pageState.t[rowKey(r)] || 0);
  });
  byId("stats").innerHTML = Object.keys(base)
    .filter((k) => base[k] || add[k])
    .map(
      (k) =>
        `<div class="st"><span class="lab">${k}</span><b>${formatNumber(base[k] + (add[k] || 0), 2)}</b>${add[k] ? `<small title="From upgrades">+${formatNumber(add[k], 2)} added</small>` : `<small data-lx="l-87ddc0">no upgrades</small>`}</div>`,
    )
    .join("");
  byId("perks").innerHTML = R.filter((r) => r.perk && pageState.t[rowKey(r)])
    .map((r) => `<span>${escapeHtml(r.stat)}</span>`)
    .join("");
  let cash = 0;
  const mats = {};
  R.forEach((r) => {
    const t = pageState.t[rowKey(r)] || 0;
    if (!t) return;
    cash += r.cost * t;
    mats[r.mat] = (mats[r.mat] || 0) + t;
  });
  byId("costs").innerHTML =
    `<li><span>Cash</span><b class="mono">$${formatNumber(cash, 0)}</b></li>` +
    Object.entries(mats)
      .map(
        ([k, v]) =>
          `<li><span data-mineral="${escapeHtml(k)}">${escapeHtml(k)}</span><span class="mono">${v} tier${v > 1 ? "s" : ""}</span></li>`,
      )
      .join("") +
    (cash ? "" : '<li class="hint">Nothing upgraded yet.</li>');
}
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.dataset.tier == null) return;
  const r = rows()[+t.dataset.tier];
  const pts = UPGRADES[pageState.sl].points;
  const other = used() - (pageState.t[rowKey(r)] || 0) * r.pc;
  let v = +t.value;
  while (v > 0 && other + v * r.pc > pts) v--;
  t.value = v;
  pageState.t[rowKey(r)] = v;
  save();
  render();
  const nt = document.querySelector(`[data-tier="${t.dataset.tier}"]`);
  nt && nt.focus();
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.perk != null) {
    const r = rows()[+t.dataset.perk];
    pageState.t[rowKey(r)] = t.checked ? 1 : 0;
    save();
    render();
    const nt = document.querySelector(`[data-perk="${t.dataset.perk}"]`);
    nt && nt.focus();
  } else if (t.id === "sl") {
    pageState.sl = t.value;
    save();
    render();
  }
});
byId("reset").onclick = () => {
  rows().forEach((r) => delete pageState.t[rowKey(r)]);
  save();
  render();
};
render();
