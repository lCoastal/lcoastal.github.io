// A luck cap gives less luck than its number. Measured on 326k capped minerals in 17 zones (GalaxisHub log, 20/11/26):
// every cap from 100 to 10,000 behaved like 56% of its number (0.54 - 0.60 by zone). So a cap of C counts as C x 0.56 here.
const CAP_EFFECT = 0.56;

// luck events and autopan, shared by the luck tools: the luck you type is multiplied by these
let luckMultipliers = { ev: 1, auto: false };
try {
  Object.assign(luckMultipliers, JSON.parse(localStorage.getItem("pt-luckx") || "{}"));
} catch (e) {}
const luckMult = () => (+luckMultipliers.ev || 1) * (luckMultipliers.auto ? 2 / 3 : 1);
const effLuck = () => (+pageState.luck || 1) * luckMult();
function wireLuckMultipliers(after) {
  const ev = document.getElementById("luckEv"),
    au = document.getElementById("luckAuto");
  if (!ev) return;
  ev.value = String(luckMultipliers.ev || 1);
  au.checked = !!luckMultipliers.auto;
  const note = () => {
    const n = document.getElementById("luckNote");
    if (n) {
      const m = luckMult();
      n.textContent =
        "Using " + Math.round(effLuck()).toLocaleString() + " luck (×" + Math.round(m * 100) / 100 + ")";
    }
  };
  const ch = () => {
    luckMultipliers = { ev: +ev.value || 1, auto: au.checked };
    try {
      localStorage.setItem("pt-luckx", JSON.stringify(luckMultipliers));
    } catch (e) {}
    note();
    after();
  };
  ev.addEventListener("change", ch);
  au.addEventListener("change", ch);
  document.getElementById("luck").addEventListener("input", () => setTimeout(note));
  note();
}
let VIEW_BEST = false;
// best shovel enchant by rarity (a simple rule of thumb, shared on/off with the other tools)
const ENCHANT_BY_RARITY = {
  Common: "Excavating",
  Uncommon: "Excavating",
  Rare: "Excavating",
  Epic: "Tempered",
  Legendary: "Tempered",
  Mythic: "Mythical",
  Exotic: "Mythical",
};
let enchantOn = true;
try {
  enchantOn = localStorage.getItem("pt-ench") !== "0";
} catch (e) {}
const enchTag = (r) =>
  enchantOn && ENCHANT_BY_RARITY[r]
    ? ` <span class="ench" title="Best shovel enchant for ${r} minerals">${ENCHANT_BY_RARITY[r]}</span>`
    : "";

const LIMITED_ZONES = /The Void|Haunted Creek|North Pole|Seashell Beach/;
// Sunscorched Desert zones and the Pharaoh's Tomb inside it; you can leave them out if you can't get there yet
const DESERT = /^(Sandstone Stream|Mystic Floodplains|Lifespring Oasis|Tomb Vein I{1,3})$/;
const byId = (id) => document.getElementById(id);
const RARITY_ORDER = ["Ascended", "Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"];
let pageState = { q: "", sort: "rar", hideR: [], luck: null };
try {
  Object.assign(pageState, JSON.parse(localStorage.getItem("pt-bestcap") || "{}"));
} catch (e) {}
if (!Array.isArray(pageState.hideR)) pageState.hideR = [];
if (!(+pageState.luck > 0)) {
  try {
    pageState.luck = +JSON.parse(localStorage.getItem("po-s") || "{}").luck || 1000;
  } catch (e) {
    pageState.luck = 1000;
  }
}
// your luck / capacity / pans per hour are shared with every tool that asks for them
const getYourStats = () => {
  try {
    return window.parent.ptYou.get();
  } catch (e) {
    return {};
  }
};
const setYourStats = (p) => {
  try {
    window.parent.ptYou.set(p);
  } catch (e) {}
};
const pullYourStats = (keys) => {
  const y = getYourStats();
  keys.forEach((k) => {
    if (y[k] !== undefined && y[k] !== null && y[k] !== "") pageState[k] = y[k];
  });
};
// what you type here stays: other tools and My setup never fill it in (use the "Use my setup" button for that)
const save = () => {
  try {
    localStorage.setItem(
      "pt-bestcap",
      JSON.stringify({
        sort: pageState.sort,
        hideR: pageState.hideR,
        luck: pageState.luck,
        bestOnly: !!pageState.bestOnly,
        desert: pageState.desert !== false,
      }),
    );
  } catch (e) {}
  0;
};
// the cap settings you can pick in game; no cap means you pan at your own luck
const CAPS = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
// same drop model as Luck odds: location -> every mineral's listed share there
const LOCATION_DROPS = {};
gameData.mins.forEach((m) =>
  (m.ch || []).forEach((c) => {
    const l = c[0];
    const p = parseFloat(String(c[1]).replace(/[%,]/g, "")) / 100;
    if (!(p > 0)) return;
    (LOCATION_DROPS[l] = LOCATION_DROPS[l] || []).push({ m, p });
  }),
);
function fullList(loc) {
  const b = baseLoc(loc);
  const own = LOCATION_DROPS[loc] || [];
  let out;
  if (b !== loc && LOCATION_DROPS[b])
    out = LOCATION_DROPS[b].filter((x) => !own.some((y) => y.m === x.m)).concat(own);
  // a place like "The Void" that only lists one mineral itself: its real pool is the one listed under its variants
  else if (own.length < 2) {
    const seen = new Set();
    out = [];
    Object.keys(LOCATION_DROPS)
      .filter((v) => v !== loc && baseLoc(v) === loc)
      .forEach((v) =>
        LOCATION_DROPS[v].concat(own).forEach((x) => {
          if (!seen.has(x.m)) {
            seen.add(x.m);
            out.push(x);
          }
        }),
      );
  } else out = [...own];
  // with only one mineral known there's no drop table to work from, so leave the spot out instead of calling it 100%
  return out.length < 2 ? [] : out;
}
function shares(loc, L) {
  const list = fullList(loc).sort((a, b) => a.p - b.p);
  const tot = list.reduce((s, x) => s + x.p, 0);
  let c = 0;
  const f = (lo, hi, l) => Math.pow(1 - lo, l) - Math.pow(1 - hi, l);
  return list.map((x) => {
    const [lo, hi, sn] = tieSpan(list, x, tot);
    return {
      m: x.m,
      eff:
        ((0.2891 * f(lo, hi, 1) +
          0.028 * f(lo, hi, Math.max(1, 0.04317 * L)) +
          0.1905 * f(lo, hi, Math.max(1, 0.40579 * L)) +
          0.4924 * f(lo, hi, Math.max(1, 1.74153 * L))) /
          sn) *
        rareBand(tot / x.p),
    };
  });
}
// work out every zone once: each mineral's chance when panning at every cap value
const ROWS = [];
// skip a place that only lists one mineral itself (e.g. The Void): its variant row already covers it
Object.keys(LOCATION_DROPS)
  .filter((loc) => LOCATION_DROPS[loc].length > 1 || baseLoc(loc) !== loc)
  .forEach((loc) => {
    const at = CAPS.map((c) => new Map(shares(loc, c * CAP_EFFECT).map((x) => [x.m, x.eff])));
    // a Firefly Zone variant only gets rows for the minerals it lists itself (Firefly Stone); everything else is the same as the zone's own row
    const b = baseLoc(loc);
    const own = b !== loc && LOCATION_DROPS[b] ? new Set(LOCATION_DROPS[loc].map((x) => x.m)) : null;
    fullList(loc).forEach(({ m }) => {
      if (own && !own.has(m)) return;
      ROWS.push({ m, loc, effs: at.map((mp) => mp.get(m) || 0) });
    });
  });
const oneInText = (p) => {
  if (!(p > 0)) return "-";
  const n = 1 / p;
  return "~1 in " + (n < 10 ? formatNumber(n, 1) : formatNumber(Math.round(n), 0));
};
// chance of each mineral at the luck you typed in, worked out once per zone and kept until the luck changes
let luckShareCache = {},
  luckShareKey = null;
function atYours(r) {
  const L = Math.max(1, effLuck());
  if (luckShareKey !== L) {
    luckShareCache = {};
    luckShareKey = L;
  }
  if (!luckShareCache[r.loc]) luckShareCache[r.loc] = new Map(shares(r.loc, L).map((x) => [x.m, x.eff]));
  return luckShareCache[r.loc].get(r.m) || 0;
}
// best setting at your luck: no cap (your luck) vs every cap below it; on a near tie keep the higher cap / no cap
function bestFor(r) {
  const L = Math.max(1, effLuck());
  let b = { cap: null, eff: atYours(r) };
  for (let i = CAPS.length - 1; i >= 0; i--) {
    if (CAPS[i] >= L) continue;
    if (r.effs[i] > b.eff * (1 + 1e-6)) b = { cap: CAPS[i], eff: r.effs[i] };
  }
  if (loggedPeak(r)) b = { cap: null, eff: atYours(r) };
  b.yours = atYours(r);
  return b;
}
// where the logs beat the model: these keep getting more common up to about this much luck (panned), though the model has them peaking near 25k
const LOGGED_PEAKS = {
  "Enchanted Ruins|Rose Gold": 100000,
  "Infernal Heart|Volcanic Key": 97000,
  "Infernal Heart|Dragon Bone": 97000,
  "Sunset Beach|Luminum": 93000,
};
const loggedPeak = (r) => LOGGED_PEAKS[baseLoc(r.loc) + "|" + r.m.n] || 0;
// the exact luck where this mineral peaks in this zone (any number, not just the cap steps)
const peakCache = new Map();
function peakLuck(r) {
  const k = r.loc + "|" + r.m.n;
  if (peakCache.has(k)) return peakCache.get(k);
  if (loggedPeak(r)) {
    const res = { top: true, L: loggedPeak(r), eff: 0, logs: true };
    peakCache.set(k, res);
    return res;
  }
  const hi = 1e7;
  const ev = (L) => {
    const x = shares(r.loc, L).find((y) => y.m === r.m);
    return x ? x.eff : 0;
  };
  const N = 280;
  let bi = 0,
    bv = -1;
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const L = Math.pow(hi, i / N);
    pts.push(L);
    const v = ev(L);
    if (v > bv * (1 + 1e-9)) {
      bv = v;
      bi = i;
    }
  }
  let L = pts[bi];
  if (bi > 0 && bi < N) {
    let a = pts[bi - 1],
      b = pts[bi + 1];
    for (let k = 0; k < 40; k++) {
      const m1 = a + (b - a) / 3,
        m2 = b - (b - a) / 3;
      if (ev(m1) < ev(m2)) a = m1;
      else b = m2;
    }
    L = (a + b) / 2;
    bv = ev(L);
  }
  const res = {
    top: bi === N,
    L: L < 10 ? Math.round(L * 10) / 10 : L < 1000 ? Math.round(L) : Math.round(L / 10) * 10,
    eff: bv,
  };
  peakCache.set(k, res);
  return res;
}
const peakCell = (r) => {
  const p = peakLuck(r);
  return p.top
    ? `<span class="hi"${p.logs ? ` title="Our logs show it still getting more common at about ${formatNumber(p.L, 0)} luck"` : ""}>Higher is better${p.logs ? "*" : ""}</span>`
    : `<b>${formatNumber(p.L, p.L < 10 ? 1 : 0)}</b><small>${oneInText(p.eff)}</small>`;
};
const times = (x) => (x < 10 ? formatNumber(x, 2) : formatNumber(x, 0)) + "×";
// why no cap wins: some minerals only get more common with more luck, so a cap never helps them
const noCapText = (r, L) => {
  const p = r && peakLuck(r);
  if (p && p.top) return "Never cap your luck";
  if (p && p.L > L * 1.02) return "Your luck is too low, don't cap";
  return "Your luck is best, don't cap";
};
const gain = (b, r) => {
  if (b.cap == null) {
    const L = Math.max(1, effLuck()),
      p = r && peakLuck(r);
    // no cap wins, but if your luck is below where this mineral peaks you'd actually want more luck, not a cap
    return `<span class="same">${noCapText(r, L)}</span>`;
  }
  if (!(b.yours > 0)) return `<span class="gain">Only drops with a cap</span>`;
  const x = b.eff / b.yours;
  return x >= 1.005
    ? `<span class="gain">${times(x)} more often</span>`
    : `<span class="same">About the same</span>`;
};
// each mineral takes about a screen on a phone, so fewer at a time there
const STEP = matchMedia("(max-width:600px)").matches ? 10 : 60;
let LIMIT = STEP,
  VIEW = { mins: [], by: new Map() };
function render() {
  document
    .querySelectorAll("[data-sort]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.sort === pageState.sort)));
  const here = RARITY_ORDER.filter((r) => ROWS.some((x) => x.m.r === r));
  {
    const allOn = !here.some((r) => pageState.hideR.includes(r));
    byId("rarF").innerHTML =
      `<span class="lab">Rarity</span><button type="button" class="chip" data-rall aria-pressed="${allOn}">All</button>` +
      here
        .map(
          (r) =>
            `<button type="button" class="chip r" data-r="${r}" style="--rc:${rarityColor(r)}" aria-pressed="${!allOn && !pageState.hideR.includes(r)}">${r}</button>`,
        )
        .join("");
  }
  const q = pageState.q.trim().toLowerCase();
  // group by mineral, zones inside each mineral sorted by best chance at your luck
  // a search matching any mineral name looks for minerals only; otherwise it's a zone search, which shows every drop there
  const exactQ = !!q && ROWS.some((x) => x.m.n.toLowerCase() === q),
    nameHit = (n) => (exactQ ? n.toLowerCase() === q : n.toLowerCase().includes(q));
  const minQ = !!q && ROWS.some((x) => x.m.n.toLowerCase().includes(q)),
    zoneQ = !!q && !minQ,
    best = pageState.bestOnly && !zoneQ;
  const by = new Map();
  ROWS.filter(
    (x) => !pageState.hideR.includes(x.m.r) && (pageState.desert !== false || !DESERT.test(baseLoc(x.loc))),
  ).forEach((x) => {
    if (!by.has(x.m)) by.set(x.m, []);
    by.get(x.m).push(x);
  });
  by.forEach((list, m) => {
    let zs = list.map((r) => ({ r, b: bestFor(r) })).sort((x, y) => y.b.eff - x.b.eff);
    // best zone only: skip limited-time zones unless the mineral only drops there
    // Abyssal Depth is a normal always-open zone; only The Void and event islands count as limited
    if (minQ && !nameHit(m.n)) zs = [];
    if (zoneQ) zs = zs.filter((z) => z.r.loc.toLowerCase().includes(q));
    // limited-time zones (The Void and event islands) go to the bottom, and best-zone mode only picks them when there's nothing else
    {
      const reg = zs.filter((z) => !LIMITED_ZONES.test(z.r.loc)),
        ltd = zs.filter((z) => LIMITED_ZONES.test(z.r.loc));
      zs = reg.concat(ltd);
      if (best) zs = (reg.length ? reg : ltd).slice(0, 1);
    }
    if (zs.length) by.set(m, zs);
    else by.delete(m);
  });
  let mins = [...by.keys()];
  mins.sort(
    pageState.sort === "az"
      ? (a, b) => a.n.localeCompare(b.n)
      : (a, b) => RARITY_ORDER.indexOf(a.r) - RARITY_ORDER.indexOf(b.r) || a.n.localeCompare(b.n),
  );
  const rows = [...by.values()].flat();
  const zones = new Set(rows.map((z) => z.r.loc));
  VIEW_BEST = best;
  byId("count").textContent = rows.length
    ? best
      ? `Showing ${formatNumber(mins.length, 0)} mineral${mins.length === 1 ? "" : "s"}, each in its best zone`
      : `Showing ${formatNumber(mins.length, 0)} mineral${mins.length === 1 ? "" : "s"} across ${formatNumber(zones.size, 0)} zones`
    : "";
  if (rows.length && pageState.desert === false)
    byId("count").textContent += ", desert and Pharaoh's Tomb left out";
  VIEW = { mins, by };
  const shown = mins.slice(0, LIMIT);
  byId("rows").innerHTML = rows.length
    ? shown
        .map((m) => {
          const zs = by.get(m);
          return zs
            .map(
              ({ r, b }, i) =>
                `<tr class="${i ? "" : "first"}"><td class="mcell">${i ? "" : `<span class="mn mlink" data-mineral="${escapeHtml(m.n)}" title="Open ${escapeHtml(m.n)}">${m.ic ? `<img src="${m.ic}" alt="" loading="lazy">` : ""}<span><b>${escapeHtml(m.n)}</b><br><span class="rr" style="--rc:${rarityColor(m.r)}">${m.r}</span>${enchTag(m.r)}</span></span>`}</td><td class="zcell" data-l="Zone"><span class="lk" data-location="${escapeHtml(baseLoc(r.loc))}">${escapeHtml(r.loc)}</span>${LIMITED_ZONES.test(r.loc) ? ' <span class="ltd">limited time</span>' : ""}</td><td data-l="Best luck cap">${b.cap == null ? `<span class="cap none">No cap</span>` : `<span class="cap">${formatNumber(b.cap, 0)}</span>`}</td><td class="bl" data-l="Best luck">${peakCell(r)}</td><td class="num" data-l="Chance per mineral">${oneInText(b.eff)}</td><td data-l="Compared to your luck">${gain(b, r)}</td></tr>`,
            )
            .join("");
        })
        .join("")
    : `<tr><td colspan="6" class="hint">${pageState.desert === false ? "Nothing matches outside the desert. Tick “Count the desert” to see desert and Pharaoh's Tomb zones too." : "Nothing matches. Try another search or turn a rarity back on."}</td></tr>`;
  byId("more").innerHTML =
    mins.length > LIMIT
      ? `<button type="button" class="btn" id="moreBtn">Show ${formatNumber(Math.min(STEP, mins.length - LIMIT), 0)} more minerals</button>`
      : "";
}
byId("q").value = pageState.q;
byId("luck").value = pageState.luck;
byId("bestOnly").checked = !!pageState.bestOnly;
byId("bestOnly").addEventListener("change", () => {
  pageState.bestOnly = byId("bestOnly").checked;
  save();
  render();
});
byId("desertOn").checked = pageState.desert !== false;
byId("desertOn").addEventListener("change", () => {
  pageState.desert = byId("desertOn").checked;
  save();
  render();
});
byId("enchOn").checked = enchantOn;
byId("enchOn").addEventListener("change", () => {
  enchantOn = byId("enchOn").checked;
  try {
    localStorage.setItem("pt-ench", enchantOn ? "1" : "0");
  } catch (e) {}
  render();
});

byId("luck").addEventListener("input", () => {
  const v = +byId("luck").value;
  if (v > 0) {
    pageState.luck = v;
    save();
    render();
  }
});
byId("fromCalc").onclick = async () => {
  let t = null;
  try {
    t = await window.parent.ptGetTotals();
  } catch (e) {}
  if (!t || !(t.Luck > 0)) {
    byId("count").textContent = "Couldn't read My setup. Open it once and set up your gear.";
    return;
  }
  pageState.luck = Math.round(t.Luck);
  byId("luck").value = pageState.luck;
  save();
  render();
};
byId("q").addEventListener("input", () => {
  pageState.q = byId("q").value;
  LIMIT = STEP;
  render();
});
// suggestions while you type: pick a mineral or zone, or just keep typing to filter
const ZONE_NAMES = [...new Set(ROWS.map((r) => r.loc))].sort((a, b) => a.localeCompare(b));
const MINERAL_NAMES = [...new Set(ROWS.map((r) => r.m))];
const autocomplete = makeAutocomplete({
  inp: byId("q"),
  free: true,
  items: MINERAL_NAMES.map((m) => ({ n: m.n, tag: "Mineral", ic: m.ic, col: rarityColor(m.r) })).concat(
    ZONE_NAMES.map((n) => ({ n, tag: "Zone" })),
  ),
  icon: () => {
    const m = MINERAL_NAMES.find((m) => m.n.toLowerCase() === pageState.q.trim().toLowerCase());
    return m && m.ic;
  },
  pick: (x) => {
    pageState.q = x.n;
    LIMIT = STEP;
    render();
  },
});
document.addEventListener("click", (e) => {
  const rb = e.target.closest("[data-r]");
  if (rb) {
    const r = rb.dataset.r,
      here = [...document.querySelectorAll("#rarF [data-r]")].map((b) => b.dataset.r);
    let shown = here.filter((x) => !pageState.hideR.includes(x));
    shown =
      shown.length === here.length ? [r] : shown.includes(r) ? shown.filter((x) => x !== r) : [...shown, r];
    pageState.hideR =
      !shown.length || shown.length === here.length ? [] : RARITY_ORDER.filter((x) => !shown.includes(x));
    save();
    render();
    return;
  }
  if (e.target.closest("[data-rall]")) {
    pageState.hideR = [];
    save();
    render();
    return;
  }
  if (e.target.closest("[data-rnone]")) {
    pageState.hideR = RARITY_ORDER.slice();
    save();
    render();
    return;
  }
  const sb = e.target.closest("[data-sort]");
  if (sb) {
    pageState.sort = sb.dataset.sort;
    save();
    render();
    return;
  }
  if (e.target.closest("#moreBtn")) {
    LIMIT += STEP;
    render();
  }
});
// ---- save what's listed (all of it, not just the first page) as an image ----
function toast(t) {
  const d = document.createElement("div");
  d.className = "toast";
  d.setAttribute("role", "status");
  d.textContent = t;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2200);
}
const RARITY_HEX = {
  Ascended: "#ffd36b",
  Exotic: "#f17ad6",
  Mythic: "#f0687f",
  Legendary: "#f2b53a",
  Epic: "#b880ee",
  Rare: "#68a6f0",
  Uncommon: "#6cc46e",
  Common: "#a3adb8",
};
const MAXROWS = 25;
// a proper, capitalised name for the image: the mineral or zone you searched for, as the game writes it
function imgName() {
  const q = pageState.q.trim();
  if (!q) return pageState.bestOnly ? "Best zone for each mineral" : "Luck caps by zone";
  const ql = q.toLowerCase();
  const exact = VIEW.mins.find((m) => m.n.toLowerCase() === ql);
  if (exact) return exact.n;
  if (VIEW.mins.length === 1) return VIEW.mins[0].n;
  const zs = [...new Set([...VIEW.by.values()].flat().map((z) => z.r.loc))].filter((l) =>
    l.toLowerCase().includes(ql),
  );
  const bz = [...new Set(zs.map(baseLoc))];
  if (bz.length === 1) return bz[0];
  return q.replace(/\b\w/g, (ch) => ch.toUpperCase());
}
byId("toImg").onclick = () =>
  ptExportSave(pageState.q.trim() ? imgName() + " luck caps" : "Luck caps", {
    toast,
    empty: "Nothing to save. Change the search or filters.",
  });
window.ptOpenFor = (kind, name) => {
  pageState.q = name;
  byId("q").value = name;
  LIMIT = STEP;
  render();
};
window.ptRefresh = () => {};
render();

wireLuckMultipliers(() => render());
window.ptYouChanged = () => window.ptRefresh();
