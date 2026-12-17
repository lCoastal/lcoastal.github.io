const byId = (id) => document.getElementById(id);
const EQUIPMENT = gameData.equip || [];
const EQUIP_BY_NAME = Object.fromEntries(EQUIPMENT.map((x) => [x.n, x]));
const imageFor = (n) => {
  const x = EQUIP_BY_NAME[n];
  return x && x.img ? (gameData.eimg || {})[x.img] || "" : "";
};
// equipment mutations come from the shared data (src/data/ench.js), with "None" first
const MUTS = [["None", 1, {}], ...gameData.ench.muts.map((x) => [x.n, x.x, x.a])];
const MUTATION_BY_NAME = Object.fromEntries(MUTS.map((m) => [m[0], m]));
const MUTATION_HEX = {
  Silver: "#d6d6d6",
  Gold: "#ffcc33",
  Diamond: "#7fd8ff",
  Granite: "#c8a27a",
  Overclocked: "#6b8cff",
  Festive: "#ff6b6b",
  Sunforged: "#ffc457",
  Prismatic: "#c05bd8",
};
const RARITY_HEX = {
  Common: "#a3adb8",
  Uncommon: "#6cc46e",
  Rare: "#68a6f0",
  Epic: "#b880ee",
  Legendary: "#f2b53a",
  Mythic: "#f0687f",
  Exotic: "#f17ad6",
  Ascended: "#ffd36b",
};
const ONE_ONLY = new Set(EQUIPMENT.filter((x) => /only one can be worn/i.test(x.d || "")).map((x) => x.n));
const PERCENT_STATS = new Set(["Shake Speed", "Size Boost", "Modifier Boost", "Sell Boost", "Dig Speed"]);
// slots: necklace, charm, 6 normal rings, then rings 7 and 8 (unlocked together with Robux)
const SLOTS = [
  ["neck", "Necklace", "Necklace"],
  ["charm", "Charm", "Charm"],
  ...Array.from({ length: 6 }, (_, i) => ["r" + i, "Ring " + (i + 1), "Ring"]),
  ["r6", "Ring 7", "Ring"],
  ["r7", "Ring 8", "Ring"],
];
const blank = (n) => ({
  id: "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
  name: n || randomName(),
  notes: "",
  nRings: 6,
  robux: false,
  slots: {},
});
function randomName() {
  return "";
}
let loadouts = { list: [], cur: null, cmp: null };
try {
  Object.assign(loadouts, JSON.parse(localStorage.getItem("pt-eqload") || "{}"));
} catch (e) {}
// Import the earlier separately named stat presets into the loadout picker once.
if (!Array.isArray(loadouts.list)) loadouts.list = [];
try {
  const key = "pt-equipment-presets-eqload",
    old = JSON.parse(localStorage.getItem(key) || "[]");
  if (old.length) {
    const migrated = old
      .filter((p) => p?.data?.slots)
      .map((p) => ({ ...blank(), ...p.data, name: p.name, id: blank().id }));
    loadouts.list.push(...migrated);
    localStorage.setItem("pt-eqload", JSON.stringify(loadouts));
    localStorage.removeItem(key);
  }
} catch (e) {}
if (!loadouts.list.length) {
  loadouts.list = [blank()];
  loadouts.cur = loadouts.list[0].id;
}
if (!loadouts.list.some((l) => l.id === loadouts.cur)) loadouts.cur = loadouts.list[0].id;
let saved = structuredClone(loadouts.list);
function save() {
  const existing = new Set(loadouts.list.map((l) => l.id));
  saved = saved.filter((l) => existing.has(l.id));
  try {
    localStorage.setItem("pt-eqload", JSON.stringify({ cur: loadouts.cur, cmp: loadouts.cmp, list: saved }));
    return true;
  } catch (e) {
    toast("Could not save loadouts in this browser");
    return false;
  }
}
byId("bSave").onclick = () => {
  if (!document.querySelector("#equipment-entry form").hidden) {
    toast("Apply the entered stats before saving.");
    return;
  }
  const copy = structuredClone(currentLoadout()),
    i = saved.findIndex((l) => l.id === copy.id);
  if (i < 0) saved.push(copy);
  else saved[i] = copy;
  if (save()) toast("Loadout saved");
};
const currentLoadout = () => loadouts.list.find((l) => l.id === loadouts.cur);
const owned = (l, k) => {
  if (k === "neck" || k === "charm") return true;
  if (k === "r6" || k === "r7") return !!l.robux;
  return +k.slice(1) < Math.max(0, Math.min(6, +l.nRings || 0));
};
// one stat line on an item at its stars, quality and mutation
const valOf = (s, v) => {
  const lowStars = v.l === "0" || v.l === "5";
  const lo = lowStars ? s[1] : s[3],
    hi = lowStars ? s[2] : s[4];
  return (
    (lo + ((hi - lo) * (v.q ?? 100)) / 100) * ptMutMul(s[0], (MUTATION_BY_NAME[v.m || "None"] || MUTS[0])[1])
  );
};
function itemStats(v) {
  const x = EQUIP_BY_NAME[v.n];
  if (!x) return [];
  const entered = ptEnteredStats(v);
  if (entered)
    return ptEquipmentFields(x, MUTATION_BY_NAME[v.m] || MUTS[0], v.l).map(([n, p]) => [n, entered[n], p]);
  const out = x.st.map((s) => [s[0], valOf(s, v), !!s[5]]);
  Object.entries((MUTATION_BY_NAME[v.m || "None"] || MUTS[0])[2]).forEach(([n, a]) => {
    const o = out.find((z) => z[0] === n);
    if (o) o[1] += a;
    else out.push([n, a, PERCENT_STATS.has(n)]);
  });
  return out;
}
window.ptEquipmentComparison = (l) => {
  const slots = Object.fromEntries(
    SLOTS.filter(([k]) => owned(l, k) && EQUIP_BY_NAME[l.slots[k]?.n]).map(([k]) => [k, l.slots[k]]),
  );
  return { slots, totals: totals({ ...l, slots }) };
};
function totals(l) {
  const t = {};
  SLOTS.forEach(([k]) => {
    const v = l.slots[k];
    if (!v || !v.n || !owned(l, k)) return;
    itemStats(v).forEach(([n, a, p]) => {
      t[n] = t[n] || { v: 0, p };
      t[n].v += a;
    });
  });
  return t;
}
const ORDER = [
  "Luck",
  "Capacity",
  "Size Boost",
  "Sell Boost",
  "Modifier Boost",
  "Dig Strength",
  "Dig Speed",
  "Shake Strength",
  "Shake Speed",
  "Walk Speed",
  "Inventory Size",
  "Jump Power",
];
const sortStats = (o) =>
  Object.keys(o).sort(
    (a, b) => ((ORDER.indexOf(a) + 99) % 99) - ((ORDER.indexOf(b) + 99) % 99) || a.localeCompare(b),
  );
const valueText = (a, p) => (a < 0 ? "−" : "+") + formatNumber(Math.abs(a), 2) + (p ? "%" : "");
const starText = (v) =>
  ptEnteredStats(v)
    ? "Entered stats"
    : (v.l === "5" ? "5★" : "6★") + ((v.q ?? 100) !== 100 ? `, ${v.q}%` : "");
function tile(l, k, label, kind, big) {
  const own = owned(l, k);
  const v = l.slots[k];
  const x = v && v.n ? EQUIP_BY_NAME[v.n] : null;
  if (!own)
    return `<div class="tile lock${big ? " big" : ""}" aria-label="${escapeHtml(label)} (not unlocked)"><span class="tk">${escapeHtml(label)}</span><span class="tag">Not unlocked</span></div>`;
  if (!x)
    return `<button type="button" class="tile empty${big ? " big" : ""}" data-slot="${k}" aria-label="Pick a ${kind.toLowerCase()} for ${escapeHtml(label)}"><span class="tk">${escapeHtml(label)}</span><span class="plus">+</span><span class="tag">Empty</span></button>`;
  const mu = v.m && v.m !== "None" ? v.m : "";
  const img = imageFor(x.n);
  return `<button type="button" class="tile${big ? " big" : ""}" data-slot="${k}" data-tipk="${k}" style="--tc:var(--pt-no-rarity,${RARITY_HEX[x.r] || "#3a444d"});--mc:var(--pt-no-mutation,${MUTATION_HEX[mu] || "#fff"})" aria-label="${escapeHtml(label)}: ${escapeHtml(x.n)}"><span class="tk">${escapeHtml(label)}</span><span class="st">${ptEnteredStats(v) ? "Entered stats" : (v.l === "5" ? "5★" : "6★") + ", " + (v.q ?? 100) + "%"}</span>${img ? `<img src="${img}" alt="">` : ""}<span class="meta">${mu ? `<span class="mu">${escapeHtml(mu)}</span>` : ""}<span class="tn">${escapeHtml(x.n)}</span><span class="tag" style="color:var(--pt-no-rarity,${RARITY_HEX[x.r]})">${x.r}</span></span></button>`;
}
function render() {
  const l = currentLoadout();
  byId("sel").innerHTML = loadouts.list
    .map(
      (x) =>
        `<option value="${x.id}"${x.id === l.id ? " selected" : ""}>${escapeHtml(x.name || "Untitled loadout")}</option>`,
    )
    .join("");
  if (document.activeElement !== byId("name")) byId("name").value = l.name;
  if (document.activeElement !== byId("notes")) byId("notes").value = l.notes || "";
  byId("nRings").value = l.nRings;
  byId("oRobux").checked = !!l.robux;
  byId("panel").innerHTML =
    `<div class="toprow">${tile(l, "neck", "Necklace", "Necklace", true)}${tile(l, "charm", "Charm", "Charm", true)}</div><h3>Rings</h3><div class="rings">${SLOTS.slice(
      2,
    )
      .map(([k, lab]) => tile(l, k, lab, "Ring"))
      .join("")}</div>`;
  const t = totals(l);
  const ks = sortStats(t);
  byId("sum").innerHTML = ks.length
    ? ks
        .map(
          (n) =>
            `<div class="ln"><span style="color:${statVar(n)}">${escapeHtml(n)}</span><span>${valueText(t[n].v, t[n].p)}</span></div>`,
        )
        .join("")
    : '<p class="hint">Nothing equipped yet. Click a slot to add something.</p>';
  const cnt = SLOTS.filter(([k]) => owned(l, k) && l.slots[k] && l.slots[k].n).length,
    tot = SLOTS.filter(([k]) => owned(l, k)).length;
  byId("sumNote").textContent =
    `${cnt} of ${tot} slots filled. Equipment only: museum, pan, shovel and boosts aren't included.`;
  renderCmp();
}
// ---- hover card with the item's stats ----
const tooltip = byId("tip");
function tipHTML(v) {
  const x = EQUIP_BY_NAME[v.n];
  const mu = v.m && v.m !== "None" ? v.m : "";
  return `<b style="color:var(--pt-no-rarity,${RARITY_HEX[x.r]})">${mu ? `<span style="color:var(--pt-no-mutation,${MUTATION_HEX[mu]})">${escapeHtml(mu)}</span> ` : ""}${escapeHtml(x.n)}</b><small>${x.r} ${escapeHtml(x.slot)}, ${starText(v)}${ONE_ONLY.has(x.n) ? ", only 1 can be worn" : ""}</small>${itemStats(
    v,
  )
    .map(
      ([n, a, p]) =>
        `<div class="ln"><span style="color:var(--pt-no-stat,${statHex(n)})">${escapeHtml(n)}</span><span>${valueText(a, p)}</span></div>`,
    )
    .join("")}`;
}
// in the picker, show an option's stats at the stars, quality and mutation picked above
const pickerValues = (n) => ({
  n,
  l: byId("pkL").value,
  q: Math.max(0, Math.min(100, +byId("pkP").value || 0)),
  m: byId("pkM").value,
});
document.addEventListener("mouseover", (e) => {
  const o = e.target.closest("[data-tipn]");
  if (o) {
    tooltip.innerHTML = tipHTML(pickerValues(o.dataset.tipn));
    tooltip.style.display = "block";
    return;
  }
  const t = e.target.closest("[data-tipk]");
  if (!t) {
    tooltip.style.display = "none";
    return;
  }
  const v = currentLoadout().slots[t.dataset.tipk];
  if (!v || !v.n) return;
  tooltip.innerHTML = tipHTML(v);
  tooltip.style.display = "block";
});
document.addEventListener("focusin", (e) => {
  const o = e.target.closest("[data-tipn]");
  if (!o) return;
  tooltip.innerHTML = tipHTML(pickerValues(o.dataset.tipn));
  const b = o.getBoundingClientRect();
  tooltip.style.display = "block";
  tooltip.style.left = Math.min(innerWidth - tooltip.offsetWidth - 8, b.right + 8) + "px";
  tooltip.style.top = Math.max(8, Math.min(innerHeight - tooltip.offsetHeight - 8, b.top)) + "px";
});
document.addEventListener("mousemove", (e) => {
  if (tooltip.style.display !== "block") return;
  const w = tooltip.offsetWidth,
    h = tooltip.offsetHeight;
  let x = e.clientX + 14,
    y = e.clientY + 14;
  if (x + w > innerWidth - 8) x = e.clientX - w - 14;
  if (y + h > innerHeight - 8) y = innerHeight - h - 8;
  tooltip.style.left = Math.max(8, x) + "px";
  tooltip.style.top = Math.max(8, y) + "px";
});
document.addEventListener("mouseleave", () => (tooltip.style.display = "none"));
// touch screens fire a fake hover on tap: hide the card again so it doesn't stick
["touchstart", "scroll"].forEach((ev) =>
  window.addEventListener(
    ev,
    () => {
      tooltip.style.display = "none";
    },
    { passive: true, capture: true },
  ),
);
// ---- picker ----
let picker = null;
byId("pkM").innerHTML = MUTS.map(
  (m) => `<option value="${m[0]}">${m[0] === "None" ? "No mutation" : m[0] + " (×" + m[1] + ")"}</option>`,
).join("");
function openPick(k) {
  const l = currentLoadout();
  const def = SLOTS.find((s) => s[0] === k);
  const v = l.slots[k] || {};
  picker = { k, kind: def[2], label: def[1], sel: v.n || "" };
  byId("pkT").textContent = `${def[1]}: pick a ${def[2].toLowerCase()}`;
  byId("pkQ").value = "";
  byId("pkL").value = v.l || "6";
  byId("pkP").value = v.q ?? 100;
  byId("pkM").value = v.m || "None";
  byId("ov").hidden = false;
  drawPick();
  setTimeout(() => byId("pkQ").focus(), 0);
}
function drawPick() {
  const l = currentLoadout();
  const q = byId("pkQ").value.trim().toLowerCase();
  const used = new Set(
    SLOTS.filter(([k]) => k !== picker.k && l.slots[k] && l.slots[k].n && owned(l, k)).map(
      ([k]) => l.slots[k].n,
    ),
  );
  const RO = ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"];
  const items = EQUIPMENT.filter(
    (x) =>
      x.slot === picker.kind &&
      (!q || (x.n + " " + x.st.map((s) => s[0]).join(" ")).toLowerCase().includes(q)),
  ).sort((a, b) => RO.indexOf(a.r) - RO.indexOf(b.r) || a.n.localeCompare(b.n));
  byId("pkList").innerHTML =
    items
      .map((x) => {
        const blocked = ONE_ONLY.has(x.n) && used.has(x.n);
        const img = imageFor(x.n);
        return `<button type="button" class="pi" data-pick="${escapeHtml(x.n)}" data-tipn="${escapeHtml(x.n)}" style="--rc:${rarityColor(x.r)}" aria-pressed="${picker.sel === x.n}"${blocked ? ` disabled title="Only 1 can be worn and it's already in another slot"` : ""}>${img ? `<img src="${img}" alt="">` : ""}<span><b>${escapeHtml(x.n)}</b><small>${x.r}${x.ev ? ", limited" : ""}${blocked ? ", already worn" : ""}</small></span></button>`;
      })
      .join("") || '<p class="hint">Nothing matches.</p>';
}
function closePick() {
  byId("ov").hidden = true;
  picker = null;
  tooltip.style.display = "none";
}
function setSlot(patch) {
  const l = currentLoadout();
  l.slots[picker.k] = Object.assign({}, l.slots[picker.k] || {}, patch);
  save();
  render();
}
byId("pkQ").oninput = drawPick;
byId("pkX").onclick = closePick;
byId("ov").addEventListener("click", (e) => {
  if (e.target === byId("ov")) closePick();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !byId("ov").hidden) closePick();
});
byId("pkList").addEventListener("click", (e) => {
  const b = e.target.closest("[data-pick]");
  if (!b || b.disabled) return;
  picker.sel = b.dataset.pick;
  setSlot({
    n: picker.sel,
    l: byId("pkL").value,
    q: Math.max(0, Math.min(100, +byId("pkP").value || 0)),
    m: byId("pkM").value,
  });
  closePick();
});
["pkL", "pkP", "pkM"].forEach((id) =>
  byId(id).addEventListener("change", () => {
    const l = currentLoadout();
    if (picker && l.slots[picker.k] && l.slots[picker.k].n)
      setSlot({
        l: byId("pkL").value,
        q: Math.max(0, Math.min(100, +byId("pkP").value || 0)),
        m: byId("pkM").value,
      });
  }),
);
byId("pkClear").onclick = () => {
  const l = currentLoadout();
  delete l.slots[picker.k];
  save();
  render();
  closePick();
};
byId("panel").addEventListener("click", (e) => {
  const t = e.target.closest("[data-slot]");
  if (t) {
    tooltip.style.display = "none";
    openPick(t.dataset.slot);
  }
});
// ---- loadout list, name, slots, notes ----
byId("sel").onchange = () => {
  loadouts.cur = byId("sel").value;
  if (loadouts.cmp === loadouts.cur) loadouts.cmp = null;
  save();
  render();
};
byId("bNew").onclick = () => {
  const n = blank();
  const c = currentLoadout();
  n.nRings = c.nRings;
  n.robux = c.robux;
  loadouts.list.push(n);
  loadouts.cur = n.id;
  save();
  render();
  byId("name").focus();
  byId("name").select();
};
byId("bDup").onclick = () => {
  const c = JSON.parse(JSON.stringify(currentLoadout()));
  c.id = blank().id;
  c.name = (c.name || "Loadout") + " (copy)";
  loadouts.list.push(c);
  loadouts.cur = c.id;
  save();
  render();
  toast("Duplicated");
};
let armDel = false,
  deleteTimer = null;
byId("bDel").onclick = () => {
  if (!armDel) {
    armDel = true;
    byId("bDel").textContent = "Click again to delete";
    clearTimeout(deleteTimer);
    deleteTimer = setTimeout(() => {
      armDel = false;
      byId("bDel").textContent = "Delete loadout";
    }, 3000);
    return;
  }
  armDel = false;
  byId("bDel").textContent = "Delete loadout";
  const gone = currentLoadout().name;
  loadouts.list = loadouts.list.filter((l) => l.id !== loadouts.cur);
  if (!loadouts.list.length) loadouts.list = [blank()];
  loadouts.cur = loadouts.list[0].id;
  if (!loadouts.list.some((l) => l.id === loadouts.cmp)) loadouts.cmp = null;
  save();
  render();
  toast(`Deleted "${gone}"`);
};
byId("name").oninput = () => {
  currentLoadout().name = byId("name").value;
  save();
  const o = byId("sel").querySelector(`option[value="${loadouts.cur}"]`);
  if (o) o.textContent = byId("name").value || "Untitled loadout";
  renderCmp();
};

byId("notes").oninput = () => {
  currentLoadout().notes = byId("notes").value;
  save();
};
byId("nRings").oninput = () => {
  currentLoadout().nRings = Math.max(0, Math.min(6, +byId("nRings").value || 0));
  save();
  render();
};
byId("oRobux").onchange = () => {
  currentLoadout().robux = byId("oRobux").checked;
  save();
  render();
};
// ---- compare ----
// % better or worse than the other loadout; "new" when the other has none of that stat
const percentText = (a, b, n) => {
  if (Math.abs(a - b) < 1e-9) return "same";
  if (Math.abs(b) < 1e-9) return ptGood(n, a) > 0 ? "new" : "-";
  const p = ((a - b) / Math.abs(b)) * 100;
  return (
    (p > 0 ? "+" : "−") +
    formatNumber(Math.abs(p), Math.abs(p) < 10 ? 1 : 0) +
    "%" +
    (ptGood(n, p) > 0 ? " better" : " worse")
  );
};
function renderCmp() {
  const l = currentLoadout();
  const others = loadouts.list.filter((x) => x.id !== l.id);
  byId("cmpSel").innerHTML =
    `<option value="">${others.length ? "Pick a loadout" : "Make another loadout to compare"}</option>` +
    others
      .map(
        (x) =>
          `<option value="${x.id}"${x.id === loadouts.cmp ? " selected" : ""}>${escapeHtml(x.name || "Untitled loadout")}</option>`,
      )
      .join("");
  const o = others.find((x) => x.id === loadouts.cmp);
  if (!o) {
    byId("cmp").innerHTML =
      '<p class="hint">Pick another saved loadout to see the stat differences side by side.</p>';
    return;
  }
  const a = totals(l),
    b = totals(o);
  const ks = sortStats(Object.assign({}, a, b));
  const rows = ks
    .map((n) => {
      const va = (a[n] || { v: 0 }).v,
        vb = (b[n] || { v: 0 }).v,
        p = (a[n] || b[n]).p;
      const d = va - vb;
      const gd = ptGood(n, d),
        cl = gd > 1e-9 ? "up" : gd < -1e-9 ? "dn" : "";
      return `<tr><td style="color:${statVar(n)}">${escapeHtml(n)}</td><td data-l="${escapeHtml(l.name)}">${valueText(va, p)}</td><td data-l="${escapeHtml(o.name)}">${valueText(vb, p)}</td><td class="${cl}" data-l="Difference">${Math.abs(d) < 1e-9 ? "same" : valueText(d, p)}</td><td class="${cl}" data-l="% better / worse">${percentText(va, vb, n)}</td></tr>`;
    })
    .join("");
  // which slots hold something different
  const desc = (v) =>
    v && v.n ? `${v.m && v.m !== "None" ? v.m + " " : ""}${v.n} (${starText(v)})` : "empty";
  const diffs = SLOTS.filter(([k]) => owned(l, k) || owned(o, k))
    .map(([k, lab]) => {
      const x = owned(l, k) ? desc(l.slots[k]) : "not unlocked",
        y = owned(o, k) ? desc(o.slots[k]) : "not unlocked";
      return x === y ? null : `<li><b>${escapeHtml(lab)}:</b> ${escapeHtml(x)} vs ${escapeHtml(y)}</li>`;
    })
    .filter(Boolean);
  byId("cmp").innerHTML =
    `<div data-lx="l-df74e8"><table class="cmp"><tr><th>Stat</th><th>${escapeHtml(l.name)}</th><th>${escapeHtml(o.name)}</th><th>Difference</th><th title="How much better or worse this loadout is than the other one, for each stat">% better / worse</th></tr>${rows || '<tr><td colspan="5" class="hint">Both are empty.</td></tr>'}</table></div>${diffs.length ? `<p class="lab" data-lx="l-350411">Different slots</p><ul class="diffl">${diffs.join("")}</ul>` : '<p class="hint" data-lx="l-d43169">Same items in every slot.</p>'}`;
}
byId("cmpSel").onchange = () => {
  loadouts.cmp = byId("cmpSel").value || null;
  save();
  renderCmp();
};
// ---- copy as text ----
function toast(t) {
  const d = document.createElement("div");
  d.className = "toast";
  d.setAttribute("role", "status");
  d.textContent = t;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2200);
}
function asText(l) {
  const lines = [l.name || "Loadout"];
  const one = (v) =>
    v && v.n ? `${v.m && v.m !== "None" ? v.m + " " : ""}${v.n} (${starText(v)})` : "empty";
  lines.push("Necklace: " + one(l.slots.neck), "Charm: " + one(l.slots.charm));
  const rs = SLOTS.slice(2)
    .filter(([k]) => owned(l, k))
    .map(([k]) => l.slots[k])
    .filter((v) => v && v.n);
  const g = [];
  rs.forEach((v) => {
    const s = one(v);
    const o = g.find((x) => x.s === s);
    if (o) o.c++;
    else g.push({ s, c: 1 });
  });
  lines.push("Rings: " + (g.length ? g.map((x) => `${x.c}× ${x.s}`).join(", ") : "none"));
  const t = totals(l);
  const ks = sortStats(t);
  if (ks.length) lines.push("", "Totals: " + ks.map((n) => `${n} ${valueText(t[n].v, t[n].p)}`).join(", "));
  if ((l.notes || "").trim()) lines.push("", "Notes: " + l.notes.trim());
  return lines.join("\n");
}
function copyText(txt) {
  const done = () => toast("Copied");
  const fb = () => {
    const ta = document.createElement("textarea");
    ta.value = txt;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      done();
    } catch (e) {
      toast("Copy not available here");
    }
    ta.remove();
  };
  try {
    navigator.clipboard.writeText(txt).then(done, fb);
  } catch (e) {
    fb();
  }
}
byId("bCopy").onclick = () => copyText(asText(currentLoadout()));
// ---- save as image: the equipment panel, the totals and the notes ----
byId("bImg").onclick = () =>
  ptExportSave((currentLoadout().name || "Loadout").trim() || "Loadout", { toast });
window.ptOpenFor = (kind, name) => {
  const x = EQUIP_BY_NAME[name];
  if (!x) return;
  const l = currentLoadout();
  const k =
    x.slot === "Necklace"
      ? "neck"
      : x.slot === "Charm"
        ? "charm"
        : (SLOTS.slice(2).find(([k]) => owned(l, k) && !(l.slots[k] && l.slots[k].n)) || ["r0"])[0];
  openPick(k);
};
render();

ptEquipmentEditor({
  tool: "eqload",
  managePresets: false,
  entries: () =>
    SLOTS.filter(([k]) => owned(currentLoadout(), k) && EQUIP_BY_NAME[currentLoadout().slots[k]?.n]).map(
      ([k, label]) => {
        const item = currentLoadout().slots[k];
        return {
          item,
          label,
          mutation: item.m,
          stars: item.l,
          stats: ptEquipmentFields(EQUIP_BY_NAME[item.n], MUTATION_BY_NAME[item.m] || MUTS[0], item.l),
        };
      },
    ),
  snapshot: () => currentLoadout(),
  restore: (data) => {
    const l = { ...data, id: blank().id };
    loadouts.list.push(l);
    loadouts.cur = l.id;
  },
  maximum: () =>
    Object.values(currentLoadout().slots).forEach((v) => {
      if (v) v.q = 100;
    }),
  refresh: () => {
    save();
    render();
  },
});
