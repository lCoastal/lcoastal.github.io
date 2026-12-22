const byId = (id) => document.getElementById(id);
// one museum display: the mineral's boost at a weight (same curve as Formulas), how much of its max that is, and the modifier's bonus
const MULT = {
  Common: 0.0051,
  Uncommon: 0.0075,
  Rare: 0.0125,
  Epic: 0.02,
  Legendary: 0.03,
  Mythic: 0.05,
  Exotic: 0.08,
};
const MODS = (gameData.mods || []).filter((m) => m && m[0] && m[0] !== "None");
const MINS = gameData.mins.filter((m) => m.mu && m.mu.b && m.mu.b.length && m.mu.kg > 0);
let pageState = { min: "", kg: "", mod: "None" };
try {
  Object.assign(pageState, JSON.parse(localStorage.getItem("pt-muscheck") || "{}"));
} catch (e) {}
const save = () => {
  try {
    localStorage.setItem("pt-muscheck", JSON.stringify(pageState));
  } catch (e) {}
};
const currentMineral = () =>
  MINS.find(
    (m) =>
      m.n.toLowerCase() ===
      String(pageState.min || "")
        .trim()
        .toLowerCase(),
  ) || null;
const floor2 = (v) => Math.floor(v * 100 + 1e-9) / 100;
const formatMultiplier = (v) => (v < 0 ? "−" : "+") + formatNumber(Math.abs(v), 2) + "×";
const statColorAttr = (s) => (window.ptK && ptK(s) ? ` style="color:${ptK(s)}"` : "");
byId("mod").innerHTML =
  `<option value="None">No modifier</option>` +
  MODS.map(
    (m) =>
      `<option value="${escapeHtml(m[0])}">${escapeHtml(m[0])}${m[1] && m[1].length ? "" : " (no museum boost)"}</option>`,
  ).join("");
byId("min").value = pageState.min;
byId("kg").value = pageState.kg;
byId("mod").value = MODS.some((m) => m[0] === pageState.mod) ? pageState.mod : "None";
function render() {
  const m = currentMineral(),
    kg = parseFloat(pageState.kg);
  if (!m) {
    byId("res").innerHTML =
      `<p class="hint">${pageState.min ? "No mineral with a museum boost by that name. Pick one from the list." : "Pick a mineral to start."}</p>`;
    return;
  }
  const K = m.mu.kg,
    has = kg >= 0 && isFinite(kg),
    part = has ? Math.pow(Math.min(1, Math.max(0, kg / K)), 0.42) : 1;
  const md = MODS.find((x) => x[0] === pageState.mod),
    mstats = md ? md[1] || [] : [],
    mv = md ? (MULT[m.r] || 0) * (md[2] || 1) : 0;
  const own = m.mu.b.map(([s, v]) => ({ s, v: v * part, max: v }));
  const modRows = mstats.map((s) => ({ s, v: mv }));
  const tot = {};
  own.forEach((x) => (tot[x.s] = (tot[x.s] || 0) + floor2(x.v)));
  modRows.forEach((x) => (tot[x.s] = (tot[x.s] || 0) + x.v));
  const pct = part * 100;
  byId("res").innerHTML = `<div class="res">
    <div class="box"><h3>${m.ic ? `<img src="${m.ic}" alt="" width="22" height="22" style="vertical-align:middle;margin-right:6px">` : ""}<span class="lk" data-mineral="${escapeHtml(m.n)}">${escapeHtml(m.n)}</span> <span class="rr" style="--rc:${rarityColor(m.r)}">${escapeHtml(m.r)}</span></h3>
      ${own.map((x) => `<div class="row"><span${statColorAttr(x.s)}>${escapeHtml(x.s)}</span><b>${formatMultiplier(floor2(x.v))} <small class="hint">of ${formatMultiplier(x.max)}</small></b></div>`).join("")}
      <div class="hint">${has ? `At ${formatNumber(kg, 2)} kg` : "At max-boost weight (no weight typed)"}</div></div>
    <div class="box"><h3>% of max boost</h3><div class="pct">${formatNumber(pct, pct >= 99.95 ? 0 : 1)}%</div><div class="bar"><i style="width:${Math.min(100, pct)}%"></i></div>
      <div class="hint">${pct >= 99.999 ? `Maxed: ${escapeHtml(m.n)} reaches its max boost at ${formatNumber(K, 2)} kg.` : `Max boost at <b>${formatNumber(K, 2)} kg</b>${has ? `, ${formatNumber(Math.max(0, K - kg), 2)} kg more than this one` : ""}.`}</div></div>
    <div class="box"><h3>Modifier: ${escapeHtml(md ? md[0] : "none")}</h3>
      ${!md ? '<p class="hint">No modifier, so nothing on top.</p>' : mstats.length ? modRows.map((x) => `<div class="row"><span${statColorAttr(x.s)}>${escapeHtml(x.s)}</span><b>${formatMultiplier(x.v)}</b></div>`).join("") + `<div class="hint">The same at any weight: ${escapeHtml(m.r)} ${formatNumber(MULT[m.r] || 0, 4).replace(/0+$/, "")}×${(md[2] || 1) > 1 ? ` × ${md[2]}` : ""} for each stat.</div>` : '<p class="hint">This modifier gives no museum boost.</p>'}</div>
    <div class="box"><h3>The display in total</h3>${Object.entries(tot)
      .map(
        ([s, v]) =>
          `<div class="row"><span${statColorAttr(s)}>${escapeHtml(s)}</span><b>${formatMultiplier(v)}</b></div>`,
      )
      .join(
        "",
      )}<div class="hint">Mineral boost plus modifier, added into your museum total for each stat.</div></div>
  </div>`;
}
makeAutocomplete({
  inp: byId("min"),
  items: MINS.map((m) => ({ n: m.n, tag: m.r, ic: m.ic, col: rarityColor(m.r) })),
  cur: () => {
    const m = currentMineral();
    return m ? m.n : "";
  },
  icon: () => {
    const m = currentMineral();
    return m && m.ic;
  },
  pick: (x) => {
    byId("min").value = x.n;
    byId("min").dispatchEvent(new Event("input"));
  },
});
byId("min").addEventListener("input", () => {
  pageState.min = byId("min").value;
  save();
  render();
});
byId("kg").addEventListener("input", () => {
  pageState.kg = byId("kg").value;
  save();
  render();
});
byId("mod").addEventListener("change", () => {
  pageState.mod = byId("mod").value;
  save();
  render();
});
byId("toImg").onclick = () => {
  const m = currentMineral();
  if (!m) {
    ptToast("Pick a mineral first");
    return;
  }
  ptExportSave(`${m.n} museum piece`);
};
window.ptOpenFor = (kind, name) => {
  if (kind === "mineral") {
    pageState.min = name;
    byId("min").value = name;
    save();
    render();
  }
};
render();
