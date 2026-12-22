// the shared game data (src/data/)
const gameData = (() => {
  try {
    return window.parent.PTDATA || null;
  } catch (e) {
    return null;
  }
})() || { mins: [], mods: [], museumOrder: [] };

// Random names: one adjective + one noun, drawn fresh on every page load
const randomName = () => "";
const PAGE_NAME = randomName();
const ORDER = ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"];
const SLOTS = { Exotic: 1, Mythic: 2, Legendary: 3, Epic: 3, Rare: 3, Uncommon: 3, Common: 3 };
const STATS = [
  "Luck",
  "Size Boost",
  "Sell Boost",
  "Capacity",
  "Modifier Boost",
  "Dig Strength",
  "Shake Strength",
  "Dig Speed",
  "Shake Speed",
  "Walk Speed",
];
const MUSEUM_RARITY_BONUS = {
  Common: 0.0051,
  Uncommon: 0.0075,
  Rare: 0.0125,
  Epic: 0.02,
  Legendary: 0.03,
  Mythic: 0.05,
  Exotic: 0.08,
};
const MODS = gameData.mods;
// every museum mineral: [name, rarity, max-boost kg, boosts], from the shared data (src/data/mins.js, museumOrder.js)
const MUSEUM_MINERALS = (() => {
  const M = Object.fromEntries(gameData.mins.map((m) => [m.n, m]));
  return gameData.museumOrder.filter((n) => M[n] && M[n].mu).map((n) => [n, M[n].r, M[n].mu.kg, M[n].mu.b]);
})();
const MUSEUM_BY_NAME = Object.assign(
  Object.create(null),
  Object.fromEntries(MUSEUM_MINERALS.map((d) => [d[0], d])),
);
const MODIFIER_BY_NAME = Object.assign(Object.create(null), Object.fromEntries(MODS.map((m) => [m[0], m])));
const blank = () =>
  Object.fromEntries(ORDER.map((r) => [r, Array.from({ length: SLOTS[r] }, () => ({ m: null, u: "None" }))]));
// every board goes through the shared check (src/shell/js/14-museum-boards.js): real minerals only, each one once
const cleanBoard = (b, strict) => window.parent.ptCleanBoard(b, strict);
const leftOut = (l) =>
  l.length ? `. Left out: ${l.slice(0, 3).join(", ")}${l.length > 3 ? ` and ${l.length - 3} more` : ""}` : "";
const loadBoard = (k) => {
  try {
    return cleanBoard(JSON.parse(localStorage.getItem(k) || "null")).b;
  } catch (e) {
    return blank();
  }
};
let boardA = loadBoard("mp-board"),
  boardB = loadBoard("mp-board-b");
let HIDE = false;
try {
  HIDE = localStorage.getItem("mp-cmp-hide") === "1";
} catch (e) {}
let compareMode = false,
  activeSide = "A",
  NAMES = { A: "", B: "" };
try {
  compareMode = localStorage.getItem("mp-cmp") === "1";
  Object.assign(NAMES, JSON.parse(localStorage.getItem("mp-cmp-names") || "{}"));
} catch (e) {}
const boardFor = (side) => (side === "B" ? boardB : boardA);
const setBoard = (side, b) => {
  if (side === "B") boardB = b;
  else boardA = b;
};
const save = () => {
  try {
    localStorage.setItem("mp-board", JSON.stringify(boardA));
    localStorage.setItem("mp-board-b", JSON.stringify(boardB));
    localStorage.setItem("mp-cmp", compareMode ? "1" : "0");
    localStorage.setItem("mp-cmp-names", JSON.stringify(NAMES));
    localStorage.setItem("mp-cmp-hide", HIDE ? "1" : "0");
  } catch (e) {}
};
// a board sent from the Best museum
window.ptReloadLoadouts = () => {
  try {
    const x = JSON.parse(localStorage.getItem("mp-loadouts") || "[]");
    savedMuseums = isValidLoadout(x);
  } catch (e) {}
  renderSaved();
};
// a board sent to compare: goes into Museum B, compare mode on
window.ptLoadCompare = (bd, name) => {
  boardB = cleanBoard(bd).b;
  NAMES.B = name || "Improved";
  compareMode = true;
  activeSide = "B";
  save();
  renderBoard();
  try {
    toast("Loaded into Museum B");
  } catch (e) {}
};
window.ptLoadBoard = (bd, name) => {
  boardA = cleanBoard(bd).b;
  activeName = null;
  try {
    document.getElementById("lname").value = name || "";
  } catch (e) {}
  save();
  renderBoard();
  try {
    renderSaved();
  } catch (e) {}
  try {
    toast("Loaded the suggested museum");
  } catch (e) {}
};
const rarityColor = (r) => "var(--c-" + r.toLowerCase() + ")";
const round4 = (v) => Math.round(v * 10000) / 10000;
const formatMultiplier = (v) => (v < 0 ? "−" : "+") + round4(Math.abs(v)) + "×";
// museum totals multiply the stat, so show them as the final multiplier (a +3.125 bonus is ×4.125)
const formatTotalMultiplier = (v) => round4(1 + v) + "×";

// "Any" mineral = any mineral of that rarity (no mineral boost counted, the mutation still counts).
// Mutations can also be "Any" (any modifier, nothing counted) or "Any of: A/B/C" (counts the weakest of those, so totals are a safe minimum).
const anyOfList = (u) =>
  String(u || "").startsWith("Any of: ")
    ? String(u)
        .slice(8)
        .split("/")
        .map((x) => x.trim())
        .filter((x) => MODIFIER_BY_NAME[x])
    : [];
function modOf(u) {
  u = u || "None";
  if (MODIFIER_BY_NAME[u]) return MODIFIER_BY_NAME[u];
  if (u === "Any") return ["Any", [], 1, ""];
  const l = anyOfList(u);
  if (l.length)
    return l
      .map((x) => MODIFIER_BY_NAME[x])
      .reduce((a, b) => (b[1].length * b[2] < a[1].length * a[2] ? b : a));
  return MODIFIER_BY_NAME.None;
}
const modAllowed = (n, u) => {
  try {
    return !n || n === "Any" || !window.parent.ptModAllowed || window.parent.ptModAllowed(n, u);
  } catch (e) {
    return true;
  }
};
const modWhy = (n, u) => {
  try {
    return window.parent.ptModWhy(n, u);
  } catch (e) {
    return "";
  }
};
const modOk = (u) => !!MODIFIER_BY_NAME[u] || u === "Any" || anyOfList(u).length > 0;
const minLabel = (r, m) => (m === "Any" ? "Any " + r : m);
function slotGain(r, slot) {
  const g = {};
  if (slot.m && MUSEUM_BY_NAME[slot.m]) {
    MUSEUM_BY_NAME[slot.m][3].forEach(([s, v]) => (g[s] = (g[s] || 0) + v));
  }
  const md = modOf(slot.u);
  md[1].forEach((s) => (g[s] = (g[s] || 0) + MUSEUM_RARITY_BONUS[r] * md[2]));
  return g;
}
function mineralGain(name) {
  const g = {};
  if (!MUSEUM_BY_NAME[name]) return g;
  MUSEUM_BY_NAME[name][3].forEach(([s, v]) => (g[s] = (g[s] || 0) + v));
  return g;
}
function modGain(r, u) {
  const g = {};
  const md = modOf(u);
  md[1].forEach((s) => (g[s] = (g[s] || 0) + MUSEUM_RARITY_BONUS[r] * md[2]));
  return g;
}
function totals(st) {
  const t = Object.fromEntries(STATS.map((s) => [s, 0]));
  ORDER.forEach((r) =>
    st[r].forEach((sl) => {
      const g = slotGain(r, sl);
      for (const k in g) t[k] += g[k];
    }),
  );
  return t;
}
window.ptMuseumComparison = (board) =>
  totals(Object.fromEntries(ORDER.map((r) => [r, (board?.[r] || []).filter((x) => x?.m)])));
const gainHTML = (g) =>
  Object.keys(g).length
    ? Object.entries(g)
        .sort((a, b) => STATS.indexOf(a[0]) - STATS.indexOf(b[0]))
        .map(([s, v]) => `<span class="${v < 0 ? "neg" : ""}">${s} <em>${formatMultiplier(v)}</em></span>`)
        .join("")
    : `<span>No museum bonus</span>`;
const escapeHtml = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function drawBoard(el, st, side) {
  el.innerHTML = "";
  const bands = [];
  const other = compareMode ? boardFor(side === "A" ? "B" : "A") : null;
  ORDER.forEach((r) => {
    const band = document.createElement("section");
    band.className = "band";
    band.style.setProperty("--rc", rarityColor(r));
    band.innerHTML = `<div class="bh"><h2>${r}</h2><span>${SLOTS[r]} display${SLOTS[r] > 1 ? "s" : ""}, mutation +${round4(MUSEUM_RARITY_BONUS[r])}× per stat</span></div>`;
    const sl = document.createElement("div");
    sl.className = "slots";
    st[r].forEach((slot, i) => {
      const c = document.createElement("div");
      const o = other && other[r][i];
      c.className = "slot";
      if (compareMode && HIDE && sameSlot(r, i)) c.hidden = true;
      c.innerHTML = `<button type="button" class="pick ${slot.m ? "" : "empty"}" id="m-${side}-${r}-${i}"><small>Mineral ${i + 1}</small><b${slot.m && slot.m !== "Any" ? ` data-mineral="${escapeHtml(slot.m)}"` : ""}>${slot.m && slot.m !== "Any" && window.ptIc ? ptIc(slot.m) : ""}${slot.m ? escapeHtml(minLabel(r, slot.m)) : "Choose mineral"}</b></button>
      <button type="button" class="pick" id="u-${side}-${r}-${i}"><small>Mutation</small><b title="${anyOfList(slot.u).length ? "Totals count the weakest of these" : ""}">${escapeHtml(slot.u || "None")}</b></button>
      <div class="gives">${slot.m || slot.u !== "None" ? gainHTML(slotGain(r, slot)) : "<span>Empty display</span>"}</div>`;
      c.querySelector(`#m-${side}-${r}-${i}`).onclick = () => openPicker(r, i, "m", side);
      c.querySelector(`#u-${side}-${r}-${i}`).onclick = () => openPicker(r, i, "u", side);
      sl.appendChild(c);
    });
    band.appendChild(sl);
    band.dataset.side = side;
    if (compareMode && HIDE && sameBand(r)) band.hidden = true;
    bands.push(band);
    el.appendChild(band);
  });
  return bands;
}
const HEAD = { A: document.getElementById("headA"), B: document.getElementById("headB") };
// compare: if a mineral is in both museums, move it in B to the display it has in A (order makes no difference to totals)
const sameSlot = (r, i) => {
  const a = boardA[r][i],
    b = boardB[r][i];
  return a.m === b.m && (a.u || "None") === (b.u || "None");
};
const sameBand = (r) => boardA[r].every((x, i) => sameSlot(r, i));
function alignBoards() {
  let moved = false;
  ORDER.forEach((r) => {
    const a = boardA[r],
      b = boardB[r];
    a.forEach((x, i) => {
      if (!x.m || x.m === "Any") return;
      const j = b.findIndex((y, k) => k !== i && y.m === x.m);
      if (j < 0 || b[i].m === x.m) return;
      [b[i], b[j]] = [b[j], b[i]];
      moved = true;
    });
  });
  if (moved) save();
}
function renderBoard() {
  if (compareMode) alignBoards();
  document.getElementById("grid").classList.toggle("cmp", compareMode);
  document.getElementById("cmpBtn").setAttribute("aria-pressed", String(compareMode));
  document.getElementById("cmpBtn").textContent = compareMode ? "Stop comparing" : "Compare two museums";
  ["A", "B"].forEach((sd) => {
    const h = HEAD[sd];
    h.hidden = !compareMode;
    if (compareMode) drawHead(sd);
  });
  document.getElementById("sideB").hidden = true;
  document.getElementById("tabs").hidden = !compareMode;
  document
    .querySelectorAll("#tabs [data-tab]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tab === activeSide)));
  document.getElementById("sideA").classList.toggle("off", compareMode && activeSide !== "A");
  document.getElementById("sideB").classList.toggle("off", compareMode && activeSide !== "B");
  const pair = document.getElementById("pair");
  pair.hidden = !compareMode;
  if (!compareMode) {
    drawBoard(document.getElementById("board"), boardA, "A");
    document.getElementById("sideA").hidden = false;
  } else {
    // compare: one grid, A and B bands of each rarity on the same row so they line up
    document.getElementById("sideA").hidden = true;
    const a = drawBoard(document.createElement("div"), boardA, "A"),
      b = drawBoard(document.createElement("div"), boardB, "B");
    pair.innerHTML = "";
    pair.className = "pair show" + activeSide;
    const hA = HEAD.A,
      hB = HEAD.B;
    hA.dataset.side = "A";
    hB.dataset.side = "B";
    pair.append(hA, hB);
    ORDER.forEach((r, k) => pair.append(a[k], b[k]));
  }
  renderTotals();
}
function renderTotals() {
  document.getElementById("cmpImg").hidden = true;
  document.getElementById("hideLab").hidden = true;
  if (compareMode) return renderDiff();
  document.getElementById("totH").textContent = "Museum total";
  const t = totals(boardA);
  const rows = STATS.map((s) => ({ s, v: t[s] }));
  document.getElementById("tot").innerHTML = rows
    .map(
      ({ s, v }) =>
        `<div class="trow ${Math.abs(v) < 1e-9 ? "zero" : ""} ${s === "Luck" || s === "Size Boost" ? "lead" : ""}"><span class="k">${s}</span><span class="v">${Math.abs(v) < 1e-9 ? "-" : formatTotalMultiplier(v)}</span></div>`,
    )
    .join("");
  const n = ORDER.reduce((a, r) => a + boardA[r].filter((x) => x.m).length, 0);
  document.getElementById("filled").textContent = `${n} of 18 displays filled.`;
}
const sideName = (sd) => NAMES[sd] || "Museum " + sd;
function renderDiff() {
  const a = totals(boardA),
    b = totals(boardB);
  document.getElementById("totH").textContent = sideName("A") + " vs " + sideName("B");
  document.getElementById("cmpImg").hidden = false;
  document.getElementById("hideLab").hidden = false;
  const rows = STATS.filter(
    (k) => (Math.abs(a[k]) > 1e-9 || Math.abs(b[k]) > 1e-9) && !(HIDE && Math.abs(b[k] - a[k]) < 1e-9),
  );
  let up = 0,
    dn = 0;
  rows.forEach((k) => {
    const d = b[k] - a[k];
    if (d > 1e-9) up++;
    else if (d < -1e-9) dn++;
  });
  document.getElementById("tot").innerHTML = rows.length
    ? `<div class="drow dh"><span>Stat</span><span title="${escapeHtml(sideName("A"))}">A</span><span title="${escapeHtml(sideName("B"))}">B</span><span>B − A</span></div>` +
      rows
        .map((k) => {
          const d = b[k] - a[k],
            z = Math.abs(d) < 1e-9;
          return `<div class="drow"><span class="k">${k}</span><span class="v">${formatTotalMultiplier(a[k])}</span><span class="v">${formatTotalMultiplier(b[k])}</span><span class="v ${z ? "same" : d > 0 ? "up" : "down"}">${z ? "same" : (d > 0 ? "+" : "−") + round4(Math.abs(d))}</span></div>`;
        })
        .join("")
    : '<p class="hint">Both museums are empty.</p>';
  let nd = 0;
  ORDER.forEach((r) =>
    boardA[r].forEach((x, i) => {
      const y = boardB[r][i];
      if (x.m !== y.m || (x.u || "None") !== (y.u || "None")) nd++;
    }),
  );
  if (HIDE && !nd)
    document.getElementById("tot").innerHTML = '<p class="hint">Both museums are the same.</p>';
  document.getElementById("hideSame").checked = HIDE;
  document.getElementById("filled").innerHTML = rows.length
    ? `<b>${escapeHtml(sideName("B"))}</b> is better in ${up} stat${up === 1 ? "" : "s"} and worse in ${dn} than <b>${escapeHtml(sideName("A"))}</b>. ${nd} display${nd === 1 ? "" : "s"} differ.`
    : "";
}
// header above each side in compare mode: name, load, paste, copy across, clear
function drawHead(sd) {
  const h = HEAD[sd],
    ot = sd === "A" ? "B" : "A";
  h.innerHTML = `<div class="hrow"><span class="tag">${sd}</span><input class="name" id="nm${sd}" maxlength="40" placeholder="Museum ${sd}" value="${escapeHtml(NAMES[sd])}" aria-label="Name of museum ${sd}"></div>
    <div class="hrow"><select id="ld${sd}" aria-label="Load a museum into ${sd}"><option value="">Load…</option>${savedMuseums.map((o, k) => `<option value="${k}">${escapeHtml(o.name)}</option>`).join("")}</select>
    <button type="button" class="btn sm" id="ps${sd}">Paste</button><button type="button" class="btn sm" id="cp${sd}" title="Copy ${sd} onto ${ot}">Copy to ${ot} ${sd === "A" ? "→" : "←"}</button><button type="button" class="btn sm" id="cl${sd}">Clear</button></div>`;
  h.querySelector("#nm" + sd).oninput = (e) => {
    NAMES[sd] = e.target.value.trim();
    save();
    renderTotals();
  };
  h.querySelector("#ld" + sd).onchange = (e) => {
    const o = savedMuseums[+e.target.value];
    if (!o) return;
    setBoard(sd, clone(o.board));
    NAMES[sd] = o.name;
    save();
    renderBoard();
    toast(`Loaded “${o.name}” into ${sd}`);
  };
  h.querySelector("#ps" + sd).onclick = () => openPaste(sd);
  h.querySelector("#cp" + sd).onclick = () => {
    setBoard(ot, clone(boardFor(sd)));
    NAMES[ot] = (NAMES[sd] || "Museum " + sd) + " (copy)";
    save();
    renderBoard();
    toast(`Copied ${sd} to ${ot}`);
  };
  h.querySelector("#cl" + sd).onclick = () => {
    setBoard(sd, blank());
    NAMES[sd] = "";
    save();
    renderBoard();
  };
}
// paste a setup copied as text ("Mythic: Pink Diamond (Perfect), Chrysoberyl (Perfect)" per line)
// returns {b, n: minerals read, out: what couldn't be used and why}
function parseSetup(txt) {
  const b = Object.fromEntries(ORDER.map((r) => [r, []])),
    miss = [];
  String(txt)
    .split(/\r?\n/)
    .forEach((line) => {
      const m = line.match(/^\s*([A-Za-z]+)\s*:\s*(.+)$/);
      if (!m || /^total/i.test(m[1])) return;
      m[2].split(/,(?![^()]*\))/).forEach((part) => {
        const p = part.trim().match(/^(.+?)\s*(?:\(([^)]+)\))?$/);
        if (!p) return;
        const name = p[1].trim(),
          mod = (p[2] || "None").trim();
        if (/^(empty|-|—)$/i.test(name)) return;
        const d = MUSEUM_MINERALS.find((x) => x[0].toLowerCase() === name.toLowerCase());
        const r = d ? d[1] : ORDER.find((x) => x.toLowerCase() === m[1].toLowerCase());
        if ((!d && !/^any\b/i.test(name)) || !r) {
          miss.push(`${name.slice(0, 40)} (not a museum mineral)`);
          return;
        }
        if (d && b[r].some((x) => x.m === d[0])) {
          miss.push(`${d[0]} (listed twice)`);
          return;
        }
        const mk = /^any\b/i.test(mod)
          ? mod
          : Object.keys(MODIFIER_BY_NAME).find((x) => x.toLowerCase() === mod.toLowerCase()) || "None";
        b[r].push({ m: d ? d[0] : "Any", u: mk });
      });
    });
  const c = cleanBoard(b, true);
  return { b: c.b, n: c.n, out: miss.concat(c.out) };
}
let pendingSide = null;
function openPaste(sd) {
  pendingSide = sd;
  document.getElementById("pasteT").value = "";
  document.getElementById("pasteH").textContent =
    "Paste into " + (sd === "B" ? sideName("B") : compareMode ? sideName("A") : "the board");
  document.getElementById("pscrim").hidden = false;
  setTimeout(() => document.getElementById("pasteT").focus(), 0);
}
document.getElementById("pasteGo").onclick = () => {
  const p = parseSetup(document.getElementById("pasteT").value.slice(0, 20000));
  if (!p.n) {
    toast(
      "Couldn't read any minerals from that. Write one rarity per line, like Mythic: Pink Diamond (Perfect)",
    );
    return;
  }
  setBoard(pendingSide, p.b);
  NAMES[pendingSide] = "";
  if (pendingSide === "A" && !compareMode) {
    activeName = null;
  }
  save();
  renderBoard();
  document.getElementById("pscrim").hidden = true;
  toast("Setup pasted" + leftOut(p.out), p.out.length ? 6000 : 0);
};
document.getElementById("pasteX").onclick = () => (document.getElementById("pscrim").hidden = true);
document.getElementById("pscrim").addEventListener("click", (e) => {
  if (e.target.id === "pscrim") e.currentTarget.hidden = true;
});
document.getElementById("pasteMain").onclick = () => openPaste("A");
document.getElementById("cmpBtn").onclick = () => {
  compareMode = !compareMode;
  if (compareMode && !filledCount(boardB) && filledCount(boardA)) {
    boardB = clone(boardA);
    NAMES.B = (NAMES.A || document.getElementById("lname").value.trim() || "Museum A") + " (copy)";
  }
  activeSide = "A";
  save();
  renderBoard();
  if (compareMode) toast("Change Museum B to see the difference");
};
document.getElementById("tabs").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tab]");
  if (!b) return;
  activeSide = b.dataset.tab;
  renderBoard();
});

// picker
let picker = null,
  sortBy = "Best",
  sortRev = false;
const scrim = document.getElementById("scrim");
function openPicker(r, i, kind, side) {
  side = side || "A";
  picker = {
    r,
    i,
    kind,
    side,
    multi: false,
    sel: [],
    opener: document.getElementById(kind + "-" + side + "-" + r + "-" + i),
  };
  sortBy = "Best";
  sortRev = false;
  drawPicker();
  scrim.hidden = false;
  setTimeout(() => {
    const c = document.querySelector(".opt.cur") || document.querySelector(".opt:not([disabled])");
    c && c.focus();
  }, 0);
}
function closePicker() {
  scrim.hidden = true;
  const o =
    picker && document.getElementById(picker.kind + "-" + picker.side + "-" + picker.r + "-" + picker.i);
  picker = null;
  o && o.focus();
}
document.getElementById("pclose").onclick = closePicker;
scrim.addEventListener("click", (e) => {
  if (e.target === scrim) closePicker();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !scrim.hidden) closePicker();
});
function drawPicker() {
  const { r, i, kind } = picker;
  const BS = boardFor(picker.side);
  const cur = BS[r][i];
  document.getElementById("ptitle").textContent =
    (kind === "m" ? `${r} mineral` : `Mutation on ${r}`) + `, display ${i + 1}`;
  const sorts = document.getElementById("sorts");
  if (kind === "m") {
    sorts.hidden = false;
    sorts.innerHTML =
      ["Best", ...STATS.filter((s) => s !== "Walk Speed"), "Name"]
        .map(
          (s) =>
            `<button type="button" class="chip" aria-pressed="${s === sortBy}">${s === "Best" ? "Strongest" : s}</button>`,
        )
        .join("") +
      `<button type="button" class="chip dirb" id="pdir" aria-label="Sort direction">${((d) => (d > 0 ? "<b>↑</b> Ascending" : "<b>↓</b> Descending"))((sortBy === "Name" ? 1 : -1) * (sortRev ? -1 : 1))}</button>`;
    [...sorts.querySelectorAll(".chip:not(.dirb)")].forEach(
      (c, k) =>
        (c.onclick = () => {
          sortBy = ["Best", ...STATS.filter((s) => s !== "Walk Speed"), "Name"][k];
          sortRev = false;
          drawPicker();
        }),
    );
    document.getElementById("pdir").onclick = () => {
      sortRev = !sortRev;
      drawPicker();
      document.getElementById("pdir").focus();
    };
  } else sorts.hidden = true;
  const opts = document.getElementById("opts");
  opts.innerHTML = "";
  let list;
  if (kind === "m") {
    const used = BS[r].map((x, k) => k !== i && x.m).filter(Boolean);
    list = MUSEUM_MINERALS.filter((d) => d[1] === r);
    const key = (d) =>
      sortBy === "Best"
        ? Math.max(...d[3].map((x) => x[1]))
        : sortBy === "Name"
          ? 0
          : (d[3].find((x) => x[0] === sortBy) || [0, -99])[1];
    list.sort((a, b) =>
      sortBy === "Name" ? a[0].localeCompare(b[0]) : key(b) - key(a) || a[0].localeCompare(b[0]),
    );
    if (sortRev) list.reverse();
    const none = document.createElement("button");
    none.type = "button";
    none.className = "opt" + (cur.m ? "" : " cur");
    none.innerHTML = `<b>Empty display</b><span class="kg"></span><div class="gives"><span>Remove the mineral</span></div>`;
    hook(none, null);
    opts.appendChild(none);
    const anyo = document.createElement("button");
    anyo.type = "button";
    anyo.className = "opt" + (cur.m === "Any" ? " cur" : "");
    anyo.innerHTML = `<b>Any ${r} mineral</b><span class="kg"></span><div class="gives"><span>Any ${r.toLowerCase()} works here. Only its mutation is counted in the totals.</span></div>`;
    hook(anyo, "Any");
    opts.appendChild(anyo);
    list.forEach((d) => {
      const o = document.createElement("button");
      o.type = "button";
      o.className = "opt" + (cur.m === d[0] ? " cur" : "");
      const u = used.includes(d[0]);
      if (u) o.disabled = true;
      o.dataset.mineral = d[0];
      o.innerHTML = `<b>${window.ptIc ? ptIc(d[0]) : ""}${escapeHtml(d[0])}</b><span class="kg">${d[2]} kg for max</span><div class="gives">${u ? "<span>Already in another " + r + " display</span>" : gainHTML(mineralGain(d[0]))}</div>`;
      hook(o, d[0]);
      opts.appendChild(o);
    });
  } else {
    if (picker.multi) {
      const bar = document.createElement("div");
      bar.className = "anybar";
      bar.innerHTML = `<span>Pick every modifier you'd accept here. Totals count the weakest one.</span><span data-lx="l-flex-g6"><button type="button" class="btn" id="anyCancel">Back</button><button type="button" class="btn primary" id="anyUse"${picker.sel.length ? "" : " disabled"}>Use ${picker.sel.length || ""} selected</button></span>`;
      opts.appendChild(bar);
      bar.querySelector("#anyCancel").onclick = () => {
        picker.multi = false;
        drawPicker();
      };
      bar.querySelector("#anyUse").onclick = () => {
        if (!picker.sel.length) return;
        const sl = boardFor(picker.side)[picker.r][picker.i];
        sl.u = picker.sel.length === 1 ? picker.sel[0] : "Any of: " + picker.sel.join("/");
        save();
        renderBoard();
        closePicker();
      };
    } else {
      const any = document.createElement("button");
      any.type = "button";
      any.className = "opt" + (cur.u === "Any" ? " cur" : "");
      any.innerHTML = `<b>Any modifier</b><span class="kg"></span><div class="gives"><span>Whatever it rolls. Nothing extra is counted in the totals.</span></div>`;
      hook(any, "Any");
      opts.appendChild(any);
      const anyof = document.createElement("button");
      anyof.type = "button";
      anyof.className = "opt" + (anyOfList(cur.u).length ? " cur" : "");
      anyof.innerHTML = `<b>Any of…</b><span class="kg">pick several</span><div class="gives"><span>${anyOfList(cur.u).length ? "Now: " + escapeHtml(anyOfList(cur.u).join(", ")) : "Choose a few modifiers you'd be happy with"}</span></div>`;
      anyof.onclick = () => {
        picker.multi = true;
        picker.sel = anyOfList(cur.u).length
          ? anyOfList(cur.u)
          : MODIFIER_BY_NAME[cur.u] && cur.u !== "None"
            ? [cur.u]
            : [];
        drawPicker();
      };
      opts.appendChild(anyof);
    }
    MODS.filter((m) => !picker.multi || m[0] !== "None").forEach((m) => {
      const o = document.createElement("button");
      o.type = "button";
      const on = picker.multi && picker.sel.includes(m[0]);
      o.className = "opt" + (!picker.multi && (cur.u || "None") === m[0] ? " cur" : "") + (on ? " sel" : "");
      if (!modAllowed(cur.m, m[0])) {
        o.disabled = true;
        o.innerHTML = `<b>${m[0]}</b><span class="kg">${escapeHtml(m[3])}</span><div class="gives"><span>${escapeHtml(modWhy(cur.m, m[0]))}</span></div>`;
        opts.appendChild(o);
        return;
      }
      o.innerHTML = `<b>${picker.multi ? (on ? "☑ " : "☐ ") : ""}${m[0]}</b><span class="kg">${escapeHtml(m[3])}</span><div class="gives">${gainHTML(modGain(r, m[0]))}</div>`;
      if (picker.multi) {
        o.setAttribute("aria-pressed", String(on));
        o.onclick = () => {
          picker.sel = on ? picker.sel.filter((x) => x !== m[0]) : [...picker.sel, m[0]];
          drawPicker();
          const b = [...document.querySelectorAll("#opts .opt")].find((x) => x.textContent.includes(m[0]));
          b && b.focus();
        };
        o.onmouseenter = () => showPreview(m[0], m[0]);
      } else hook(o, m[0]);
      opts.appendChild(o);
    });
  }
  showPreview(null);
}
function trial(val) {
  const st = JSON.parse(JSON.stringify(boardFor(picker.side)));
  const sl = st[picker.r][picker.i];
  if (picker.kind === "m") sl.m = val;
  else sl.u = val;
  return st;
}
function showPreview(val, label) {
  const pv = document.getElementById("pview");
  if (val === undefined || label === undefined) {
    pv.innerHTML = `<span class="t">Hover or focus an option to preview your museum total.</span>`;
    return;
  }
  const before = totals(boardFor(picker.side)),
    after = totals(trial(val));
  const ch = STATS.filter((s) => Math.abs(after[s] - before[s]) > 1e-9);
  pv.innerHTML =
    `<span class="t">Museum total with ${escapeHtml(label)}</span>` +
    (ch.length
      ? `<div class="pv">${ch
          .map((s) => {
            const d = after[s] - before[s];
            return `<span>${s} <em>${formatTotalMultiplier(after[s])}</em> <em class="${d > 0 ? "up" : "down"}">(${d > 0 ? "+" : "−"}${round4(Math.abs(d))})</em></span>`;
          })
          .join("")}</div>`
      : `<div class="pv"><span>No change</span></div>`);
}
function hook(el, val) {
  const label = val === null ? "this display empty" : val;
  el.addEventListener("mouseenter", () => {
    if (!el.disabled) showPreview(val, label);
  });
  el.addEventListener("focus", () => {
    if (!el.disabled) showPreview(val, label);
  });
  el.addEventListener("click", () => {
    if (el.disabled) return;
    const sl = boardFor(picker.side)[picker.r][picker.i];
    if (picker.kind === "m") {
      sl.m = val;
      if (val && !modAllowed(val, sl.u || "None")) {
        let o = null;
        try {
          o = window.parent.ptModOnly(val);
        } catch (e) {}
        sl.u = o || "None";
      }
    } else sl.u = val;
    save();
    renderBoard();
    closePicker();
  });
}
document.getElementById("opts").addEventListener("mouseleave", () => showPreview(null));

// ---------- saved loadouts ----------
const isValidLoadout = (x) =>
  (Array.isArray(x) ? x : [])
    .filter((o) => o && typeof o.name === "string" && o.name && o.board)
    .map((o) => Object.assign(o, { board: cleanBoard(o.board).b }));
let savedMuseums = [];
try {
  savedMuseums = isValidLoadout(JSON.parse(localStorage.getItem("mp-loadouts") || "[]"));
} catch (e) {}
let activeName = null,
  armDelete = null;
const saveLoadouts = () => {
  try {
    localStorage.setItem("mp-loadouts", JSON.stringify(savedMuseums));
  } catch (e) {}
};
const clone = (o) => JSON.parse(JSON.stringify(o));
const filledCount = (b) => ORDER.reduce((a, r) => a + b[r].filter((x) => x.m).length, 0);
function headline(b) {
  const t = totals(b);
  const top = STATS.filter((s) => t[s] > 1e-9)
    .sort((a, c) => t[c] - t[a])
    .slice(0, 3);
  return top.length ? top.map((s) => s + " " + formatTotalMultiplier(t[s])).join(", ") : "Empty board";
}
function renderSaved() {
  if (compareMode) {
    drawHead("A");
    drawHead("B");
  }
  const el = document.getElementById("savedlist");
  if (!savedMuseums.length) {
    el.innerHTML =
      '<p class="emptylo">No saved loadouts yet. Fill the board below, give it a name and press Save loadout. Saved loadouts stay in this browser; download one to keep a copy or move it to another device.</p>';
    return;
  }
  el.innerHTML = "";
  savedMuseums.forEach((o, k) => {
    const row = document.createElement("div");
    row.className = "lo" + (o.name === activeName ? " active" : "");
    row.innerHTML = `<div class="info"><b>${escapeHtml(o.name)}</b><span>${filledCount(o.board)}/18 displays, ${escapeHtml(headline(o.board))}</span></div><div class="acts"><button type="button" class="btn sm" id="lo-load-${k}">Load</button><button type="button" class="btn sm" id="lo-dl-${k}">Download</button><button type="button" class="btn sm ${armDelete === k ? "warn" : ""}" id="lo-del-${k}">${armDelete === k ? "Confirm delete" : "Delete"}</button></div>`;
    el.appendChild(row);
    row.querySelector(`#lo-load-${k}`).onclick = () => {
      boardA = clone(o.board);
      activeName = o.name;
      document.getElementById("lname").value = o.name;
      armDelete = null;
      save();
      renderBoard();
      renderSaved();
      toast(`Loaded “${o.name}”`);
    };
    row.querySelector(`#lo-dl-${k}`).onclick = () => downloadLoadout(o.name, o.board);
    row.querySelector(`#lo-del-${k}`).onclick = () => {
      if (armDelete === k) {
        const n = savedMuseums[k].name;
        savedMuseums.splice(k, 1);
        if (activeName === n) activeName = null;
        armDelete = null;
        saveLoadouts();
        renderSaved();
        toast(`Deleted “${n}”`);
      } else {
        armDelete = k;
        renderSaved();
      }
    };
  });
}
document.getElementById("saveform").addEventListener("submit", (e) => {
  e.preventDefault();
  const inp = document.getElementById("lname");
  const name = inp.value.trim();
  if (!name) {
    inp.focus();
    toast("Give the loadout a name first");
    return;
  }
  if (!filledCount(boardA)) {
    toast("Put at least one mineral on the board first");
    return;
  }
  const i = savedMuseums.findIndex((o) => o.name.toLowerCase() === name.toLowerCase());
  const entry = { name, board: clone(boardA), saved: new Date().toISOString() };
  if (i >= 0) {
    savedMuseums[i] = entry;
    toast(`Updated “${name}”`);
  } else {
    savedMuseums.push(entry);
    toast(`Saved “${name}”`);
  }
  activeName = name;
  armDelete = null;
  saveLoadouts();
  renderSaved();
});

// ---------- download a styled loadout file ----------
function loadoutHTML(name, b) {
  const t = totals(b),
    when = new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  const bands = ORDER.map(
    (r) =>
      `<section class="band" style="--rc:var(--c-${r.toLowerCase()})"><div class="bh"><h2>${r}</h2><span>${SLOTS[r]} display${SLOTS[r] > 1 ? "s" : ""}</span></div><div class="slots">${b[r].map((s) => `<div class="slot"><div class="mn">${s.m ? escapeHtml(s.m) : "<i>Empty</i>"}</div><div class="mu">${s.u && s.u !== "None" ? escapeHtml(s.u) : "No mutation"}</div><div class="gives">${s.m || s.u !== "None" ? gainHTML(slotGain(r, s)) : ""}</div></div>`).join("")}</div></section>`,
  ).join("");
  const trows = STATS.map(
    (s) =>
      `<div class="trow ${Math.abs(t[s]) < 1e-9 ? "zero" : ""}"><span>${s}</span><span class="v">${Math.abs(t[s]) < 1e-9 ? "-" : formatTotalMultiplier(t[s])}</span></div>`,
  ).join("");
  const css = `:root{--bg:#eef0f2;--panel:#fff;--fg:#1d2228;--muted:#5d6670;--line:#d6dbe0;--pos:#0f7c6b;--neg:#b3402f;--c-common:#7a8591;--c-uncommon:#3d8a3f;--c-rare:#2d6fc0;--c-epic:#8a3fc0;--c-legendary:#c98a10;--c-mythic:#c2304a;--c-exotic:#d24ab8;--fd:system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;--fb:system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;--fm:ui-monospace, "SF Mono", Menlo, Consolas, "Roboto Mono", monospace}
@media (prefers-color-scheme:dark){:root{--bg:#14181c;--panel:#1c2126;--fg:#e6e9ec;--muted:#98a2ad;--line:#2d343b;--pos:#3cc2a8;--neg:#ef7a66;--c-common:#a3adb8;--c-uncommon:#6cc46e;--c-rare:#68a6f0;--c-epic:#b880ee;--c-legendary:#f2b53a;--c-mythic:#f0687f;--c-exotic:#f17ad6;color-scheme:dark}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.45 var(--fb)}
.wrap{max-width:1100px;margin:0 auto;padding:28px 16px 48px;display:flex;flex-direction:column;gap:18px}
.eyebrow{font:600 11px var(--fb);color:var(--muted)}
h1{font:700 2.1rem/1.1 var(--fd);margin:4px 0 0}.sub{color:var(--muted);margin:6px 0 0}
.grid{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:20px;align-items:start}@media(max-width:820px){.grid{grid-template-columns:1fr}.tot{order:-1}}
.board{display:flex;flex-direction:column;gap:14px;min-width:0}.band{display:flex;flex-direction:column;gap:8px}
.bh{display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid var(--rc);padding-bottom:3px}.bh h2{font:700 1.05rem var(--fd);margin:0;color:var(--rc)}.bh span{font-size:12px;color:var(--muted)}
.slots{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}@media(max-width:600px){.slots{grid-template-columns:1fr}}
.slot{background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--rc);border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:3px}
.mn{font-weight:600}.mn i{color:var(--muted);font-weight:400}.mu{font-size:12.5px;color:var(--muted)}
.gives{font-size:12.5px;display:flex;flex-wrap:wrap;gap:2px 8px}.gives span{color:var(--muted);white-space:nowrap}.gives em{font-style:normal;font-family:var(--fm);color:var(--pos)}.gives .neg em{color:var(--neg)}
.tot{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:14px;position:sticky;top:12px}.tot h2{font:700 1.15rem var(--fd);margin:0 0 6px}
.trow{display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--line);font-size:14px}.trow:last-child{border-bottom:0}.trow .v{font-family:var(--fm)}.zero{color:var(--muted)}
.foot{color:var(--muted);font-size:12px}`;
  const data = JSON.stringify({ app: "prospecting-museum-planner", v: 1, name, board: b }).replace(
    /</g,
    "\\u003c",
  );
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(name)}, Museum Loadout</title>
<style>${css}</style></head><body><div class="wrap">
<header><div class="eyebrow">Prospecting museum loadout</div><h1>${escapeHtml(name)}</h1><p class="sub">${filledCount(b)} of 18 displays filled, saved ${escapeHtml(when)}</p></header>
<div class="grid"><div class="board">${bands}</div><aside class="tot"><h2>Museum total</h2>${trows}</aside></div>
<p class="foot">Values assume each mineral is at or above its max-boost weight. Import this file back into the Prospecting Museum planner to edit it.</p>
</div><script type="application/json" id="loadout-data">${data}<\/script></body></html>`;
}
let downloader = null;
(async () => {
  try {
    if (window.hostBridge && hostBridge.use) {
      downloader = await hostBridge.use("downloads");
    }
  } catch (e) {
    downloader = null;
  }
})();
async function downloadLoadout(name, b) {
  const html = loadoutHTML(name, b);
  const filename =
    (name.replace(/[\\/:*?"<>|]+/g, " ").trim() || "Museum loadout") + " - Museum Loadout.html";
  const ps = (() => {
    try {
      return window.parent !== window && typeof window.parent.ptSave === "function"
        ? window.parent.ptSave
        : null;
    } catch (e) {
      return null;
    }
  })();
  if (ps) {
    try {
      await ps(filename, html);
      toast("Download started");
    } catch (e) {
      const c = e && e.code;
      if (c !== "declined")
        toast(c === "rate_limited" ? "A save prompt is already open" : "Couldn't download here");
    }
    return;
  }
  if (window.hostBridge && hostBridge.use) {
    if (!downloader) {
      toast("Downloads aren't available in this view");
      return;
    }
    try {
      await downloader.save({ filename, data: html });
      toast("Download started");
    } catch (e) {
      const c = e && e.code;
      if (c === "declined") return;
      toast(c === "rate_limited" ? "A save prompt is already open" : "Couldn't download here");
    }
  } else {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
  }
}
// ---- museum board as a shareable PNG, drawn on a canvas ----
const ICONS = (() => {
  try {
    return Object.fromEntries((window.parent.PTDATA.mins || []).filter((m) => m.ic).map((m) => [m.n, m.ic]));
  } catch (e) {
    return {};
  }
})();
const IMAGE_RARITY_HEX = {
  Common: "#a3adb8",
  Uncommon: "#6cc46e",
  Rare: "#68a6f0",
  Epic: "#b880ee",
  Legendary: "#f2b53a",
  Mythic: "#f0687f",
  Exotic: "#f17ad6",
};
const loadImg = (src) =>
  new Promise((r) => {
    const i = new Image();
    i.onload = () => r(i);
    i.onerror = () => r(null);
    i.src = src;
  });
function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function fitText(c, t, max) {
  if (c.measureText(t).width <= max) return t;
  while (t.length > 1 && c.measureText(t + "…").width > max) t = t.slice(0, -1);
  return t + "…";
}
document.getElementById("imgCur").onclick = () => {
  if (compareMode) return saveCompare();
  if (!filledCount(boardA)) {
    toast("The board is empty");
    return;
  }
  const n = document.getElementById("lname").value.trim() || activeName || PAGE_NAME;
  ptExportSave(n + " - Museum", { toast, els: document.getElementById("grid"), title: n });
};
// ---- comparison of two museums as a PNG: title "A vs B", stat differences, both boards side by side ----
const SHORT = {
  "Dig Strength": "Dig Str",
  "Shake Strength": "Shake Str",
  "Modifier Boost": "Mod Boost",
  "Dig Speed": "Dig Spd",
  "Shake Speed": "Shake Spd",
  "Size Boost": "Size",
  "Sell Boost": "Sell",
  "Walk Speed": "Walk",
};
function saveCompare() {
  if (!filledCount(boardA) && !filledCount(boardB)) {
    toast("Both museums are empty");
    return;
  }
  const nA = sideName("A"),
    nB = sideName("B");
  ptExportSave(`${nA} vs ${nB}` + (HIDE ? " (differences)" : "") + " - Museum comparison", {
    toast,
    els: document.getElementById("grid"),
    title: `${nA} vs ${nB}`,
  });
}
document.getElementById("cmpImg").onclick = saveCompare;
document.getElementById("hideSame").onchange = (e) => {
  HIDE = e.target.checked;
  save();
  renderBoard();
};
document.getElementById("dlCur").onclick = () => {
  const n = document.getElementById("lname").value.trim() || activeName || PAGE_NAME;
  if (!filledCount(boardA)) {
    toast("The board is empty");
    return;
  }
  downloadLoadout(n, boardA);
};

// ---------- import a downloaded loadout ----------
document.getElementById("imp").addEventListener("change", (e) => {
  const f = e.target.files && e.target.files[0];
  e.target.value = "";
  if (!f) return;
  if (f.size > 5e6) {
    toast("That file is too big to be a museum loadout");
    return;
  }
  const rd = new FileReader();
  rd.onerror = () => toast("Couldn't read that file");
  rd.onload = () => {
    try {
      const m = String(rd.result).match(
        /<script type="application\/json" id="loadout-data">([\s\S]*?)<\/script>/,
      );
      const o = m && JSON.parse(m[1]);
      if (!o || o.app !== "prospecting-museum-planner" || !o.board || typeof o.board !== "object") throw 0;
      const c = cleanBoard(o.board, true);
      if (!c.n) throw 0;
      const name = (typeof o.name === "string" ? o.name.trim().slice(0, 40) : "") || "Imported";
      const i = savedMuseums.findIndex((x) => x.name.toLowerCase() === name.toLowerCase());
      const entry = { name, board: c.b, saved: new Date().toISOString() };
      if (i >= 0) savedMuseums[i] = entry;
      else savedMuseums.push(entry);
      boardA = clone(c.b);
      activeName = name;
      document.getElementById("lname").value = name;
      saveLoadouts();
      save();
      renderBoard();
      renderSaved();
      toast(`Imported “${name}”` + leftOut(c.out), c.out.length ? 6000 : 0);
    } catch (err) {
      toast("That file isn't a loadout from this planner");
    }
  };
  rd.readAsText(f);
});

document.getElementById("pClear").onclick = () => {
  boardA = blank();
  activeName = null;
  document.getElementById("lname").value = "";
  save();
  renderBoard();
  renderSaved();
  toast("Board cleared");
};
document.getElementById("toRoute").onclick = () => {
  if (!Object.values(boardA).some((r) => Array.isArray(r) && r.some((x) => x && x.m))) {
    toast("Add a mineral first");
    return;
  }
  try {
    window.parent.ptSendMuseum("route", boardA);
  } catch (e) {
    toast("Couldn't reach Museum farm route");
  }
};
document.getElementById("copy").onclick = () => {
  const t = totals(boardA);
  const txt =
    ORDER.map(
      (r) =>
        r +
        ": " +
        boardA[r]
          .map((x) => (x.m ? x.m + (x.u && x.u !== "None" ? " (" + x.u + ")" : "") : "empty"))
          .join(", "),
    ).join("\n") +
    "\n\nTotal: " +
    STATS.filter((s) => Math.abs(t[s]) > 1e-9)
      .map((s) => s + " " + formatTotalMultiplier(t[s]))
      .join(", ");
  const done = () => toast("Setup copied");
  try {
    navigator.clipboard.writeText(txt).then(done, () => fallback(txt));
  } catch (e) {
    fallback(txt);
  }
};
function fallback(txt) {
  const ta = document.createElement("textarea");
  ta.value = txt;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
    toast("Setup copied");
  } catch (e) {
    toast("Copy not available here");
  }
  ta.remove();
}
let pendingTimer;
function toast(m, ms) {
  let el = document.querySelector(".toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = m;
  el.hidden = false;
  clearTimeout(pendingTimer);
  pendingTimer = setTimeout(() => (el.hidden = true), ms || (m.length > 50 ? 4000 : 1600));
}

renderBoard();
renderSaved();
document.getElementById("lname").placeholder = "Name this board";
