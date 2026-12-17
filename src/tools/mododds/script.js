const byId = (id) => document.getElementById(id);
let pageState = {
  mb: "",
  luck: "",
  cap: "",
  mag: false,
  surge: false,
  night: false,
  min: "",
  zone: "",
  wmode: "",
  kg: "",
  sb: "",
};
try {
  Object.assign(pageState, JSON.parse(localStorage.getItem("pmo-s") || "{}"));
} catch (e) {}
const youPush = ptYouLink(pageState, { mb: "mb", luck: "luck", cap: "cap", sb: "sb", mag: "mag" }, () =>
  render(),
);
const save = () => {
  try {
    localStorage.setItem("pmo-s", JSON.stringify(pageState));
  } catch (e) {}
  youPush();
};
// the game's modifier weights; a modifier's base share is its weight ÷ the total (Treasured, Voidtorn, event ones etc. are 0 here)
const WEIGHT = {
  Shiny: 1,
  Pure: 0.8,
  Glowing: 0.5,
  Scorching: 0.25,
  Irradiated: 0.1,
  Iridescent: 0.02,
  Cosmic: 0.005,
  Mutated: 0.001,
  Lunar: 0.00025,
  Perfect: 0.0001,
};
const WEIGHT_SUM = Object.values(WEIGHT).reduce((a, b) => a + b, 0);
const BASE = Object.fromEntries(Object.entries(WEIGHT).map(([k, w]) => [k, (w / WEIGHT_SUM) * 100]));
// what each modifier multiplies the sell price by (src/data/modInfo.js)
const PRICE = Object.fromEntries(gameData.modInfo.map((m) => [m[0], m[1]]));
const MUSEUM_EFFECTS = Object.fromEntries(gameData.mods.map((m) => [m[0], m[1].join(", ")]));
// chance a mineral gets a normal modifier: ptAnyMod (shared), measured on 5.1M logged minerals; luck makes no difference
const anyMod = ptAnyMod;
const NATURAL_MOD_CHANCE = anyMod(926);
const MODIFIER_WEIGHTS = [
  ["Perfect", 0.0001],
  ["Lunar", 0.00025],
  ["Mutated", 0.001],
  ["Cosmic", 0.005],
  ["Iridescent", 0.02],
  ["Irradiated", 0.1],
  ["Scorching", 0.25],
  ["Glowing", 0.5],
  ["Pure", 0.8],
  ["Shiny", 1],
];
// which modifier you get: rolled several times keeping the rarest (by the game's weights).
// Rolls = 17.49 x boost^0.838 + 0.49 per 1,000 luck (December update: boost counts more, luck far less; a rough guess from the old fit: boost x1.5, luck x0.25); 31% roll once, 13% at 17% strength, 56% at full strength.
// Fitted on ~1.7M logged minerals (boost 1.1x-16.6x, luck 5k-267k), event modifiers left out.
const MODIFIER_MIX = [0.313, 0.127, 0.559],
  MODIFIER_PART = 0.172;
const modStrength = (mbx, luck) =>
  Math.max(1, 17.49 * Math.pow(Math.max(0, +mbx || 0), 0.838) + (0.49 * Math.max(0, +luck || 0)) / 1000);
function modShares(eff, night, luck) {
  const list = MODIFIER_WEIGHTS.filter(([k]) => night || k !== "Lunar");
  const tot = list.reduce((a, x) => a + x[1], 0);
  const f = (N) => {
    let a = 0;
    const o = {};
    list.forEach(([k, w]) => {
      const p = w / tot;
      o[k] = Math.pow(1 - a, N) - Math.pow(Math.max(0, 1 - a - p), N);
      a += p;
    });
    return o;
  };
  const L = modStrength(eff / 100, luck),
    parts = [f(1), f(Math.max(1, L * MODIFIER_PART)), f(L)];
  const s = {};
  list.forEach(
    ([k]) =>
      (s[k] =
        100 *
        (MODIFIER_MIX[0] * parts[0][k] + MODIFIER_MIX[1] * parts[1][k] + MODIFIER_MIX[2] * parts[2][k])),
  );
  return s;
}
function shares(eff) {
  return modShares(eff, pageState.night, pageState.luck);
}
const oneInP = (p) =>
  p <= 0 ? "-" : p >= 0.5 ? formatNumber(p * 100, 1) + "%" : `~1 in ${formatNumber(Math.round(1 / p), 0)}`;
function calcAll() {
  const mb = Math.max(0, +pageState.mb || 0);
  const effAny = mb * (pageState.surge ? 2 : 1),
    effWhich = Math.max(1, mb * (pageState.surge ? 2 : 1));
  return { mb, effAny, effWhich, q: anyMod(effAny), sh: shares(effWhich), n: panItems(pageState.cap) };
}
const ORDER = [
  "Perfect",
  "Lunar",
  "Mutated",
  "Cosmic",
  "Iridescent",
  "Irradiated",
  "Scorching",
  "Glowing",
  "Pure",
  "Shiny",
];
function render() {
  ["mb", "luck", "cap"].forEach((k) => (byId(k).value = pageState[k]));
  ["mag", "surge", "night"].forEach((k) => (byId(k).checked = !!pageState[k]));
  byId("night2").checked = !!pageState.night;
  const { effAny, effWhich, q, sh, n } = calcAll();
  if (document.activeElement !== byId("min")) byId("min").value = pageState.min;
  byId("wmode").value = pageState.wmode || "";
  ["kg", "sb"].forEach((k) => {
    if (document.activeElement !== byId(k)) byId(k).value = pageState[k];
  });
  renderOne({ q, sh });
  byId("sum").innerHTML =
    `<div><span class="lab">Ores with a modifier</span><b>${formatNumber(q * 100, 1)}%</b><div class="bar"><i style="width:${q * 100}%"></i></div></div>
    <div><span class="lab">Effective boost</span><b>${formatNumber(effAny, 0)}</b><span class="hint">${formatNumber(effWhich, 0)} for which modifier</span></div>
    <div><span class="lab">Perfect per pan</span><b>${oneInP(1 - Math.pow(1 - (q * sh.Perfect) / 100, n))}</b><span class="hint">about ${formatNumber(n, 1)} ores per pan</span></div>`;
  // which way each modifier goes if you get more Modifier Boost (compared at +25% boost)
  const more = modShares(Math.max(1, effWhich * 1.25), pageState.night, pageState.luck);
  const trend = (k) => {
    const a = sh[k] || 0,
      b = more[k] || 0;
    if (!(a > 0)) return "";
    const r = b / a,
      cls = r > 1.01 ? "up" : r < 0.99 ? "dn" : "fl";
    const pct = Math.round(Math.abs(r - 1) * 100);
    const why =
      cls === "up"
        ? `More Modifier Boost makes ${k} more common (about +${pct}% at +25% boost), boost pushes the roll toward rarer modifiers`
        : cls === "dn"
          ? `More Modifier Boost makes ${k} rarer (about −${pct}% at +25% boost), the rarer ones take its place`
          : `${k} barely changes with more Modifier Boost`;
    return `<span class="tr ${cls}" title="${escapeHtml(why)}" aria-label="${escapeHtml(why)}">${cls === "up" ? "▲" : cls === "dn" ? "▼" : "–"}</span>`;
  };
  const order = ORDER;
  byId("tbl").innerHTML =
    `<table class="o"><thead><tr><th>Modifier</th><th>Share of modified</th><th>Base share</th><th>Per ore</th><th>Per pan</th><th>Sell ×</th></tr></thead><tbody>${order
      .map((k) => {
        const on = k !== "Lunar" || pageState.night;
        const s = on ? sh[k] || 0 : 0;
        const po = (q * s) / 100;
        return `<tr class="${on ? "" : "off"}"><td><span class="mn"><b>${k}</b><span>${k === "Lunar" && !pageState.night ? "Night only" : "Museum: " + escapeHtml(MUSEUM_EFFECTS[k] || "")}</span></span></td><td data-l="Share">${on ? formatNumber(s, s < 0.1 ? 4 : 2) + "%" + trend(k) : "-"}</td><td data-l="Base">${formatNumber(BASE[k], 4)}%</td><td data-l="Per ore">${on ? oneInP(po) : "-"}</td><td data-l="Per pan">${on ? oneInP(1 - Math.pow(1 - po, n)) : "-"}</td><td data-l="Sell">${PRICE[k]}×</td></tr>`;
      })
      .join("")}</tbody></table>`;
}
// ---- one mineral: how many of it you'd pan per modifier, and how many pans that takes in a zone ----
const MINS = gameData.mins.filter((m) => (m.ch || []).length).sort((a, b) => a.n.localeCompare(b.n));
const curMin = () => MINS.find((m) => m.n.toLowerCase() === String(pageState.min).trim().toLowerCase());
const autocomplete = makeAutocomplete({
  inp: byId("min"),
  items: MINS.map((m) => ({ n: m.n, tag: m.r, ic: m.ic, col: rarityColor(m.r) })),
  cur: () => {
    const m = curMin();
    return m ? m.n : "";
  },
  icon: () => {
    const m = curMin();
    return m && m.ic;
  },
  pick: (x) => {
    byId("min").value = x.n;
    byId("min").dispatchEvent(new Event("input"));
  },
});
const oneInText = (p) =>
  !(p > 0) ? "never" : p >= 0.5 ? formatNumber(1 / p, 1) : formatNumber(Math.round(1 / p), 0);
function renderOne(calc) {
  const m = curMin(),
    zs = byId("zone");
  if (!m) {
    zs.innerHTML = "";
    zs.disabled = true;
    byId("oneOut").innerHTML = String(pageState.min).trim()
      ? `<p class="hint">No mineral called "${escapeHtml(pageState.min)}".</p>`
      : "";
    return;
  }
  const st = ptMineralStats(m.n, { luck: pageState.luck, cap: pageState.cap }),
    zl = (st ? st.zones : []).filter((z) => z.q > 0).sort((a, b) => b.q - a.q);
  if (!zl.length) {
    zs.innerHTML = "";
    zs.disabled = true;
    byId("oneOut").innerHTML =
      `<p class="hint">${escapeHtml(m.n)} doesn't drop from panning, so there's nothing to work out here.</p>`;
    return;
  }
  if (!zl.some((z) => z.z === pageState.zone)) pageState.zone = zl[0].z;
  zs.disabled = false;
  zs.innerHTML = zl
    .map(
      (z) =>
        `<option value="${escapeHtml(z.z)}"${z.z === pageState.zone ? " selected" : ""}>${escapeHtml(z.z)}, 1 in ${oneInText(z.q)} minerals</option>`,
    )
    .join("");
  const z = zl.find((x) => x.z === pageState.zone),
    items = st.items,
    hasStats = +pageState.luck > 0 && +pageState.cap > 0;
  // weight: chance a mineral comes out at least this heavy (weight model, Size Boost, zone factor, Solar Magnifier)
  byId("kgFld").hidden = pageState.wmode !== "kg";
  const sb = Math.max(0, +pageState.sb || 0),
    unit = m.bw > 0 ? m.bw * (1 + sb / 100) * zoneSize(z.z) * (pageState.mag ? 1.5 : 1) : 0;
  const target =
    pageState.wmode === "mus"
      ? m.mu && m.mu.kg > 0
        ? m.mu.kg
        : 0
      : pageState.wmode === "kg"
        ? Math.max(0, +pageState.kg || 0)
        : 0;
  let pw = 1,
    wTxt = "";
  if (pageState.wmode && target > 0) {
    if (!(unit > 0)) {
      pw = 0;
      wTxt = `${escapeHtml(m.n)} has no known base weight, so its size can't be worked out.`;
    } else {
      pw = buildWeightModel(Math.max(1, +pageState.cap || 4000)).sf(target / unit);
      wTxt = `${pw > 0 ? `1 in ${oneInText(pw)}` : "No"} ${escapeHtml(m.n)} come${pw > 0 ? "s" : ""} out at ${formatNumber(target, target < 10 ? 2 : 1)} kg or more${pageState.wmode === "mus" ? " (museum max boost)" : ""} at ${formatNumber(sb, 0)}% Size Boost${pageState.mag ? " with the Solar Magnifier" : ""} in ${escapeHtml(z.z)} (×${zoneSize(z.z).toFixed(2)}).${pw > 0 ? "" : " That's past the heaviest roll: it needs more Size Boost."}${+pageState.cap > 0 ? "" : " Type your capacity above for a closer number."}`;
    }
  } else if (pageState.wmode === "mus" && !(m.mu && m.mu.kg > 0))
    wTxt = `${escapeHtml(m.n)} doesn't go in the museum, so there's no max-boost weight.`;
  const sized = pageState.wmode && target > 0,
    lab = sized ? ` at ${formatNumber(target, target < 10 ? 2 : 1)} kg+` : "";
  const { q, sh } = calc,
    rows = [["Any modifier", q]]
      .concat(ORDER.filter((k) => k !== "Lunar" || pageState.night).map((k) => [k, (q * (sh[k] || 0)) / 100]))
      .concat([["No modifier", 1 - q]])
      .map(([k, p]) => [k, p * pw]);
  const pans = (p) => {
    const per = 1 - Math.pow(1 - z.q * p, items);
    return per > 0 ? 1 / per : Infinity;
  };
  byId("oneOut").innerHTML =
    `${wTxt ? `<p class="wnote">${wTxt}</p>` : ""}<div class="tw"><table class="o one"><thead><tr><th>${escapeHtml(m.n)}${lab} that is</th><th>Chance per ${escapeHtml(m.n)}</th><th>${escapeHtml(m.n)} per one</th><th>Pans per one</th></tr></thead><tbody>${rows.map(([k, p]) => `<tr class="${k === "Any modifier" || k === "No modifier" ? "tot" : ""}"><td><b>${k}</b></td><td data-l="Chance">${p > 0 ? oneInP(p) : "never"}</td><td data-l="Per one">${oneInText(p)}</td><td data-l="Pans">${p > 0 ? formatNumber(pans(p), pans(p) < 10 ? 1 : 0) : "never"}</td></tr>`).join("")}</tbody></table></div>
    <p class="hint">${escapeHtml(m.n)} is 1 in ${oneInText(z.q)} minerals in ${escapeHtml(z.z)} at ${hasStats ? `${formatNumber(+pageState.luck, 0)} luck` : "no luck typed"}, and a pan holds about ${formatNumber(items, 0)} minerals${+pageState.cap > 0 ? "" : " (type your capacity above)"}. Pans per one is how many pans it takes on average to get one ${escapeHtml(m.n)}${lab} with that modifier. Size and modifier are rolled separately, so their chances multiply.</p>`;
}
byId("min").addEventListener("input", () => {
  pageState.min = byId("min").value;
  save();
  render();
});
byId("zone").addEventListener("change", () => {
  pageState.zone = byId("zone").value;
  save();
  render();
});
byId("wmode").addEventListener("change", () => {
  pageState.wmode = byId("wmode").value;
  save();
  render();
});
["kg", "sb"].forEach((k) =>
  byId(k).addEventListener("input", () => {
    pageState[k] = byId(k).value;
    save();
    render();
  }),
);
["mb", "luck", "cap"].forEach((k) =>
  byId(k).addEventListener("input", () => {
    pageState[k] = byId(k).value;
    save();
    render();
  }),
);
["mag", "surge", "night"].forEach((k) =>
  byId(k).addEventListener("change", () => {
    pageState[k] = byId(k).checked;
    save();
    render();
  }),
);
byId("night2").addEventListener("change", () => {
  pageState.night = byId("night2").checked;
  save();
  render();
});
byId("fromCalc").onclick = async () => {
  let t = null;
  try {
    t = await window.parent.ptGetTotals();
  } catch (e) {}
  if (!t) return;
  pageState.mb = Math.round(t["Modifier Boost"] || 0);
  pageState.luck = Math.round(t.Luck || 0);
  pageState.cap = Math.round(t.Capacity) || pageState.cap;
  pageState.sb = Math.round(t["Size Boost"] || 0) || pageState.sb;
  save();
  render();
};
// ---- save the results as an image (just the numbers, no page controls) ----
function toast(t) {
  const d = document.createElement("div");
  d.className = "toast";
  d.setAttribute("role", "status");
  d.textContent = t;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2200);
}
byId("toImg").onclick = () =>
  ptExportSave(`Modifier odds ${formatNumber(Math.max(0, +pageState.mb || 0), 0)} boost`, { toast });
render();
