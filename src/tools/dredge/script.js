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

const byId = (id) => document.getElementById(id);
let pageState = {
  luck: null,
  cap: null,
  pph: "",
  trav: 50,
  walk: false,
  w: [
    { m: "", n: "" },
    { m: "", n: "" },
    { m: "", n: "" },
  ],
};
try {
  Object.assign(pageState, JSON.parse(localStorage.getItem("pt-dredge") || "{}"));
} catch (e) {}
try {
  const o = JSON.parse(localStorage.getItem("po-s") || "{}");
  if (!(+pageState.luck > 0)) pageState.luck = +o.luck || 1000;
  if (!(+pageState.cap > 0)) pageState.cap = +o.cap || 100;
} catch (e) {
  if (!(+pageState.luck > 0)) pageState.luck = 1000;
  if (!(+pageState.cap > 0)) pageState.cap = 100;
}
if (!Array.isArray(pageState.w) || pageState.w.length !== 3)
  pageState.w = [
    { m: "", n: "" },
    { m: "", n: "" },
    { m: "", n: "" },
  ];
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
    localStorage.setItem("pt-dredge", JSON.stringify(pageState));
  } catch (e) {}
  0;
};
const CAPS = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
// same drop model as Luck odds and Best luck cap
const LOCATION_DROPS = {};
gameData.mins.forEach((m) =>
  (m.ch || []).forEach((c) => {
    const p = parseFloat(String(c[1]).replace(/[%,]/g, "")) / 100;
    if (!(p > 0)) return;
    (LOCATION_DROPS[c[0]] = LOCATION_DROPS[c[0]] || []).push({ m, p });
  }),
);
function fullList(loc) {
  const b = baseLoc(loc);
  const own = LOCATION_DROPS[loc] || [];
  let out;
  if (b !== loc && LOCATION_DROPS[b])
    out = LOCATION_DROPS[b].filter((x) => !own.some((y) => y.m === x.m)).concat(own);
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
  return out.length < 2 ? [] : out;
}
const shareCache = {};
function shares(loc, L) {
  const k = loc + "|" + L;
  if (shareCache[k]) return shareCache[k];
  const list = fullList(loc).sort((a, b) => a.p - b.p);
  const tot = list.reduce((s, x) => s + x.p, 0);
  let c = 0;
  const f = (lo, hi, l) => Math.pow(1 - lo, l) - Math.pow(1 - hi, l);
  const out = new Map();
  list.forEach((x) => {
    const [lo, hi, sn] = tieSpan(list, x, tot);
    out.set(
      x.m,
      ((0.2891 * f(lo, hi, 1) +
        0.028 * f(lo, hi, Math.max(1, 0.04317 * L)) +
        0.1905 * f(lo, hi, Math.max(1, 0.40579 * L)) +
        0.4924 * f(lo, hi, Math.max(1, 1.74153 * L))) /
        sn) *
        rareBand(tot / x.p),
    );
  });
  return (shareCache[k] = out);
}
// places he doesn't count: the tomb veins, event areas and The Void
const NOT_COUNTED = new Set(["Pharaoh's Tomb", "Limited time"]);
const isCounted = (z) => {
  const l = gameData.locs.find((x) => x.n === baseLoc(z));
  return !!l && !NOT_COUNTED.has(l.rg);
};
// a zone that only lists one mineral itself is covered by its variant
const ZONES = Object.keys(LOCATION_DROPS).filter(
  (l) => isCounted(l) && fullList(l).length && (LOCATION_DROPS[l].length > 1 || baseLoc(l) !== l),
);
const MINS = gameData.mins
  .filter((m) => ZONES.some((z) => fullList(z).some((x) => x.m === m)))
  .sort((a, b) => a.n.localeCompare(b.n));
// type-to-search suggestions for each wanted mineral (same search box as Luck odds and Best luck cap)
const SEARCH_ITEMS = MINS.map((m) => ({ n: m.n, tag: m.r, ic: m.ic, col: rarityColor(m.r) }));
const findMin = (t) => {
  t = String(t || "")
    .trim()
    .toLowerCase();
  return t ? MINS.find((m) => m.n.toLowerCase() === t) : null;
};
// saved items that aren't minerals start empty
pageState.w = [0, 1, 2].map((i) => {
  const w = (Array.isArray(pageState.w) && pageState.w[i]) || {};
  return Object.assign({ n: "" }, w, { m: findMin(w.m) ? w.m : "" });
});
// a mineral that only drops in places he doesn't count
const onlyElsewhere = (t) => {
  const m = gameData.mins.find((x) => x.n.toLowerCase() === String(t || "").trim().toLowerCase());
  return !!m && (m.ch || []).length > 0 && !MINS.includes(m);
};
const oneInText = (p) => {
  if (!(p > 0)) return "-";
  const n = 1 / p;
  return "~1 in " + (n < 10 ? formatNumber(n, 1) : formatNumber(Math.round(n), 0));
};
const hoursFor = (pans) => {
  const pph = +pageState.pph;
  if (!(pph > 0) || !isFinite(pans)) return "";
  const h = pans / pph;
  return h * 60 < 1
    ? "under 1 min"
    : h < 1
      ? formatNumber(h * 60, 0) + " min"
      : h < 48
        ? formatNumber(h, 1) + " h"
        : formatNumber(h / 24, 1) + " days";
};
const pansText = (x) =>
  !isFinite(x) ? "-" : x < 1 ? "under 1" : x < 10 ? formatNumber(x, 1) : formatNumber(Math.round(x), 0);
const pansWords = (x) =>
  x < 1
    ? "under 1 pan"
    : (x < 10 ? formatNumber(x, 1) : formatNumber(Math.round(x), 0)) +
      (Math.round(x * 10) / 10 === 1 ? " pan" : " pans");
// best (zone, cap) for a group of wanted items: the one where the slowest item finishes first
function bestFor(group, L, per) {
  let best = null;
  ZONES.forEach((z) => {
    const fl = fullList(z);
    if (!group.every((g) => fl.some((x) => x.m === g.m))) return;
    const opts = [null, ...CAPS.filter((c) => c < L)];
    opts.forEach((cap) => {
      const Le = cap == null ? L : cap * CAP_EFFECT;
      const sh = shares(z, Le);
      let worst = 0;
      const its = group.map((g) => {
        const e = sh.get(g.m) || 0;
        const pans = e > 0 ? g.n / (e * per) : Infinity;
        worst = Math.max(worst, pans);
        return { g, e, pans };
      });
      if (
        !best ||
        worst < best.pans * (1 - 1e-9) ||
        (Math.abs(worst - best.pans) <= best.pans * 1e-9 && cap == null && best.cap != null)
      )
        best = { z, cap, pans: worst, its };
    });
  });
  return best;
}
const PARTS = {
  1: [[[0]]],
  2: [[[0, 1]], [[0], [1]]],
  3: [[[0, 1, 2]], [[0, 1], [2]], [[0, 2], [1]], [[1, 2], [0]], [[0], [1], [2]]],
};
function plan() {
  const L = Math.max(1, effLuck()),
    per = panItems(pageState.cap);
  // merge repeats of the same mineral
  const want = [];
  pageState.w.forEach((w) => {
    const m = findMin(w.m);
    const n = Math.max(0, Math.round(+w.n || 0));
    if (!m || !n) return;
    const o = want.find((x) => x.m === m);
    if (o) o.n += n;
    else want.push({ m, n });
  });
  if (!want.length) return null;
  const options = PARTS[want.length]
    .map((pt) => {
      const stops = pt.map((ix) =>
        bestFor(
          ix.map((i) => want[i]),
          L,
          per,
        ),
      );
      if (stops.some((s) => !s)) return null;
      return { stops, total: stops.reduce((t, s) => t + s.pans, 0) };
    })
    .filter(Boolean);
  if (!options.length) return { want, none: true };
  const fastest = options.reduce((a, b) => (b.total < a.total ? b : a));
  // each extra stop costs the travel time; fewer stops also wins if it's within 15% of the best
  const T = walkTime();
  options.forEach((o) => (o.cost = o.total + T * (o.stops.length - 1)));
  const cheapest = options.reduce((a, b) => (b.cost < a.cost ? b : a));
  const pick = options
    .filter((o) => o.cost <= cheapest.cost * 1.15)
    .sort((a, b) => a.stops.length - b.stops.length || a.cost - b.cost)[0];
  const one = options.find((o) => o.stops.length === 1);
  return { want, pick, fastest, one };
}
function renderWant() {
  byId("want").innerHTML = pageState.w
    .map((w, i) => {
      const m = findMin(w.m);
      const bad = w.m && !m;
      return `<div class="wrow"><span class="n">${i + 1}</span><input type="search" data-wm="${i}" value="${escapeHtml(w.m)}" placeholder="Mineral, e.g. ${["Gold", "Onyx", "Diamond"][i]}" autocomplete="off" aria-label="Item ${i + 1}"><input type="number" min="1" step="1" data-wn="${i}" value="${escapeHtml(w.n)}" placeholder="How many" aria-label="How many of item ${i + 1}"><span class="ok" id="ok${i}"></span></div>`;
    })
    .join("");
  pageState.w.forEach((_, i) => okText(i));
  byId("want")
    .querySelectorAll("[data-wm]")
    .forEach((inp) => {
      const i = +inp.dataset.wm;
      makeAutocomplete({
        inp,
        free: true,
        strict: true,
        items: SEARCH_ITEMS,
        icon: () => {
          const m = findMin(pageState.w[i].m);
          return m && m.ic;
        },
        pick: (x) => {
          pageState.w[i].m = x.n;
          save();
          okText(i);
          render();
        },
      });
    });
}
function okText(i) {
  const w = pageState.w[i];
  const m = findMin(w.m);
  const el = byId("ok" + i);
  el.className = "ok" + (w.m && !m ? " bad" : "");
  el.innerHTML =
    w.m && !m
      ? onlyElsewhere(w.m)
        ? "Only drops in the tomb, event areas or The Void"
        : "Not a mineral with known drop rates"
      : m
        ? `<span class="rr" style="--rc:${rarityColor(m.r)}">${m.r}</span>`
        : "";
}
function stopHTML(s, k, many) {
  const capH =
    s.cap == null
      ? `<span class="cap none">No cap</span>`
      : `<span class="cap">Luck cap ${formatNumber(s.cap, 0)}</span>`;
  return `<div class="stop"><div class="sh"><span>${many ? `<span class="num">${k + 1}</span>` : ""}<b><span class="lk" data-location="${escapeHtml(baseLoc(s.z))}">${escapeHtml(s.z)}</span></b></span>${capH}</div>
  <div class="items">${s.its.map((x) => `<div class="item"><span class="mn mlink" data-mineral="${escapeHtml(x.g.m.n)}" title="Open ${escapeHtml(x.g.m.n)}">${x.g.m.ic ? `<img src="${x.g.m.ic}" alt="">` : ""}<span><b>${formatNumber(x.g.n, 0)}× ${escapeHtml(x.g.m.n)}</b>${enchTag(x.g.m.r)}</span></span><span class="v">${x.pans < 1 ? "" : "~"}${pansWords(x.pans)}</span><span class="sub">${oneInText(x.e)} per mineral${hoursFor(x.pans) ? ", about " + hoursFor(x.pans) : ""}</span></div>`).join("")}</div>
  <p class="alt">This stop takes ${s.pans < 1 ? "" : "about "}<b>${pansWords(s.pans)}</b>${hoursFor(s.pans) ? ` (${hoursFor(s.pans)})` : ""}, set by its slowest item.</p></div>`;
}
// walking between zones only counts when it's switched on (off by default)
function walkTime() {
  return pageState.walk ? Math.max(0, +pageState.trav || 0) : 0;
}
function render() {
  byId("luck").value = pageState.luck;
  byId("cap").value = pageState.cap;
  byId("pph").value = pageState.pph;
  byId("trav").value = pageState.trav;
  byId("walkOn").checked = !!pageState.walk;
  byId("travFld").hidden = !pageState.walk;
  const r = plan();
  if (!r) {
    byId("plan").innerHTML = '<p class="empty">Type in at least one mineral and how many.</p>';
    return;
  }
  if (r.none) {
    byId("plan").innerHTML = '<p class="empty">No zone drops these. Check the names.</p>';
    return;
  }
  const p = r.pick;
  const many = p.stops.length > 1;
  let h = `<div class="tot"><div><span class="lab">Stops</span><b>${p.stops.length}</b></div><div><span class="lab">Pans in total</span><b>${p.total < 1 ? "" : "~"}${pansText(p.total)}</b></div>${pageState.walk ? `<div><span class="lab">Plus walking</span><b>${p.stops.length > 1 ? "~" + formatNumber((p.stops.length - 1) * walkTime(), 0) + " pans" : "none"}</b></div>` : ""}${+pageState.pph > 0 ? `<div><span class="lab">Time</span><b>${hoursFor(p.total)}</b></div>` : ""}</div>`;
  h += `<div class="stops" data-lx="l-5371db">${p.stops.map((s, k) => stopHTML(s, k, many)).join("")}</div>`;
  const notes = [];
  if (r.fastest !== p && r.fastest.stops.length > p.stops.length)
    notes.push(
      `Splitting it into ${r.fastest.stops.length} stops would be about <b>${pansWords(r.fastest.total)}</b> of panning, but ${pageState.walk ? "with the walking between zones it isn't worth it" : "that's within 15% of this plan"}, so the plan keeps it to ${p.stops.length} stop${p.stops.length > 1 ? "s" : ""}.`,
    );
  if (r.one && r.one !== p)
    notes.push(
      `Doing everything in one place (<b>${escapeHtml(r.one.stops[0].z)}</b>) would take about <b>${pansWords(r.one.total)}</b>, ${formatNumber(r.one.total / p.total, 1)}× as much panning as this plan.`,
    );
  if (!r.one && r.want.length > 1)
    notes.push("No single zone drops all of these, so it has to be more than one stop.");
  if (notes.length) h += notes.map((t) => `<p class="alt" data-lx="l-5371db">${t}</p>`).join("");
  byId("plan").innerHTML = h;
}
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.dataset.wm != null) {
    pageState.w[+t.dataset.wm].m = t.value;
    save();
    okText(+t.dataset.wm);
    render();
    return;
  }
  if (t.dataset.wn != null) {
    pageState.w[+t.dataset.wn].n = t.value;
    save();
    render();
    return;
  }
  if (["luck", "cap", "pph", "trav"].includes(t.id)) {
    pageState[t.id] = t.value;
    save();
    render();
  }
});
byId("walkOn").addEventListener("change", () => {
  pageState.walk = byId("walkOn").checked;
  save();
  render();
});
byId("fromCalc").onclick = async () => {
  let t = null;
  try {
    t = await window.parent.ptGetTotals();
  } catch (e) {}
  if (!t) {
    byId("plan").insertAdjacentHTML(
      "afterbegin",
      '<p class="alt">Couldn\'t read My setup. Open it once and set up your gear.</p>',
    );
    return;
  }
  pageState.luck = Math.round(t.Luck);
  pageState.cap = Math.round(t.Capacity) || pageState.cap;
  save();
  render();
};
window.ptOpenFor = (kind, name) => {
  if (kind !== "mineral") return;
  const i = pageState.w.findIndex((w) => !w.m);
  pageState.w[i < 0 ? 0 : i].m = name;
  save();
  renderWant();
  render();
};
// ---- save the plan as an image: one block per stop, the items to pan there and how long each takes ----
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
byId("toImg").onclick = () => {
  const r = plan();
  if (!r || r.none) {
    ptToast(r ? "No zone drops these, nothing to save" : "Type in a mineral and how many first");
    return;
  }
  ptExportSave("Dredge Master plan", {
    subtitle: `Luck ${formatNumber(Math.max(1, effLuck()), 0)} · Capacity ${formatNumber(+pageState.cap || 1, 0)}`,
  });
};
window.ptRefresh = () => {};
renderWant();
render();

byId("enchOn").checked = enchantOn;
byId("enchOn").addEventListener("change", () => {
  enchantOn = byId("enchOn").checked;
  try {
    localStorage.setItem("pt-ench", enchantOn ? "1" : "0");
  } catch (e) {}
  render();
});

wireLuckMultipliers(() => render());
window.ptYouChanged = () => window.ptRefresh();
