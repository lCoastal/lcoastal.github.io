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

const byId = (id) => document.getElementById(id);
// a first visit opens on the zone you farm, the first zone of your newest area, or the first zone in the game
const homeLoc = () => {
  const p = ptInv.prog(),
    z =
      p.farm ||
      (
        (gameData.locs || []).find((l) => l.rg === p.top && l.n !== l.rg) ||
        (gameData.locs || []).find((l) => l.rg === p.top) ||
        {}
      ).n;
  return z && gameData.mins.some((m) => (m.ch || []).some((c) => c[0] === z)) ? z : "Rubble Creek Sands";
};
let pageState = { luck: "", cap: "", pph: "", by: "loc", loc: homeLoc(), min: "Astral Spore", hideR: [] };
try {
  Object.assign(pageState, JSON.parse(localStorage.getItem("po-s") || "{}"));
} catch (e) {}
if (!Array.isArray(pageState.hideR)) pageState.hideR = [];
if (!Array.isArray(pageState.hideZ)) pageState.hideZ = [];
const RARITY_ORDER = ["Ascended", "Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"];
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
    localStorage.setItem("po-s", JSON.stringify(pageState));
  } catch (e) {}
  0;
};
// location -> [{m, p(base share), raw}] using every mineral's listed drop share there
const LOCATION_DROPS = {};
gameData.mins.forEach((m) =>
  (m.ch || []).forEach((c) => {
    const l = c[0];
    const p = parseFloat(String(c[1]).replace(/[%,]/g, "")) / 100;
    if (!(p > 0)) return;
    (LOCATION_DROPS[l] = LOCATION_DROPS[l] || []).push({ m, p, raw: c });
  }),
);
const LOCS = Object.keys(LOCATION_DROPS)
  .filter((l) => fullList(l).length)
  .sort((a, b) => a.localeCompare(b));
const MINS = gameData.mins
  .filter((m) => (m.ch || []).length)
  .map((m) => m.n)
  .sort((a, b) => a.localeCompare(b));
// rarest first, so each ore's roll window sits after all rarer ones
// a spot like "X (inside Firefly Zones)" only lists the minerals that change there; fill in the rest from X itself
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
    const q =
      ((0.2891 * f(lo, hi, 1) +
        0.028 * f(lo, hi, Math.max(1, 0.04317 * L)) +
        0.1905 * f(lo, hi, Math.max(1, 0.40579 * L)) +
        0.4924 * f(lo, hi, Math.max(1, 1.74153 * L))) /
        sn) *
      rareBand(tot / x.p);
    return { ...x, base: x.p / tot, eff: Math.min(1, q) };
  });
}
const perPan = () => panItems(pageState.cap);
// chances written as "1 in N", as a percentage, or both (picked with the 1 in / % / Both buttons)
const pctTxt = (p) => {
  const v = p * 100;
  return (
    (v >= 10
      ? formatNumber(v, 1)
      : v >= 1
        ? formatNumber(v, 2)
        : v >= 0.01
          ? formatNumber(v, 3)
          : Number(v.toPrecision(2)).toLocaleString("en-US", { maximumFractionDigits: 20 })) + "%"
  );
};
const oneTxt = (p) => {
  const n = 1 / p;
  return `~1 in ${n < 10 ? formatNumber(n, 1) : formatNumber(Math.round(n), 0)}`;
};
const oneInTxt = (p) => {
  if (!(p > 0)) return "-";
  const m = pageState.fmt || "one";
  if (m === "pct") return pctTxt(p);
  if (m === "both") return `${oneTxt(p)}<span class="pc2">${pctTxt(p)}</span>`;
  return oneTxt(p);
};
// pans per hour: worked out from the four speed stats when they're all filled in (the same timing as Pan speed), otherwise what you typed
const SPEED_STATS = ["dstr", "dspd", "sstr", "sspd"];
const panSpeed = () => {
  const v = SPEED_STATS.map((k) => +pageState[k]),
    C = +pageState.cap;
  if (!(C > 0) || v.some((x) => !(x > 0))) return null;
  const [ds, dv, ss, sv] = v,
    digs = Math.min(Math.ceil(C), Math.ceil(C / digFill(ds))),
    shakes = Math.min(Math.ceil(C), Math.ceil(C / ss)),
    T = digs * 143.9 * Math.pow(dv, -0.9324) + shakes / ((23.514 * sv) / (442.88 + sv)) + 1.15;
  return { digs, shakes, T, pph: 3600 / T };
};
const pansPerHour = () => {
  const p = panSpeed();
  return p ? p.pph : +pageState.pph;
};
const hoursFor = (pans) => {
  const pph = pansPerHour();
  if (!(pph > 0)) return "-";
  const h = pans / pph;
  return h * 60 < 1
    ? "under 1 min"
    : h < 1
      ? formatNumber(h * 60, 0) + " min"
      : h < 48
        ? formatNumber(h, 1) + " h"
        : formatNumber(h / 24, 1) + " days";
};
// a mineral's zones, best first (The Void last), and the ones you picked to show (S.hideZ: zones turned off)
const minRows = (L) => {
  const m = MINERAL_BY_NAME[pageState.min.toLowerCase()];
  return ((m && m.ch) || [])
    .map((c) => c[0])
    .filter((l) => LOCATION_DROPS[l])
    .map((l) => ({ l, s: shares(l, L).find((x) => x.m === m) }))
    .filter((x) => x.s)
    .sort((a, b) => /Void/.test(a.l) - /Void/.test(b.l) || b.s.eff - a.s.eff);
};
const shownRows = (rows) => rows.filter((x) => !pageState.hideZ.includes(x.l));
const bestOf = (rows) => rows.find((x) => !/Void/.test(x.l)) || rows[0];
function rowHtml(name, img, r, s) {
  const pp = 1 - Math.pow(1 - s.eff, perPan());
  const pans = pp > 0 ? 1 / pp : Infinity;
  return `<tr><td>${name}</td><td data-l="Base">${oneInTxt(s.base)}</td><td data-l="Per ore" class="${s.eff > s.base ? "up" : ""}">${oneInTxt(s.eff)}</td><td data-l="Per pan">${oneInTxt(pp)}</td>${pansPerHour() > 0 ? `<td data-l="Time">${isFinite(pans) ? hoursFor(pans) : "-"}</td>` : ""}</tr>`;
}
function render() {
  byId("luck").value = pageState.luck;
  byId("cap").value = pageState.cap;
  SPEED_STATS.forEach((k) => (byId(k).value = pageState[k] || ""));
  {
    const p = panSpeed(),
      f = SPEED_STATS.filter((k) => +pageState[k] > 0).length,
      i = byId("pph");
    i.disabled = !!p;
    i.value = p ? Math.round(p.pph) : pageState.pph;
    i.title = p ? "Worked out from your pan speed below. Clear a speed box to type your own" : "";
    byId("spdNote").innerHTML = p
      ? `<b>${formatNumber(p.digs, 0)} dig${p.digs === 1 ? "" : "s"} and ${formatNumber(p.shakes, 0)} shake${p.shakes === 1 ? "" : "s"}</b>, about ${formatNumber(p.T, 2)} s a pan: <b>${formatNumber(p.pph, 0)} pans per hour</b>, used for the Time column. No walking, selling or ping, so real play is slower.`
      : f
        ? "Fill in all four, and your pan capacity, to work out the time."
        : "Fill in all four to get the time without typing your pans per hour. The same timing as Pan speed.";
    if (p || f) byId("spdBox").open = true;
  }
  document
    .querySelectorAll("[data-fmt]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.fmt === (pageState.fmt || "one"))));
  document.body.classList.toggle("fmt-both", pageState.fmt === "both");
  if (pageState.by !== "min") pageState.by = "loc";
  if (!LOCS.includes(pageState.loc)) pageState.loc = LOCS[0];
  if (!MINS.includes(pageState.min)) pageState.min = MINS[0];
  try {
    autocomplete.sync();
  } catch (e) {}
  byId("perPan").textContent =
    +pageState.cap > 0
      ? `About ${formatNumber(perPan(), 1)} mineral${+perPan().toFixed(1) === 1 ? "" : "s"} per pan at ${formatNumber(+pageState.cap, 0)} capacity.`
      : "Type your pan capacity above. Until then, per pan counts 1 mineral.";
  const L = Math.max(1, effLuck());
  const head = `<thead><tr><th>${pageState.by === "loc" ? "Mineral" : "Location"}</th><th>Base chance</th><th>Per mineral</th><th>Per pan</th>${pansPerHour() > 0 ? "<th>Time</th>" : ""}</tr></thead>`;
  byId("rarF").hidden = pageState.by !== "loc";
  if (pageState.by === "loc") {
    const all = shares(pageState.loc, L);
    const here = RARITY_ORDER.filter((r) => all.some((x) => x.m.r === r));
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
    const rows = all.filter((s) => !pageState.hideR.includes(s.m.r));
    rows.sort((a, b) => RARITY_ORDER.indexOf(a.m.r) - RARITY_ORDER.indexOf(b.m.r) || a.p - b.p);
    const byR = (r) => rows.filter((x) => x.m.r === r).reduce((s, x) => s + x.eff, 0);
    byId("sum").innerHTML = ["Exotic", "Mythic", "Legendary"]
      .filter((r) => !pageState.hideR.includes(r))
      .map(
        (r) =>
          `<div><span class="lab" style="color:${rarityColor(r)}">Any ${r}</span><b>${oneInTxt(1 - Math.pow(1 - byR(r), perPan()))}</b><span class="hint">per pan</span></div>`,
      )
      .join("");
    byId("tbl").innerHTML =
      `<table class="o">${head}<tbody>${rows.length ? "" : `<tr><td colspan="5" class="hint">No rarities picked. Turn one on above.</td></tr>`}${rows.map((s) => rowHtml(`<span class="mn mlink" data-mineral="${escapeHtml(s.m.n)}" title="Open ${escapeHtml(s.m.n)}">${s.m.ic ? `<img src="${s.m.ic}" alt="" loading="lazy">` : ""}<span><b>${escapeHtml(s.m.n)}</b><br><span class="rr" style="--rc:${rarityColor(s.m.r)}">${s.m.r}</span></span></span>`, "", s.m.r, s)).join("")}</tbody></table>`;
  }
  byId("zoneF").hidden = pageState.by !== "min";
  if (pageState.by === "min") {
    const all = minRows(L),
      rows = shownRows(all),
      allOn = rows.length === all.length;
    byId("zoneF").hidden = all.length < 2;
    byId("zoneF").innerHTML =
      `<span class="lab">Zones</span><button type="button" class="chip" data-zall aria-pressed="${allOn}">All</button>` +
      all
        .map(
          (x) =>
            `<button type="button" class="chip" data-z="${escapeHtml(x.l)}" aria-pressed="${!allOn && !pageState.hideZ.includes(x.l)}">${escapeHtml(x.l)}</button>`,
        )
        .join("");
    const best = bestOf(rows);
    byId("sum").innerHTML = best
      ? (() => {
          const pp = 1 - Math.pow(1 - best.s.eff, perPan());
          const pans = pp > 0 ? 1 / pp : Infinity;
          return `<div><span class="lab">Best place</span><b data-lx="l-6e7c5a">${escapeHtml(best.l)}</b></div><div><span class="lab">Per pan there</span><b>${oneInTxt(pp)}</b>${pansPerHour() > 0 && isFinite(pans) ? `<span class="hint">about ${hoursFor(pans)}</span>` : ""}</div>`;
        })()
      : "";
    byId("tbl").innerHTML =
      `<table class="o">${head}<tbody>${rows.length ? "" : `<tr><td colspan="5" class="hint">No zones picked. Turn one on above.</td></tr>`}${rows.map((x) => rowHtml(`<span class="lk" data-location="${escapeHtml(baseLoc(x.l))}">${escapeHtml(x.l)}</span>${/Void/.test(x.l) ? ' <span class="hint">(loot pool changes)</span>' : ""}`, "", "", x.s)).join("")}</tbody></table>`;
  }
  try {
    simDraw();
  } catch (e) {}
}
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
  const zb = e.target.closest("[data-z]");
  if (zb) {
    const z = zb.dataset.z,
      here = [...document.querySelectorAll("#zoneF [data-z]")].map((b) => b.dataset.z);
    let shown = here.filter((x) => !pageState.hideZ.includes(x));
    shown =
      shown.length === here.length ? [z] : shown.includes(z) ? shown.filter((x) => x !== z) : [...shown, z];
    pageState.hideZ =
      !shown.length || shown.length === here.length ? [] : here.filter((x) => !shown.includes(x));
    save();
    render();
    return;
  }
  if (e.target.closest("[data-zall]")) {
    pageState.hideZ = [];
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
  const f = e.target.closest("[data-fmt]");
  if (f) {
    pageState.fmt = f.dataset.fmt;
    save();
    render();
    return;
  }
});
// ---- pan simulator: rolls pans at the picked spot with the same chances as the table ----
let simulator = null;
// the simulator pans where you pick (S.simZ), or at the best of the zones shown
function simulatorSpot() {
  if (pageState.by === "loc") return pageState.loc;
  const rows = shownRows(minRows(Math.max(1, effLuck())));
  if (pageState.simZ && rows.some((x) => x.l === pageState.simZ)) return pageState.simZ;
  const b = bestOf(rows);
  return b ? b.l : LOCS[0];
}
function simZoneDraw() {
  const f = byId("simZoneF"),
    sel = byId("simZone");
  if (pageState.by === "loc") {
    f.hidden = true;
    return;
  }
  const rows = shownRows(minRows(Math.max(1, effLuck())));
  f.hidden = rows.length < 2;
  const b = bestOf(rows);
  sel.innerHTML =
    `<option value="">Best zone shown${b ? " (" + escapeHtml(b.l) + ")" : ""}</option>` +
    rows.map((x) => `<option value="${escapeHtml(x.l)}">${escapeHtml(x.l)}</option>`).join("");
  sel.value = pageState.simZ && rows.some((x) => x.l === pageState.simZ) ? pageState.simZ : "";
}
function simKey() {
  return [simulatorSpot(), Math.max(1, effLuck()), Math.max(1, +pageState.cap || 1)].join("|");
}
function simRun(n) {
  const spot = simulatorSpot(),
    L = Math.max(1, effLuck());
  const list = shares(spot, L);
  if (!list.length) return;
  simulator = { key: simKey(), spot, pans: 0, got: {}, total: 0, best: null, n };
  const cum = [];
  let t = 0;
  list.forEach((x) => {
    t += x.eff;
    cum.push(t);
  });
  const pp = perPan(),
    whole = Math.floor(pp),
    frac = pp - whole;
  const fresh = new Set();
  for (let i = 0; i < n; i++) {
    const k = whole + (Math.random() < frac ? 1 : 0);
    for (let j = 0; j < k; j++) {
      const r = Math.random() * t;
      let lo = 0,
        hi = cum.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] < r) lo = mid + 1;
        else hi = mid;
      }
      const x = list[lo];
      const nm = x.m.n;
      if (!simulator.got[nm]) fresh.add(nm);
      simulator.got[nm] = (simulator.got[nm] || 0) + 1;
      simulator.total++;
      if (!simulator.best || x.eff < simulator.best.eff) simulator.best = { n: nm, eff: x.eff };
    }
  }
  simulator.pans += n;
  simDraw();
}
function simDraw(fresh) {
  simZoneDraw();
  const out = byId("simOut");
  byId("simWhere").textContent = "At " + simulatorSpot();
  document
    .querySelectorAll("[data-sim]")
    .forEach((b) => b.classList.toggle("on", !!simulator && +b.dataset.sim === simulator.n));
  if (!simulator || simulator.key !== simKey()) {
    out.innerHTML = simulator
      ? '<p class="hint">Your luck, capacity or spot changed. Pick an amount to pan again.</p>'
      : "";
    return;
  }
  const items = Object.entries(simulator.got)
    .map(([n, c]) => ({ m: MINERAL_BY_NAME[n.toLowerCase()], c }))
    .filter((x) => x.m)
    .sort((a, b) => RARITY_ORDER.indexOf(a.m.r) - RARITY_ORDER.indexOf(b.m.r) || b.c - a.c);

  out.innerHTML = `<div class="simsum"><div><span class="lab">Pans</span><b>${formatNumber(simulator.pans, 0)}</b></div><div><span class="lab">Minerals found</span><b>${formatNumber(simulator.total, 0)}</b></div></div>
  <div class="simg">${items.map((x) => `<div class="simi${fresh && fresh.has(x.m.n) ? " new" : ""}" style="--rc:${rarityColor(x.m.r)}">${x.m.ic ? `<img src="${x.m.ic}" alt="">` : ""}<span><b>${escapeHtml(x.m.n)}</b><small style="color:${rarityColor(x.m.r)}">${escapeHtml(x.m.r)}</small></span><em>×${formatNumber(x.c, 0)}</em></div>`).join("")}</div>`;
}
const simCustom = () => {
  const n = Math.round(+byId("simN").value);
  if (!(n >= 1)) {
    byId("simN").focus();
    return;
  }
  const c = Math.min(100000, n);
  if (c !== n) byId("simN").value = c;
  simRun(c);
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-sim]");
  if (b) {
    simRun(+b.dataset.sim);
    return;
  }
  if (e.target.closest("#simGo")) simCustom();
});
byId("simZone").addEventListener("change", () => {
  pageState.simZ = byId("simZone").value;
  save();
  simDraw();
});
byId("simN").addEventListener("keydown", (e) => {
  if (e.key === "Enter") simCustom();
});
// ---- search box: type part of a location or mineral name, then pick from the list ----
const autocomplete = makeAutocomplete({
  inp: byId("pick"),
  items: LOCS.map((n) => ({ k: "loc", n, tag: "Location" })).concat(
    MINS.map((n) => {
      const m = MINERAL_BY_NAME[n.toLowerCase()];
      return { k: "min", n, tag: "Mineral", ic: m && m.ic, col: m && rarityColor(m.r) };
    }),
  ),
  cur: () => (pageState.by === "loc" ? pageState.loc : pageState.min),
  icon: () => {
    if (pageState.by !== "min") return null;
    const m = MINERAL_BY_NAME[pageState.min.toLowerCase()];
    return m && m.ic;
  },
  pick: (x) => {
    if (x.k === "loc") {
      pageState.by = "loc";
      pageState.loc = x.n;
    } else {
      pageState.by = "min";
      pageState.min = x.n;
    }
    save();
    render();
  },
});
["luck", "cap", "pph", ...SPEED_STATS].forEach((k) =>
  byId(k).addEventListener("input", () => {
    pageState[k] = byId(k).value;
    save();
    render();
  }),
);
byId("fromCalc").onclick = async () => {
  let t = null;
  try {
    t = await window.parent.ptGetTotals();
  } catch (e) {}
  if (!t) {
    byId("perPan").textContent = "Couldn't read My setup. Open it once and set up your gear.";
    return;
  }
  pageState.luck = Math.round(t.Luck);
  pageState.cap = Math.round(t.Capacity) || pageState.cap;
  [
    ["dstr", "Dig Strength"],
    ["dspd", "Dig Speed"],
    ["sstr", "Shake Strength"],
    ["sspd", "Shake Speed"],
  ].forEach(([k, n]) => {
    if (+t[n] > 0) pageState[k] = Math.round(t[n]);
  });
  save();
  render();
};
// ---- save the current table as an image (no page controls, just the results) ----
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
byId("toImg").onclick = () =>
  ptExportSave((pageState.by === "loc" ? pageState.loc : pageState.min) + " odds", { toast });
window.ptOpenFor = (kind, name) => {
  if (kind === "mineral") {
    pageState.by = "min";
    pageState.min = name;
  } else {
    pageState.by = "loc";
    pageState.loc = name;
  }
  save();
  render();
};
window.ptRefresh = () => {};
render();

wireLuckMultipliers(() => render());
window.ptYouChanged = () => window.ptRefresh();
