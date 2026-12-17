const byId = (id) => document.getElementById(id);
const DEFAULT_TIERS = [
  ["S", "#ff7f7f"],
  ["A", "#ffbf7f"],
  ["B", "#ffdf7f"],
  ["C", "#bfff7f"],
  ["D", "#7fbfff"],
];
const PALETTE = [
  "#ff7f7f",
  "#ffbf7f",
  "#ffdf7f",
  "#bfff7f",
  "#7fffd4",
  "#7fbfff",
  "#9f9fff",
  "#ff9fe8",
  "#d0a0ff",
  "#c0c6cc",
];
const RARITY_ORDER = ["Ascended", "Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"];
const POOLS = {
  m: gameData.mins.filter((m) => m.ic).map((m) => ({ n: m.n, r: m.r, ic: m.ic })),
  e: gameData.equip
    .filter((x) => gameData.eimg && gameData.eimg[x.img])
    .map((x) => ({ n: x.n, r: x.r, ic: gameData.eimg[x.img], slot: x.slot })),
  r: ((gameData.x2 || {}).runes || []).filter((x) => x.ic).map((x) => ({ n: x.n, r: "", ic: x.ic })),
};
const KIND = { m: "minerals", e: "equipment", r: "runes" };
const rarityColorOrAccent = (r) => (r ? rarityColor(r) : "var(--accent)");
let pageState = {
  k: "m",
  m: { t: "", rows: {} },
  e: { t: "", rows: {} },
  r: { t: "", rows: {} },
  rf: [],
  tf: "",
};
try {
  Object.assign(pageState, JSON.parse(localStorage.getItem("pt-tier") || "{}"));
} catch (e) {}
const save = () => {
  try {
    localStorage.setItem("pt-tier", JSON.stringify(pageState));
  } catch (e) {}
};
const currentList = () => pageState[pageState.k] || (pageState[pageState.k] = { t: "", rows: {} });
// each list keeps its own rows: [{id,label,c}]; older lists without them get S to D
const tiersOf = (l = currentList()) =>
  l.tiers && l.tiers.length ? l.tiers : (l.tiers = DEFAULT_TIERS.map(([t, c]) => ({ id: t, label: t, c })));
const poolByName = () => Object.fromEntries(POOLS[pageState.k].map((x) => [x.n, x]));
// row colours: any hex code; the label text turns white on dark colours
const hexOk = (v) => {
  v = String(v).trim().replace(/^#?/, "#");
  if (/^#[0-9a-f]{3}$/i.test(v))
    v =
      "#" +
      v
        .slice(1)
        .split("")
        .map((x) => x + x)
        .join("");
  return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null;
};
const textColorFor = (c) => {
  const h = hexOk(c);
  if (!h) return "#1a1d21";
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.18 ? "#ffffff" : "#1a1d21";
};
const paintRow = (t) => {
  const z = document.querySelector(`.tz[data-row="${CSS.escape(t.id)}"]`);
  const r = z && z.closest(".tier");
  if (r) {
    r.style.setProperty("--tc", t.c);
    r.style.setProperty("--ti", textColorFor(t.c));
  }
};
const newRowId = () => "r" + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
let SHOWN = [],
  selected = [],
  MULTI = false,
  EDIT = null,
  longPressFired = false,
  longPressTimer = null;
const toggleSel = (n) => {
  const i = selected.indexOf(n);
  if (i >= 0) {
    selected.splice(i, 1);
    if (!selected.length) MULTI = false;
  } else selected.push(n);
};
const itemHTML = (x) =>
  `<button type="button" class="it${selected.includes(x.n) ? " sel" : ""}" draggable="true" data-n="${escapeHtml(x.n)}" style="--rc:${rarityColorOrAccent(x.r)}" title="${escapeHtml(x.n)}${x.r ? ` (${escapeHtml(x.r)})` : ""}" aria-label="${escapeHtml(x.n)}${x.r ? ", " + escapeHtml(x.r) : ""}${selected.includes(x.n) ? ", selected" : ""}"><img src="${x.ic}" alt=""><span><i>${escapeHtml(x.n)}</i></span></button>`;
function render() {
  const l = currentList(),
    N = poolByName(),
    tiers = tiersOf(l);
  document
    .querySelectorAll("[data-k]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === pageState.k)));
  byId("ttl").value = l.t || "";
  // drop names that no longer exist, and anything ranked twice
  const seen = new Set();
  tiers.forEach((t) => {
    l.rows[t.id] = (l.rows[t.id] || []).filter((n) => N[n] && !seen.has(n) && seen.add(n));
  });
  byId("tiers").innerHTML = tiers
    .map((t) => {
      const len = String(t.label).length;
      return `<div class="tier${selected.length ? " target" : ""}${EDIT === t.id ? " editing" : ""}" style="--tc:var(--pt-no-tier,${t.c});--ti:var(--pt-tier-ink,${textColorFor(t.c)})"><button type="button" class="tl${len > 8 ? " vlong" : len > 3 ? " long" : ""}" data-edit="${escapeHtml(t.id)}" title="Edit this row" aria-label="Row ${escapeHtml(t.label)}, edit">${escapeHtml(t.label) || "&nbsp;"}</button><div class="tz" data-row="${escapeHtml(t.id)}">${l.rows[t.id].map((n) => itemHTML(N[n])).join("")}</div></div>`;
    })
    .join("");
  drawEditor();
  const rars = RARITY_ORDER.filter((r) => POOLS[pageState.k].some((x) => x.r === r));
  const rf = pageState.rf.filter((r) => rars.includes(r));
  byId("rf").hidden = !rars.length;
  byId("rf").innerHTML =
    `<span class="lab">Rarity</span><button type="button" class="chip" data-rall aria-pressed="${!rf.length}">All</button>` +
    rars
      .map(
        (r) =>
          `<button type="button" class="chip r" data-rr="${r}" style="--rc:${rarityColor(r)}" aria-pressed="${rf.includes(r)}">${r}</button>`,
      )
      .join("");
  // equipment type: all, rings, charms or necklaces
  const types = [
    ["", "All"],
    ["Ring", "Rings"],
    ["Charm", "Charms"],
    ["Necklace", "Necklaces"],
  ].filter(([v]) => !v || POOLS.e.some((x) => x.slot === v));
  byId("tf").hidden = pageState.k !== "e";
  if (pageState.k === "e")
    byId("tf").innerHTML =
      `<span class="lab">Type</span>` +
      types
        .map(
          ([v, n]) =>
            `<button type="button" class="chip" data-tt="${v}" aria-pressed="${(pageState.tf || "") === v}">${n}</button>`,
        )
        .join("");
  const tf = pageState.k === "e" ? pageState.tf || "" : "";
  const q = byId("q").value.trim().toLowerCase();
  const left = POOLS[pageState.k]
    .filter((x) => !seen.has(x.n))
    .sort((a, b) => RARITY_ORDER.indexOf(a.r) - RARITY_ORDER.indexOf(b.r) || a.n.localeCompare(b.n));
  const shown = left.filter(
    (x) =>
      (!tf || x.slot === tf) && (!rf.length || rf.includes(x.r)) && (!q || x.n.toLowerCase().includes(q)),
  );
  SHOWN = shown.map((x) => x.n);
  const allSel = SHOWN.length > 0 && SHOWN.every((n) => selected.includes(n));
  byId("selAll").textContent = allSel
    ? "Clear selection"
    : SHOWN.length && SHOWN.length < left.length
      ? `Select all ${SHOWN.length} shown`
      : "Select all";
  byId("selAll").disabled = !SHOWN.length && !selected.length;
  byId("pool").innerHTML =
    shown.map(itemHTML).join("") ||
    `<span class="hint2">${left.length ? "Nothing matches." : "Everything is ranked."}</span>`;
  byId("pcnt").textContent = `${left.length} left`;
  byId("selHint").textContent = MULTI
    ? `${selected.length} selected. Tap a row to move them together, tap an item to add or remove, or tap the pool to unrank them.`
    : selected.length === 1
      ? `Picked up ${selected[0]}. Tap a row to drop it, or tap the pool to unrank it.`
      : "Tip: tap an item to pick it up, then tap a row to drop it. Hold Ctrl and click, or press and hold on a phone, to pick several at once.";
}
// the row editor: rename, recolour, move or delete one row
function drawEditor() {
  const box = byId("rowEd");
  const tiers = tiersOf();
  const i = tiers.findIndex((t) => t.id === EDIT);
  if (i < 0) {
    EDIT = null;
    box.hidden = true;
    return;
  }
  const t = tiers[i];
  box.hidden = false;
  box.innerHTML = `<div class="reh"><span class="lab">Row name</span><input type="text" id="reName" maxlength="20" value="${escapeHtml(t.label)}" aria-label="Row name"><button type="button" class="btn" id="reDone">Done</button></div>
  <div class="swc" role="group" aria-label="Row colour">${PALETTE.map((c) => `<button type="button" style="--c:${c}" data-col="${c}" aria-label="Colour ${c}" aria-pressed="${t.c === c}"></button>`).join("")}</div>
  <div class="cus"><span class="lab">Custom colour</span><input type="color" id="reCol" value="${hexOk(t.c) || "#ff7f7f"}" aria-label="Pick a custom colour"><input type="text" id="reHex" maxlength="7" spellcheck="false" autocomplete="off" placeholder="#ff8800" value="${escapeHtml(hexOk(t.c) || t.c)}" aria-label="Hex colour code"></div>
  <div class="reb"><button type="button" class="btn" id="reUp"${i === 0 ? " disabled" : ""}>Move up</button><button type="button" class="btn" id="reDn"${i === tiers.length - 1 ? " disabled" : ""}>Move down</button><button type="button" class="btn warn" id="reDel"${tiers.length < 2 ? " disabled" : ""}>Delete row</button></div>`;
}
function moveTo(n, row, before) {
  const l = currentList();
  tiersOf(l).forEach((t) => {
    l.rows[t.id] = (l.rows[t.id] || []).filter((x) => x !== n);
  });
  if (row) {
    const a = l.rows[row] || (l.rows[row] = []);
    const i = before ? a.indexOf(before) : -1;
    if (i >= 0) a.splice(i, 0, n);
    else a.push(n);
  }
  save();
  render();
}
// move a whole group of items into a row at once (keeps their picked order)
function moveMany(names, row, before) {
  const l = currentList();
  tiersOf(l).forEach((t) => {
    l.rows[t.id] = (l.rows[t.id] || []).filter((x) => !names.includes(x));
  });
  if (row) {
    const a = l.rows[row] || (l.rows[row] = []);
    let i = before && !names.includes(before) ? a.indexOf(before) : -1;
    if (i < 0) i = a.length;
    a.splice(i, 0, ...names);
  }
  save();
  render();
}
const dropGroup = (row) => {
  const names = selected.slice();
  selected = [];
  MULTI = false;
  moveMany(names, row, null);
};
// tap to pick up and drop
document.addEventListener("click", (e) => {
  if (longPressFired) {
    longPressFired = false;
    return;
  } // swallow the click that follows a long-press
  const k = e.target.closest("[data-k]");
  if (k) {
    pageState.k = k.dataset.k;
    selected = [];
    MULTI = false;
    EDIT = null;
    save();
    render();
    return;
  }
  // select every item the pool is showing (after the filters), or clear the selection
  if (e.target.closest("#selAll")) {
    const allSel = SHOWN.length > 0 && SHOWN.every((n) => selected.includes(n));
    if (allSel) {
      selected = [];
      MULTI = false;
    } else {
      SHOWN.forEach((n) => {
        if (!selected.includes(n)) selected.push(n);
      });
      MULTI = selected.length > 0;
    }
    render();
    return;
  }
  const itM = e.target.closest(".it");
  // ctrl/cmd + click starts (or extends) a multi-selection
  if ((e.ctrlKey || e.metaKey) && itM) {
    MULTI = true;
    toggleSel(itM.dataset.n);
    render();
    return;
  }
  // while multi-selecting: tap items to add/remove, tap a row or the pool to move them all
  if (MULTI && selected.length) {
    if (itM) {
      toggleSel(itM.dataset.n);
      render();
      return;
    }
    const tier = e.target.closest(".tier");
    if (tier) {
      const z = tier.querySelector("[data-row]");
      dropGroup(z ? z.dataset.row : "");
      return;
    }
    if (e.target.closest("#pool")) {
      dropGroup("");
      return;
    }
  }
  const ed = e.target.closest("[data-edit]");
  if (ed && !selected.length) {
    EDIT = EDIT === ed.dataset.edit ? null : ed.dataset.edit;
    render();
    if (EDIT) {
      const i = byId("reName");
      if (i) {
        i.focus();
        i.select();
      }
    }
    return;
  }
  const col = e.target.closest("[data-col]");
  if (col) {
    const t = tiersOf().find((x) => x.id === EDIT);
    if (t) {
      t.c = col.dataset.col;
      save();
      render();
    }
    return;
  }
  const tt = e.target.closest("[data-tt]");
  if (tt) {
    pageState.tf = tt.dataset.tt;
    save();
    render();
    return;
  }
  if (e.target.closest("[data-rall]")) {
    pageState.rf = [];
    save();
    render();
    return;
  }
  const rr = e.target.closest("[data-rr]");
  if (rr) {
    const r = rr.dataset.rr;
    pageState.rf = pageState.rf.includes(r) ? pageState.rf.filter((x) => x !== r) : pageState.rf.concat(r);
    save();
    render();
    return;
  }
  // plain single pick-up and drop
  const it = itM,
    cur = selected.length === 1 ? selected[0] : null;
  const zone = e.target.closest("[data-row]") || (cur && ed ? { dataset: { row: ed.dataset.edit } } : null);
  if (it && (!cur || cur === it.dataset.n)) {
    selected = cur === it.dataset.n ? [] : [it.dataset.n];
    render();
    return;
  }
  if (cur && zone) {
    selected = [];
    moveTo(cur, zone.dataset.row, it ? it.dataset.n : null);
    return;
  }
  if (it) {
    selected = [it.dataset.n];
    render();
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (selected.length) {
      selected = [];
      MULTI = false;
      render();
    } else if (EDIT) {
      EDIT = null;
      render();
    }
  }
  if (e.key === "Enter" && e.target.id === "reName") {
    EDIT = null;
    render();
  }
});
// press and hold an item on a touch screen to start multi-selecting
document.addEventListener(
  "touchstart",
  (e) => {
    const it = e.target.closest && e.target.closest(".it");
    longPressFired = false;
    clearTimeout(longPressTimer);
    if (!it) return;
    const n = it.dataset.n;
    longPressTimer = setTimeout(() => {
      longPressFired = true;
      MULTI = true;
      toggleSel(n);
      render();
      try {
        navigator.vibrate && navigator.vibrate(15);
      } catch (x) {}
    }, 420);
  },
  { passive: true },
);
document.addEventListener("touchmove", () => clearTimeout(longPressTimer), { passive: true });
document.addEventListener("touchend", () => clearTimeout(longPressTimer), { passive: true });
// a colour code that isn't one goes back to the row's colour when you leave the box
document.addEventListener("change", (e) => {
  if (e.target.id !== "reHex" || hexOk(e.target.value)) return;
  const t = tiersOf().find((x) => x.id === EDIT);
  e.target.value = (t && hexOk(t.c)) || "#ff7f7f";
  e.target.classList.remove("bad");
  ptSay("Write the colour as a hex code, like #ff8800");
});
document.addEventListener("input", (e) => {
  const id = e.target.id;
  if (id === "reCol" || id === "reHex") {
    const t = tiersOf().find((x) => x.id === EDIT);
    const h = hexOk(e.target.value);
    e.target.classList.toggle("bad", !h && id === "reHex");
    if (!t || !h) return;
    t.c = h;
    save();
    paintRow(t);
    if (id === "reCol") byId("reHex").value = h;
    else byId("reCol").value = h;
    document
      .querySelectorAll("#rowEd [data-col]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.col === h)));
    return;
  }
  if (e.target.id !== "reName") return;
  const t = tiersOf().find((x) => x.id === EDIT);
  if (!t) return;
  t.label = e.target.value;
  save();
  const b = document.querySelector(`[data-edit="${CSS.escape(EDIT)}"]`);
  if (b) {
    b.textContent = t.label || " ";
    const n = t.label.length;
    b.classList.toggle("long", n > 3 && n <= 8);
    b.classList.toggle("vlong", n > 8);
  }
});
byId("rowEd").addEventListener("click", (e) => {
  const tiers = tiersOf(),
    i = tiers.findIndex((t) => t.id === EDIT);
  if (i < 0) return;
  const id = e.target.id;
  if (id === "reDone") {
    EDIT = null;
    render();
  } else if (id === "reUp" && i > 0) {
    [tiers[i - 1], tiers[i]] = [tiers[i], tiers[i - 1]];
    save();
    render();
  } else if (id === "reDn" && i < tiers.length - 1) {
    [tiers[i + 1], tiers[i]] = [tiers[i], tiers[i + 1]];
    save();
    render();
  } else if (id === "reDel" && tiers.length > 1) {
    const l = currentList(),
      n = (l.rows[EDIT] || []).length;
    delete l.rows[EDIT];
    tiers.splice(i, 1);
    EDIT = null;
    save();
    render();
    ptToast(n ? `Row deleted, ${n} item${n === 1 ? "" : "s"} back in the pool` : "Row deleted");
  }
});
byId("addRow").onclick = () => {
  const tiers = tiersOf();
  if (tiers.length >= 12) {
    ptToast("That's the most rows a list can have");
    return;
  }
  const t = { id: newRowId(), label: "New", c: PALETTE[tiers.length % PALETTE.length] };
  tiers.push(t);
  EDIT = t.id;
  save();
  render();
  const i = byId("reName");
  if (i) {
    i.focus();
    i.select();
  }
};
byId("rstRows").onclick = () => {
  const l = currentList();
  const keep = {};
  DEFAULT_TIERS.forEach(([t]) => (keep[t] = l.rows[t] || []));
  l.tiers = null;
  l.rows = keep;
  EDIT = null;
  tiersOf(l);
  save();
  render();
  ptToast("Rows back to S, A, B, C and D");
};
// drag and drop on a computer
let draggedId = null;
document.addEventListener("dragstart", (e) => {
  const it = e.target.closest && e.target.closest(".it");
  if (!it) return;
  draggedId = it.dataset.n;
  it.classList.add("drag");
  try {
    e.dataTransfer.setData("text/plain", draggedId);
    e.dataTransfer.effectAllowed = "move";
  } catch (x) {}
});
document.addEventListener("dragend", () => {
  draggedId = null;
  document.querySelectorAll(".drag,.over").forEach((x) => x.classList.remove("drag", "over"));
});
document.addEventListener("dragover", (e) => {
  const z = e.target.closest && e.target.closest("[data-row]");
  if (!z || !draggedId) return;
  e.preventDefault();
  document.querySelectorAll(".over").forEach((x) => x !== z && x.classList.remove("over"));
  z.classList.add("over");
});
document.addEventListener("drop", (e) => {
  const z = e.target.closest && e.target.closest("[data-row]");
  if (!z || !draggedId) return;
  e.preventDefault();
  const b = e.target.closest(".it");
  const n = draggedId;
  draggedId = null;
  const grp = MULTI && selected.includes(n) && selected.length > 1 ? selected.slice() : null;
  selected = [];
  MULTI = false;
  if (grp) moveMany(grp, z.dataset.row, b && !grp.includes(b.dataset.n) ? b.dataset.n : null);
  else moveTo(n, z.dataset.row, b && b.dataset.n !== n ? b.dataset.n : null);
});
byId("q").addEventListener("input", render);
byId("ttl").addEventListener("input", () => {
  currentList().t = byId("ttl").value;
  save();
});
const anyRanked = () => {
  const l = currentList();
  return tiersOf(l).some((t) => (l.rows[t.id] || []).length);
};
byId("clr").onclick = () => {
  if (!anyRanked()) return;
  currentList().rows = {};
  SEL = null;
  save();
  render();
  ptToast("Cleared, everything is back in the pool");
};
// copy as text for Discord: title, then "Row: item, item" per line
byId("cpy").onclick = async () => {
  if (!anyRanked()) {
    ptToast("Rank something first");
    return;
  }
  const l = currentList();
  const txt = [
    l.t ? `**${l.t.trim()}**` : "",
    ...tiersOf(l).map((t) => `${t.label || "?"}: ${(l.rows[t.id] || []).join(", ")}`.trimEnd()),
  ]
    .filter(Boolean)
    .join("\n");
  let ok = false;
  ok = await ptCopyText(txt);
  ptToast(ok ? "Tier list copied as text" : "Couldn't copy, your browser blocked it");
};
// import from text: works out the kind, keeps colours for rows with known names
byId("imp").onclick = () => {
  const b = byId("impBox");
  b.hidden = !b.hidden;
  if (!b.hidden) byId("impTx").focus();
};
byId("impNo").onclick = () => {
  byId("impBox").hidden = true;
};
byId("impGo").onclick = () => {
  const raw = byId("impTx").value;
  const lines = raw
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
  if (!lines.length) {
    ptToast("Paste a tier list first");
    return;
  }
  let title = "";
  const rows = [];
  lines.forEach((ln, i) => {
    const m = ln.match(/^(.{1,30}?)\s*[:：]\s*(.*)$/);
    const clean = (t) => t.replace(/^[#>*_\s]+|[*_\s]+$/g, "").trim();
    if (!m) {
      if (!rows.length && !title) title = clean(ln);
      return;
    }
    rows.push({
      label: clean(m[1]).slice(0, 20),
      items: m[2]
        .split(/\s*[,|•;]\s*/)
        .map(clean)
        .filter(Boolean),
    });
  });
  if (!rows.length) {
    ptToast("No rows found. Write them as Row name: item, item");
    return;
  }
  const all = rows.flatMap((r) => r.items).map((x) => x.toLowerCase());
  const score = (k) => {
    const s = new Set(POOLS[k].map((x) => x.n.toLowerCase()));
    return all.filter((x) => s.has(x)).length;
  };
  const kinds = ["m", "e", "r"].sort(
    (a, b) => score(b) - score(a) || (b === pageState.k) - (a === pageState.k),
  );
  const k = kinds[0];
  if (!score(k)) {
    ptToast("None of those names match a mineral, equipment or rune");
    return;
  }
  const map = Object.assign(
    Object.create(null),
    Object.fromEntries(POOLS[k].map((x) => [x.n.toLowerCase(), x.n])),
  );
  const old = (pageState[k] && pageState[k].tiers) || [];
  const miss = [];
  const used = new Set();
  const tiers = rows.map((r, i) => {
    const o =
      old.find((t) => String(t.label).toLowerCase() === r.label.toLowerCase()) ||
      DEFAULT_TIERS.map(([t, c]) => ({ label: t, c })).find(
        (t) => t.label.toLowerCase() === r.label.toLowerCase(),
      );
    return { id: newRowId() + i, label: r.label, c: o ? o.c : PALETTE[i % PALETTE.length] };
  });
  const rowsOut = {};
  rows.forEach((r, i) => {
    rowsOut[tiers[i].id] = r.items
      .map((x) => {
        const n = map[x.toLowerCase()];
        if (!n) {
          miss.push(x);
          return null;
        }
        if (used.has(n)) return null;
        used.add(n);
        return n;
      })
      .filter(Boolean);
  });
  pageState[k] = { t: title || (pageState[k] && pageState[k].t) || "", tiers, rows: rowsOut };
  pageState.k = k;
  SEL = null;
  EDIT = null;
  save();
  byId("impBox").hidden = true;
  byId("impTx").value = "";
  render();
  ptToast(
    `Loaded ${used.size} ${KIND[k]} into ${tiers.length} rows` +
      (miss.length
        ? `. Not found: ${miss.slice(0, 4).join(", ")}${miss.length > 4 ? ` and ${miss.length - 4} more` : ""}`
        : ""),
  );
};
// picture of the list: one band per row with the item pictures and names
function loadImg(src) {
  return new Promise((r) => {
    const i = new Image();
    i.onload = () => r(i);
    i.onerror = () => r(null);
    i.src = src;
  });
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
byId("toImg").onclick = () => {
  if (!anyRanked()) {
    ptToast("Rank something first");
    return;
  }
  ptExportSave((currentList().t || "Tier list").trim());
};
render();
