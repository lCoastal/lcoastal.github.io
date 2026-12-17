// Pans, Shovels and Sluices: one page with three tabs (the Database tab strip switches them).
// the items and their pictures come from the shared data (src/data/gear.js, locs.js)
const gameData = (() => {
  try {
    return window.parent.PTDATA || null;
  } catch (e) {
    return null;
  }
})() || { gear: { pans: [], shovels: [], sluices: [], img: {}, upg: {} }, locs: [] };
const KINDS = ["pans", "shovels", "sluices"];
const PAGE = {
  pans: ["Pans", "Every pan with its luck, capacity, shake stats and passive.", "Pan"],
  shovels: ["Shovels", "Every shovel with its dig strength, dig speed and toughness.", "Shovel"],
  sluices: ["Sluices", "Every sluice with its luck, capacity and Mad Scientist upgrades.", "Sluice"],
};
const CONFIGS = {
  pans: {
    stats: [
      ["luck", "Luck"],
      ["capacity", "Capacity"],
      ["strength", "Shake Strength", "Shake Str."],
      ["speed", "Shake Speed", "Shake Spd."],
    ],
    passive: true,
  },
  shovels: {
    stats: [
      ["strength", "Dig Strength", "Dig Str."],
      ["speed", "Dig Speed", "Dig Spd."],
      ["toughness", "Toughness"],
    ],
    passive: true,
  },
  sluices: {
    stats: [
      ["luck", "Luck"],
      ["capacity", "Capacity"],
      ["efficiency", "Efficiency"],
      ["toughness", "Toughness"],
    ],
    passive: false,
    upg: true,
  },
};
const escapeHtml = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const parseNum = (v) => {
  const s = String(v ?? "").replace(/,/g, "");
  const n = parseFloat(s);
  return isNaN(n) ? null : s.endsWith("%") ? n / 100 : n;
};
const formatNumber = (n) => (n == null ? "-" : n.toLocaleString("en-US", { maximumFractionDigits: 2 }));
const rarityColor = (r) => "var(--c-" + String(r).toLowerCase() + ")";
const LOCS = new Set(gameData.locs.map((x) => x.n));
const ALIAS = {
  "Rubble Creek": "Rubble Creek Sands",
  "The Magma Furnace": "Magma Furnace",
  "Crystal Caverns": "Crystal Cavern River",
};
const locHtml = (l) => {
  const t = ALIAS[l] || l;
  return LOCS.has(t)
    ? `<span class="lk" data-location="${escapeHtml(t)}" title="Ctrl+click to open this location">${escapeHtml(l)}</span>`
    : escapeHtml(l);
};
const CURRENCIES = [
  ["candy", "Candy"],
  ["ornament", "Ornaments"],
  ["heart crystal", "Heart Crystals"],
  ["heart crystals", "Heart Crystals"],
  ["eggs", "Eggs"],
];
// one record per item with numbers parsed once, per kind, made the first time that kind is shown
const ITEMS_BY_KIND = {};
function itemsOf(kind) {
  if (ITEMS_BY_KIND[kind]) return ITEMS_BY_KIND[kind];
  const cfg = CONFIGS[kind];
  let raw = (gameData.gear[kind] || []).slice();
  try {
    raw = raw.concat((window.parent.PTCUSTOM || {})[kind] || []);
  } catch (e) {}
  return (ITEMS_BY_KIND[kind] = raw.map((x, i) => {
    if (/^Given to the player/.test(x.location)) x = { ...x, location: "Starter item" };
    const ev = !/^(List of|Main)/.test(x.section);
    let price = parseNum(x.price),
      cur = "$";
    if (x.price === "Free") {
      price = 0;
      cur = "free";
    }
    if (price == null) {
      const c = CURRENCIES.find(([k]) => x[k] != null);
      if (c) {
        price = parseNum(x[c[0]]);
        cur = c[1];
      }
    }
    const s = {};
    cfg.stats.forEach(([k]) => (s[k] = parseNum(x[k])));
    return { ...x, i, ev, price, cur, s, img: gameData.gear.img[x.image] || "" };
  }));
}
const priceHtml = (x) =>
  x.cur === "free"
    ? "Free<small>starter</small>"
    : x.cur === "$"
      ? "$" + formatNumber(x.price)
      : `${formatNumber(x.price)}<small>${escapeHtml(x.cur)}</small>`;
const passiveHtml = (p) =>
  p
    ? p
        .split(/,\s*(?![^(]*\))/)
        .map((t) => t.replace(/^([+\-−]?\d+(?:\.\d+)?%)/, (m) => `<em>${m.replace("-", "−")}</em>`))
        .map((t) => `<span class="${/^<em>−/.test(t) ? "neg" : ""}">${t}</span>`)
        .join(", ")
    : '<span class="none">-</span>';

const Store = {
  get: (n) => {
    try {
      return window.parent.ptStore.get(n);
    } catch (e) {
      return {};
    }
  },
  toggle: (n, k) => {
    try {
      window.parent.ptStore.toggle(n, k);
    } catch (e) {}
  },
};
const tgHtml = (n) => {
  const s = Store.get(n);
  return `<span class="tg"><button type="button" class="fav" data-tg="fav" data-name="${escapeHtml(n)}" aria-pressed="${!!s.fav}" title="Favourite" aria-label="Favourite ${escapeHtml(n)}">★</button><button type="button" class="own" data-tg="own" data-name="${escapeHtml(n)}" aria-pressed="${!!s.own}" title="I own this" aria-label="Owned: ${escapeHtml(n)}">✓</button></span>`;
};
document.addEventListener(
  "click",
  (e) => {
    const b = e.target.closest("[data-tg]");
    if (!b) return;
    e.stopPropagation();
    Store.toggle(b.dataset.name, b.dataset.tg);
  },
  true,
);
let onlyFav = false,
  onlyOwn = false;
window.ptStoreChanged = () => {
  document
    .querySelectorAll("[data-tg]")
    .forEach((b) => b.setAttribute("aria-pressed", String(!!Store.get(b.dataset.name)[b.dataset.tg])));
  if (onlyFav || onlyOwn) render();
};

// the kind being shown, and its sort and filter (each kind keeps its own, saved as before under pg-pans, pg-shovels, pg-sluices)
let KIND = "pans",
  config = CONFIGS.pans,
  ITEMS = [],
  upgrades = {},
  COLS = [],
  sortKey = "order",
  sortDir = 1,
  showEv = true;
const searchInput = document.getElementById("q"),
  list = document.getElementById("list"),
  eventButton = document.getElementById("evBtn");
const save = () => {
  try {
    localStorage.setItem("pg-" + KIND, JSON.stringify({ k: sortKey, d: sortDir, ev: showEv }));
  } catch (e) {}
};
const sortValue = (x, k) =>
  k === "order"
    ? x.i
    : k === "name"
      ? x.name.toLowerCase()
      : k === "price"
        ? x.cur === "$" || x.cur === "free"
          ? x.price
          : 1e30 + x.price
        : k === "pts"
          ? upgrades[x.name]
            ? upgrades[x.name].points
            : -1
          : k === "passive"
            ? x.passive || "~"
            : k === "location"
              ? x.location
              : (x.s[k] ?? -1);

// shorter column names for phones
const SHORT = {
  "Capacity": "Cap.",
  "Efficiency": "Eff.",
  "Toughness": "Tough.",
  "Shake Str.": "Str.",
  "Shake Spd.": "Spd.",
  "Dig Str.": "Str.",
  "Dig Spd.": "Spd.",
  "Shake Strength": "Str.",
  "Shake Speed": "Spd.",
  "Dig Strength": "Str.",
  "Dig Speed": "Spd.",
};
function table(rows, ev) {
  const max = {};
  config.stats.forEach(([k]) => (max[k] = Math.max(...rows.map((r) => r.s[k] ?? 0))));
  const head = COLS.map(([k, l, c]) =>
    k === "order"
      ? '<th scope="col" aria-label="Icon"></th>'
      : `<th scope="col" class="${c}" aria-sort="${sortKey === k ? (sortDir > 0 ? "ascending" : "descending") : "none"}"><button type="button" data-sort="${k}" title="Sort by ${l}"><span class="hl">${l}</span><span class="hs">${SHORT[l] || l}</span>${sortKey === k ? `<span class="ar">${sortDir > 0 ? "▲" : "▼"}</span>` : '<span class="ar idle" aria-hidden="true">⇅</span>'}</button></th>`,
  ).join("");
  const body = rows
    .map((x) => {
      const u = upgrades[x.name];
      return `<tr tabindex="0" data-open="${x.i}">
    <td class="ic"><div class="icon">${x.img ? `<img src="${x.img}" alt="" width="42" height="42" loading="lazy">` : ""}</div></td>
    <td><div class="nm"><b>${escapeHtml(x.name)}</b>${ev ? "<span>Limited-time</span>" : ""}${tgHtml(x.name)}</div><div class="pho">${priceHtml(x)} · ${locHtml(x.location)}${config.passive && x.passive ? `<br>${passiveHtml(x.passive)}` : ""}${config.upg && u ? `<br>${u.points} upgrade pts` : ""}</div></td>
    <td class="pr">${priceHtml(x)}</td>
    ${config.stats
      .map(([k]) => {
        const v = x.s[k];
        const top = v != null && v === max[k] && rows.length > 1;
        return `<td class="n${top ? " top" : ""}" data-l="${escapeHtml((config.stats.find((z) => z[0] === k) || [])[2] || (config.stats.find((z) => z[0] === k) || [])[1])}" ${top ? 'title="Highest in this list"' : ""}>${formatNumber(v)}${v != null && max[k] ? `<span class="bar" style="width:${((v / max[k]) * 100).toFixed(1)}%"></span>` : ""}</td>`;
      })
      .join("")}
    ${config.passive ? `<td class="ps">${passiveHtml(x.passive)}</td>` : ""}
    ${config.upg ? `<td class="n upgc" data-l="Upg.">${u ? u.points + " pts" : '<span class="none">-</span>'}</td>` : ""}
    <td class="lc">${locHtml(x.location)}</td></tr>`;
    })
    .join("");
  return `<section class="grp${ev ? " ev" : ""}"><div class="gh"><b>${ev ? "Limited-time " + KIND : "Shop " + KIND}</b><span>${rows.length} ${rows.length === 1 ? "item" : "items"}${ev ? ", event currency or past events" : ", in the order you unlock them"}</span></div>
    <div class="tw"><table class="gear"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div></section>`;
}

function render() {
  const t = searchInput.value.trim().toLowerCase();
  let rows = ITEMS.filter(
    (x) =>
      (!t ||
        (x.name + " " + (x.passive || "") + " " + x.location + " " + (x.description || ""))
          .toLowerCase()
          .includes(t)) &&
      (showEv || !x.ev) &&
      (!onlyFav || Store.get(x.name).fav) &&
      (!onlyOwn || Store.get(x.name).own),
  );
  rows.sort((a, b) => {
    const A = sortValue(a, sortKey),
      B = sortValue(b, sortKey);
    return (A < B ? -1 : A > B ? 1 : 0) * sortDir || a.i - b.i;
  });
  const shop = rows.filter((x) => !x.ev),
    evs = rows.filter((x) => x.ev);
  list.innerHTML =
    (shop.length ? table(shop, false) : "") + (evs.length ? table(evs, true) : "") ||
    '<div class="empty">Nothing matches these filters.</div>';
  syncMobileSort();
  document.getElementById("count").textContent = `${rows.length} of ${ITEMS.length} ${KIND}`;
}
searchInput.addEventListener("input", render);
const favBtn = document.getElementById("favBtn"),
  ownBtn = document.getElementById("ownBtn"),
  mobileSort = document.getElementById("mSort");
favBtn.onclick = () => {
  onlyFav = !onlyFav;
  favBtn.setAttribute("aria-pressed", String(onlyFav));
  render();
};
ownBtn.onclick = () => {
  onlyOwn = !onlyOwn;
  ownBtn.setAttribute("aria-pressed", String(onlyOwn));
  render();
};
const defaultDirection = (k) => (config.stats.some((x) => x[0] === k) || k === "pts" ? -1 : 1);
function syncMobileSort() {
  if ([...mobileSort.options].some((o) => o.value === sortKey)) mobileSort.value = sortKey;
  const b = document.getElementById("dirBtn");
  b.innerHTML = sortDir > 0 ? "<b>↑</b> Ascending" : "<b>↓</b> Descending";
  b.title = "Click to sort " + (sortDir > 0 ? "descending" : "ascending");
}
document.getElementById("dirBtn").onclick = () => {
  sortDir = -sortDir;
  save();
  render();
};
mobileSort.onchange = () => {
  sortKey = mobileSort.value;
  sortDir = defaultDirection(sortKey);
  save();
  render();
};
eventButton.addEventListener("click", () => {
  showEv = !showEv;
  eventButton.setAttribute("aria-pressed", String(showEv));
  save();
  render();
});
list.addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey) return;
  const s = e.target.closest("[data-sort]");
  if (s) {
    const k = s.dataset.sort;
    const def = config.stats.some((x) => x[0] === k) || k === "pts" ? -1 : 1;
    if (sortKey === k) {
      if (sortDir === def) sortDir = -def;
      else {
        sortKey = "order";
        sortDir = 1;
      }
    } else {
      sortKey = k;
      sortDir = def;
    }
    save();
    render();
    const nb = list.querySelector(`[data-sort="${k}"]`);
    nb && nb.focus();
    return;
  }
  const r = e.target.closest("[data-open]");
  if (r) openItem(+r.dataset.open);
});
list.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches("tr[data-open]")) {
    e.preventDefault();
    openItem(+e.target.dataset.open);
  }
});

// switching tabs: Pans, Shovels or Sluices
const tabsEl = document.querySelector(".tabs");
function setKind(k) {
  if (!KINDS.includes(k)) k = "pans";
  if (!scrim.hidden) closeItem();
  KIND = k;
  config = CONFIGS[k];
  ITEMS = itemsOf(k);
  upgrades = k === "sluices" ? gameData.gear.upg : {};
  sortKey = "order";
  sortDir = 1;
  showEv = true;
  try {
    const f = JSON.parse(localStorage.getItem("pg-" + k) || "{}");
    if (f.k) sortKey = f.k;
    if (f.d) sortDir = f.d;
    if (f.ev === false) showEv = false;
  } catch (e) {}
  eventButton.setAttribute("aria-pressed", String(showEv));
  COLS = [
    ["order", "", ""],
    ["name", "Name", ""],
    ["price", "Price", "n"],
    ...config.stats.map(([s, l, sh]) => [s, sh || l, "n"]),
    ...(config.passive ? [["passive", "Passive", ""]] : []),
    ...(config.upg ? [["pts", "Upg.", "n"]] : []),
    ["location", "Location", ""],
  ];
  // phone sort picker (table headers are hidden on phones)
  mobileSort.innerHTML = COLS.filter((c) => c[0] !== "name" && c[0] !== "location" && c[0] !== "passive")
    .map(([s, l]) =>
      s === "order" ? `<option value="order">Shop order</option>` : `<option value="${s}">${l}</option>`,
    )
    .join("");
  const [title, lede] = PAGE[k];
  document.getElementById("ttl").textContent = title;
  document.getElementById("lede").textContent = lede;
  document.title = "Prospecting " + title;
  searchInput.placeholder = "Search " + k + "…";
  searchInput.setAttribute("aria-label", "Search " + k);
  KINDS.forEach((x) => {
    const b = document.getElementById("t-" + x);
    b.setAttribute("aria-selected", String(x === k));
    b.tabIndex = x === k ? 0 : -1;
  });
  try {
    localStorage.setItem("pgr-tab", k);
  } catch (e) {}
  try {
    window.parent.ptSubChanged && window.parent.ptSubChanged("gear", k);
  } catch (e) {}
  render();
}
tabsEl.addEventListener("click", (e) => {
  const b = e.target.closest("[role=tab]");
  if (b) setKind(b.id.slice(2));
});
window.ptOpenTab = (k) => {
  if (k !== KIND || !ITEMS.length) setKind(k);
};

// pop-up
const scrim = document.getElementById("scrim"),
  page = document.getElementById("page");
let lastFocus = null;
function openItem(i) {
  const x = ITEMS[i];
  if (!x) return;
  try {
    window.ptRecent && ptRecent(PAGE[KIND][2], x.name);
  } catch (e) {}
  const prev = x.ev ? null : ITEMS.filter((y) => !y.ev && y.i < x.i).pop();
  const u = upgrades[x.name];
  page.className = "page" + (x.ev ? " ev" : "");
  page.innerHTML = `<div class="ph"><div class="icon">${x.img ? `<img src="${window.ptBig ? ptBig(x.img) : x.img}" alt="" width="120" height="120">` : ""}</div>
      <div><span class="sub">${x.ev ? "Limited-time" : "Shop"}</span><h2 id="pname">${escapeHtml(x.name)}</h2></div>
      <div class="pv">${x.cur === "free" ? "Free" : x.cur === "$" ? "$" + formatNumber(x.price) : formatNumber(x.price) + " " + escapeHtml(x.cur)}<small>${locHtml(x.location)}</small></div>
      <button type="button" class="close" id="pclose">Close</button></div>
    ${x.description && x.description !== "..." ? `<p class="desc">${escapeHtml(x.description)}</p>` : ""}
    <div>${tgHtml(x.name)}</div>
    <div class="psec"><h3>Stats${prev ? ` <span data-lx="l-e31b5f">change from ${escapeHtml(prev.name)}</span>` : ""}</h3>
      <div class="stats">${config.stats
        .map(([k, l]) => {
          const v = x.s[k],
            p = prev && prev.s[k];
          const d = v != null && p != null ? +(v - p).toFixed(3) : null;
          return `<div class="st"><span>${l}</span><b>${formatNumber(v)}</b>${d == null ? "" : `<small class="${d > 0 ? "up" : d < 0 ? "dn" : ""}">${d > 0 ? "+" : d < 0 ? "−" : "±"}${formatNumber(Math.abs(d))}${p ? ` (${d >= 0 ? "+" : "−"}${formatNumber(Math.abs((d / p) * 100))}%)` : ""}</small>`}</div>`;
        })
        .join("")}</div></div>
    ${
      config.passive
        ? `<div class="psec"><h3>Passive</h3>${
            x.passive
              ? `<ul class="pas">${x.passive
                  .split(/,\s*(?![^(]*\))/)
                  .map((t) => `<li>${passiveHtml(t)}</li>`)
                  .join("")}</ul>`
              : '<span class="none">No passive</span>'
          }</div>`
        : ""
    }
    ${
      config.upg
        ? `<div class="psec"><h3>Upgrades at the Mad Scientist</h3>${
            u
              ? `<p class="note">${u.points} upgrade points to spend. Most stats cost 1 point per tier for up to 10 tiers; Size Boost costs 2 per tier and Autocollect/Self-Propulsion are one-off perks.</p>
      <div class="tw"><table class="upg"><tr><th>Stat</th><th class="r">Per tier / max</th><th class="r">Cost per tier</th><th>Material</th><th class="r">Points</th></tr>
      ${u.rows
        .map(
          ([
            st,
            cost,
            mat,
            pc,
            gain,
          ]) => `<tr><td>${escapeHtml(st)}</td><td class="r">${escapeHtml(gain)}</td><td class="r">${escapeHtml(cost)}</td>
        <td><span class="mat"><span>${escapeHtml(mat)}</span></span></td><td class="r">${escapeHtml(pc)}</td></tr>`,
        )
        .join("")}</table></div>`
              : '<span class="none">This sluice can’t be upgraded.</span>'
          }</div>`
        : ""
    }
    <div class="psec"><h3>Compare</h3><div class="cmp"><select id="cmpWith" aria-label="Compare with"><option value="">Compare with another ${KIND.slice(0, -1)}…</option>${ITEMS.filter(
      (y) => y !== x,
    )
      .map((y) => `<option value="${y.i}">${escapeHtml(y.name)}</option>`)
      .join("")}</select></div><div class="tw" id="cmpOut"></div></div>`;
  document.getElementById("cmpWith").onchange = (e) => {
    const y = ITEMS[+e.target.value];
    const o = document.getElementById("cmpOut");
    if (!e.target.value) {
      o.innerHTML = "";
      return;
    }
    const rowsC = [
      [
        "Price",
        x.cur === "$" || x.cur === "free" ? x.price : null,
        y.cur === "$" || y.cur === "free" ? y.price : null,
        true,
      ],
      ...config.stats.map(([k, l]) => [l, x.s[k], y.s[k]]),
    ];
    o.innerHTML = `<table class="cmpt"><tr><th>Stat</th><th>${escapeHtml(x.name)}</th><th>${escapeHtml(y.name)}</th><th>Difference</th></tr>${rowsC
      .map(([l, a, b, isP]) => {
        const d = a != null && b != null ? +(a - b).toFixed(3) : null;
        const good = isP ? d < 0 : d > 0;
        return `<tr><td>${l}</td><td>${isP && a != null ? "$" + formatNumber(a) : formatNumber(a)}</td><td>${isP && b != null ? "$" + formatNumber(b) : formatNumber(b)}</td><td class="${d ? (good ? "up" : "dn") : ""}">${d == null ? "-" : (d > 0 ? "+" : d < 0 ? "−" : "±") + (isP ? "$" : "") + formatNumber(Math.abs(d))}</td></tr>`;
      })
      .join("")}
      ${config.passive ? `<tr><td>Passive</td><td data-lx="l-b1fa2f">${passiveHtml(x.passive)}</td><td data-lx="l-b1fa2f">${passiveHtml(y.passive)}</td><td></td></tr>` : ""}</table>`;
  };
  lastFocus = document.activeElement;
  scrim.hidden = false;
  document.getElementById("pclose").onclick = closeItem;
  document.getElementById("pclose").focus();
}
function closeItem() {
  scrim.hidden = true;
  lastFocus && lastFocus.focus && lastFocus.focus();
}
scrim.addEventListener("click", (e) => {
  if (e.target === scrim) closeItem();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !scrim.hidden) closeItem();
});
// open one item by name: ptOpenGear("shovels","Iron Shovel"); ptOpenItem looks in the tab you're on first
window.ptOpenGear = (kind, name) => {
  if (KINDS.includes(kind) && kind !== KIND) setKind(kind);
  window.ptOpenItem(name);
};
window.ptOpenItem = window.openGear = (name) => {
  const n = String(name).toLowerCase();
  let x = ITEMS.find((y) => y.name.toLowerCase() === n);
  if (!x) {
    const k = KINDS.find((k) => itemsOf(k).some((y) => y.name.toLowerCase() === n));
    if (k) {
      setKind(k);
      x = ITEMS.find((y) => y.name.toLowerCase() === n);
    }
  }
  if (x) openItem(x.i);
};
let first = "pans";
try {
  const t = localStorage.getItem("pgr-tab");
  if (KINDS.includes(t)) first = t;
} catch (e) {}
setKind(first);
