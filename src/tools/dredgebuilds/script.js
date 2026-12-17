// Dredge builds: four builds for every Dredge Master request, worked out from your skips when you calculate them

const RARITY_ORDER = ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"];
const RARITY_HEX = {
  Exotic: "#f17ad6",
  Mythic: "#f0687f",
  Legendary: "#f2b53a",
  Epic: "#b880ee",
  Rare: "#68a6f0",
  Uncommon: "#6cc46e",
  Common: "#a3adb8",
};
// four builds; build 4 is used with two shovels (D and E in the data)
const BUILDS = { "1": ["A"], "2": ["B"], "3": ["C"], "4": ["D", "E"] };
const BUILD_NAMES = {
  "1": [
    "Uncapped luck, with totems",
    "No luck cap, totems on, and one dig fills the pan. Only for requests over your time limit.",
  ],
  "2": [
    "Uncapped luck, no totems",
    "No luck cap and no totems. For everything that doesn't want a luck cap.",
  ],
  "3": [
    "100k luck cap",
    "Over 100k luck, everything else in capacity and speed. For requests that want a 50k or 100k luck cap, and Legendaries that go quicker with more minerals a pan.",
  ],
  "4": [
    "25k luck cap",
    "Over 25k luck, everything else in capacity and speed. For luck caps of 25k and less. Commons to Rares on a second shovel with Excavating (never Lifespring Oasis), Epics on the enchanted shovel.",
  ],
};
// what a build has to do, for backups that would break it
const BUILD_NEEDS = { "1": "more than one dig", "3": "luck under 100k", "4": "luck under 25k" };
const SHORT = {
  "1": "Couldn't fill the pan in one dig with what's left.",
  "3": "Couldn't reach 100k luck with what's left, so the cap is lower.",
  "4": "Couldn't reach 25k luck with what's left, so the cap is lower.",
};
const buildOf = (k) => Object.keys(BUILDS).find((b) => BUILDS[b].includes(k));
const buildKeys = () => Object.keys(BUILDS);
const parentWin = window.parent;
const iconHtml = (kind, n) => {
  let p = "";
  try {
    p = parentWin.ptIcon(kind, n);
  } catch (e) {}
  return p ? `<img src="${p}" alt="">` : "<i></i>";
};
const itemHtml = (kind, n, extra) =>
  `<div class="it">${iconHtml(kind, n)}<span>${escapeText(n)}${extra ? ` <em>${escapeText(extra)}</em>` : ""}</span></div>`;
const byId = (id) => document.getElementById(id);
const formatCount = (v, d = 0) =>
  Number(v).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
const escapeText = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const isSmallScreen = () => innerWidth < 640;
const compactNumber = (v) =>
  isSmallScreen() && v >= 1000 ? formatCount(v / 1000, v < 1e4 ? 1 : 0) + "k" : formatCount(v);
const formatMinutes = (m) =>
  isSmallScreen()
    ? m < 1
      ? formatCount(m * 60) + "s"
      : m < 90
        ? formatCount(m, m < 10 ? 1 : 0) + "m"
        : formatCount(m / 60, 1) + "h"
    : m < 1
      ? formatCount(m * 60) + " s"
      : m < 90
        ? formatCount(m, m < 10 ? 1 : 0) + " min"
        : formatCount(m / 60, 1) + " h";
let pageState = {
  v: 4,
  fb: "",
  th: 15,
  show: ["1", "2", "3", "4"],
  q: "",
  x: "",
  rar: "",
  sort: "t",
  dir: -1,
  find: "",
  skip: DEFAULT_DATA.skip || [],
  data: null,
  thorough: false,
  lim: false,
};
// nothing is filled in for you: older saves that had example quests, experience or skips start clean
try {
  const o = JSON.parse(localStorage.getItem("pt-dbuilds") || "{}");
  if (![2, 3, 4].includes(o.v)) {
    delete o.q;
    delete o.x;
    delete o.skip;
  }
  if (o.v !== 4) {
    delete o.data;
    delete o.show;
    delete o.fb;
    delete o.dur;
  }
  Object.assign(pageState, o, { v: 4 });
} catch (e) {}
const save = () => {
  try {
    const o = Object.assign({}, pageState);
    delete o.data;
    localStorage.setItem("pt-dbuilds", JSON.stringify(o));
  } catch (e) {}
};
// builds only exist once you calculate them, and only until the page is reloaded
let DATA = null;
delete pageState.data;
const getData = () => DATA;
const KEYS = () => Object.keys(getData().builds);
const extraFlatLuck = () => 3 * (+pageState.q || 0) + 5 * (+pageState.x || 0) - (getData().flat || 0);
const luckOf = (k) => getData().builds[k].t.Luck + getData().builds[k].M * extraFlatLuck();
function chance(L, lo, hi, sn, rb) {
  const f = (l) => Math.pow(1 - lo, l) - Math.pow(1 - hi, l);
  return (
    ((0.2891 * f(1) +
      0.028 * f(Math.max(1, 0.04317 * L)) +
      0.1905 * f(Math.max(1, 0.40579 * L)) +
      0.4924 * f(Math.max(1, 1.74153 * L))) /
      sn) *
    rb
  );
}
function buildResult(m, k) {
  const [z, zt, cap, items, sec, lo, hi, sn, rb] = m[k];
  if (!z) return { k, z: "", cap: 0, p: 0, items, per: 0, pans: Infinity, min: Infinity, sec };
  const L0 = Math.max(1, luckOf(k)),
    L = cap > 0 && cap < L0 ? cap * 0.56 : L0;
  const p = chance(L, lo, hi, sn, rb),
    per = p * items;
  return { k, z, cap, L, p, items, per, pans: m.N / per, min: ((m.N / per) * sec) / 60, sec };
}
// build A (totems) only when the best build without totems would take longer than your limit
// near ties go to the build made for that request, so the table matches what each build is for
function pick(m) {
  const L = KEYS()
      .filter((k) => k !== "A")
      .map((k) => buildResult(m, k))
      .sort((a, b) => a.min - b.min),
    own = L.find((x) => x.k === m.g),
    o = own && isFinite(own.min) && own.min <= L[0].min * 1.05 ? own : L[0];
  const th = pageState.th === "" || pageState.th == null ? 15 : +pageState.th;
  return !o || !isFinite(o.min) || o.min > th ? buildResult(m, "A") : o;
}
function usedNames() {
  const set = new Set(DEFAULT_DATA.used);
  Object.values(DATA ? DATA.builds : {}).forEach((b) => {
    [b.pan, b.panEn, b.shovel, b.shEn, b.trinket]
      .concat(
        b.slots.map((s) => s && s.n),
        b.runes,
        Object.values(b.mus)
          .flat()
          .map((x) => x.m),
      )
      .forEach((n) => {
        if (n && n !== "Any") set.add(n);
      });
  });
  return [...set].sort();
}
// everything that can be skipped (the "Skip something else" list); saved skips that don't exist are dropped
let NAMES = [];
{
  const real = new Set(
    (DEFAULT_DATA.names || []).concat(
      gameData.equip.map((x) => x.n),
      gameData.gear.pans.map((x) => x.name),
      gameData.gear.shovels.map((x) => x.name),
      gameData.mins.map((x) => x.n),
      ((gameData.x2 || {}).trinkets || []).map((x) => x.n),
      ((gameData.x2 || {}).runes || []).map((x) => x.n),
    ),
  );
  pageState.skip = [...new Set(Array.isArray(pageState.skip) ? pageState.skip : [])].filter((n) =>
    real.has(n),
  );
}
function drawSkips() {
  const used = usedNames(),
    all = [...new Set(used.concat(pageState.skip))].sort();
  byId("skips").innerHTML = all
    .map(
      (n) =>
        `<button type="button" class="chip${pageState.skip.includes(n) ? " sk" : ""}" data-n="${escapeText(n)}" aria-pressed="${pageState.skip.includes(n)}">${escapeText(n)}</button>`,
    )
    .join("");
  byId("allNames").innerHTML = (NAMES = [
    ...new Set(
      (DEFAULT_DATA.names || []).concat(
        pageState.lim
          ? gameData.equip
              .concat(
                gameData.gear.pans.map((x) => ({ n: x.name })),
                gameData.gear.shovels.map((x) => ({ n: x.name })),
                gameData.mins.filter((x) => x.mu),
                (gameData.x2 || {}).trinkets || [],
              )
              .map((x) => x.n)
          : [],
      ),
    ),
  ].sort())
    .map((n) => `<option value="${escapeText(n)}">`)
    .join("");
  const dirty =
    DATA &&
    (JSON.stringify([...pageState.skip].sort()) !== JSON.stringify([...(DATA.skip || [])].sort()) ||
      !!pageState.lim !== !!DATA.lim ||
      (+ptInv.prog().rings || 8) !== DATA.rings);
  byId("status").textContent = !DATA
    ? ""
    : dirty
      ? "Choices changed: calculate again to update the builds."
      : "";
  const sb = byId("stale");
  if (sb) sb.hidden = !dirty;
}
function drawBsel() {
  byId("bsel").innerHTML = buildKeys()
    .map(
      (k) =>
        `<button type="button" class="bopt" data-b="${k}" aria-pressed="${pageState.show.includes(k)}"><span class="bk">${k}</span><span><b>${BUILD_NAMES[k][0]}</b><span class="d">${BUILD_NAMES[k][1]}</span></span></button>`,
    )
    .join("");
}
// lay out a group of slots (rings, runes, one museum rarity) in its usual number of rows, putting the same thing in the same row wherever it fits
function alignRows(ks, lists, key, N) {
  N = Math.max(N || 0, ...ks.map((k) => lists[k].filter(Boolean).length));
  const grid = Array.from({ length: N }, () => ks.map(() => null));
  const left = ks.map((k) => lists[k].filter(Boolean).slice());
  // things more builds share go first; each copy goes in the first row that's free in every build that has one left
  const cnt = new Map();
  left.forEach((L) => new Set(L.map(key)).forEach((n) => cnt.set(n, (cnt.get(n) || 0) + 1)));
  const shared = [...cnt]
    .filter(([, c]) => c > 1)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([n]) => n);
  for (const n of shared) {
    for (;;) {
      const js = ks.map((_, j) => j).filter((j) => left[j].some((x) => key(x) === n));
      if (js.length < 2) break;
      const r = grid.findIndex((row) => js.every((j) => row[j] === null));
      if (r < 0) break;
      js.forEach((j) => {
        const i = left[j].findIndex((x) => key(x) === n);
        grid[r][j] = left[j][i];
        left[j].splice(i, 1);
      });
    }
  }
  left.forEach((L, j) =>
    L.forEach((x) => {
      const r = grid.findIndex((row) => row[j] === null);
      grid[r][j] = x;
    }),
  );
  return grid;
}
// the order to show each build's minerals of one rarity in, so the same mineral is in the same row in as many builds as possible.
// Every order is tried (at most 3 displays a rarity) and no rows are added; without anything to line up they stay as they are
function alignMuseum(ks, get, N) {
  const perms = (n) =>
    n < 1
      ? [[]]
      : perms(n - 1)
          .flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)]))
          .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const PS = perms(N),
    same = (a, b) => (a && b && a.m !== "Any" && a.m === b.m ? (a.u === b.u ? 101 : 100) : 0);
  let best = null,
    bs = -1;
  const go = (j, o, sc) => {
    if (j === ks.length) {
      if (sc > bs) {
        bs = sc;
        best = o;
      }
      return;
    }
    for (const p of j ? PS : PS.slice(0, 1)) {
      let add = 0;
      for (let h = 0; h < j; h++)
        for (let r = 0; r < N; r++) add += same(get(ks[h], o[h][r]), get(ks[j], p[r]));
      go(j + 1, [...o, p], sc + add);
    }
  };
  go(0, [], 0);
  return best;
}
// why a piece was picked: how much slower the best swap is, and what would change
function whyTxt(w) {
  if (!w || !w.alt) return "";
  const pl = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const one = (v) => {
    const p = [];
    const t = [];
    if (v.dd >= 0.3) t.push(pl(+v.dd.toFixed(1), "fewer dig"));
    else if (v.dd <= -0.3) t.push(pl(+(-v.dd).toFixed(1), "more dig"));
    if (v.ds > 0) t.push(pl(v.ds, "fewer shake"));
    else if (v.ds < 0) t.push(pl(-v.ds, "more shake"));
    if (t.length) p.push(t.join(" and ") + " a pan");
    if (Math.abs(v.L) >= 0.5) p.push(`${v.L > 0 ? "+" : "−"}${formatCount(Math.abs(v.L), 1)}% luck`);
    const it = v.it != null ? v.it : v.C;
    if (Math.abs(it) >= 0.5) p.push(`${it > 0 ? "+" : "−"}${formatCount(Math.abs(it), 1)}% minerals a pan`);
    if (v.sp != null && Math.abs(v.sp) >= 1)
      p.push(`pans ${formatCount(Math.abs(v.sp))}% ${v.sp > 0 ? "quicker" : "slower"}`);
    if (v.T) p.push(`${v.T > 0 ? "+" : "−"}${formatCount(Math.abs(v.T))} toughness`);
    return p.join(", ");
  };
  // the first way the build is used leads; the other is only mentioned when its digs or shakes differ
  const taps = (v) => {
    const t = [];
    if (v.dd >= 0.3) t.push(pl(+v.dd.toFixed(1), "fewer dig"));
    else if (v.dd <= -0.3) t.push(pl(+(-v.dd).toFixed(1), "more dig"));
    if (v.ds > 0) t.push(pl(v.ds, "fewer shake"));
    else if (v.ds < 0) t.push(pl(-v.ds, "more shake"));
    return t.length ? t.join(" and ") + " a pan" : "same digs and shakes";
  };
  let body = one(w.v[0]);
  if (w.v[1] && taps(w.v[1]) !== taps(w.v[0]))
    body = (body ? `${w.v[0].lab}: ${body}; ` : "") + `${w.v[1].lab}: ${taps(w.v[1])}`;
  return body;
}
// backup lines under a piece: the best swap (and the next best mutation), plus why this beats the backup
const speedNote = (l, brk) =>
  [
    brk,
    l > 0.05
      ? formatCount(l, 1) + "% slower"
      : l < -0.05
        ? formatCount(-l, 1) + "% faster"
        : brk
          ? "same speed"
          : "same",
  ]
    .filter(Boolean)
    .join(", ");
// S.bk off: no backups, no reasons, no notes, so the builds take far less room
const backupsOn = () => pageState.bk !== false;
function backupHtml(w, o) {
  if (!backupsOn()) return "";
  o = o || {};
  const L = [],
    lab = o.lab || "Backup";
  if (w && w.alt) {
    const alt = escapeText(w.alt) + (w.altM && w.altM !== "None" ? " " + escapeText(w.altM) : "");
    if (!isFinite(w.loss) || w.loss > 1000)
      L.push(`${lab}: none, ${o.zone || "no other shovel is tough enough for every zone these use"}`);
    else if (w.loss < -0.05 && o.shared && !w.brk)
      L.push(
        `${lab}: ${alt} would be ${formatCount(-w.loss, 1)}% faster for this build alone, but this is shared with build 1`,
      );
    else L.push(`${lab}: ${alt} (${speedNote(w.loss, w.brk && o.brk)})`);
    if (pageState.why !== false && isFinite(w.loss) && w.loss <= 1000 && w.loss > 0.05 && w.v && w.v.length) {
      const r = whyTxt(w);
      if (r) L.push(`<span class="wy">Why not the backup: ${escapeText(r)}</span>`);
    }
  }
  if (o.mut) L.push(`Backup mutation: ${escapeText(o.mut.m)} (${speedNote(o.mut.loss, o.mut.brk && o.brk)})`);
  return L.length ? `<div class="why">${L.join("<br>")}</div>` : "";
}
function drawBuilds() {
  if (!DATA) return drawAll();
  const WH = (k) => (getData().why || {})[k] || { slots: {}, runes: {} };
  const bs = buildKeys().filter((k) => pageState.show.includes(k)),
    V = (k) => getData().builds[BUILDS[k][0]],
    W = (k) => getData().builds[BUILDS[k][1] || BUILDS[k][0]];
  const MS = { Exotic: 1, Mythic: 2, Legendary: 3, Epic: 3, Rare: 3, Uncommon: 3, Common: 3 };
  const two = (k, a, b) => (a === b ? a : `${a} <span class="muted">/ ${b}</span>`);
  const rows = [
    [
      "head",
      "",
      (j) => {
        const k = bs[j];
        return `<div class="bh"><span class="bk">${k}</span> <b>${BUILD_NAMES[k][0]}</b></div><div class="use">${BUILD_NAMES[k][1]}</div>${(getData().short || {})[k] ? `<div class="use" style="color:var(--warn,#d9a441)">${SHORT[k]}</div>` : ""}`;
      },
    ],
  ];
  rows.push([
    "note",
    "",
    () =>
      bs
        .map(
          (k) =>
            `<td class="hint">${k === "1" ? "Stats with totems on" : k === "4" ? "Stats: Excavating shovel / enchanted shovel" : "Stats without totems"}</td>`,
        )
        .join(""),
  ]);
  const st = (l, f) =>
    rows.push([
      "stat",
      l,
      (j) => {
        const k = bs[j];
        const [a, b] = BUILDS[k];
        return b ? two(k, f(a), f(b)) : f(a);
      },
    ]);
  const T = (v, s) => getData().builds[v].t[s];
  st("Luck", (v) => formatCount(luckOf(v)));
  st("Capacity", (v) => formatCount(T(v, "Capacity")));
  st("Dig Strength", (v) => formatCount(T(v, "Dig Strength")));
  st("Shake Strength", (v) => formatCount(T(v, "Shake Strength")));
  st("Dig Speed", (v) => formatCount(T(v, "Dig Speed")) + "%");
  st("Shake Speed", (v) => formatCount(T(v, "Shake Speed")) + "%");
  const ipp = (v) => {
    const xs = getData()
      .mins.filter((m) => m.g === v && m[v] && m[v][0])
      .map((m) => m[v][3])
      .sort((a, b) => a - b);
    return xs.length ? xs[xs.length >> 1] : 0;
  };
  st(
    "Items per pan",
    (v) =>
      formatCount(ipp(v)) +
      (v === "D" && getData().builds.D.shEn === "Excavating"
        ? ' <span class="muted">(Excavating ×1.75)</span>'
        : ""),
  );
  st("Digs / shakes", (v) => `${formatCount(getData().builds[v].digs, 1)} / ${getData().builds[v].shakes}`);
  st("Per pan", (v) => formatCount(getData().builds[v].sec, 2) + " s");
  rows.push(["sec", "Tools"]);
  const TL = (k) => WH(k).tools || {},
    sh = (k) => k !== "1";
  rows.push([
    "item",
    "Pan",
    (j) => {
      const k = bs[j],
        b = V(k),
        t = TL(k);
      return (
        itemHtml("Pan", b.pan, b.panEn || "no enchant") +
        backupHtml(t.pan, {
          lab: "Backup pan",
          shared: sh(k),
          brk: BUILD_NEEDS[k],
          zone: "nothing else works",
        }) +
        backupHtml(t.panEn, {
          lab: "Backup enchant",
          shared: sh(k),
          brk: BUILD_NEEDS[k],
          zone: "nothing else works",
        })
      );
    },
  ]);
  rows.push([
    "item",
    "Shovel",
    (j) => {
      const k = bs[j],
        a = V(k),
        b = W(k),
        t = TL(k);
      const enc =
        backupHtml(t.shovel, { lab: "Backup shovel", shared: sh(k), brk: BUILD_NEEDS[k] }) +
        backupHtml(t.shEn, {
          lab: "Backup enchant",
          shared: sh(k),
          brk: BUILD_NEEDS[k],
          zone: "nothing else works",
        });
      if (a.shovel === b.shovel && a.shEn === b.shEn)
        return itemHtml("Shovel", a.shovel, a.shEn || "no enchant") + enc;
      return (
        itemHtml("Shovel", a.shovel, (a.shEn || "no enchant") + " · Commons to Rares") +
        backupHtml(t.exShovel, { lab: "Backup shovel for Excavating", brk: BUILD_NEEDS[k] }) +
        itemHtml("Shovel", b.shovel, (b.shEn || "no enchant") + " · Epics") +
        enc
      );
    },
  ]);
  rows.push([
    "item",
    "Trinket",
    (j) => {
      const b = V(bs[j]),
        W = WH(bs[j]);
      return b.trinket
        ? `<div class="it noic"><span>${escapeText(b.trinket)}</span></div>` +
            backupHtml(W.trinket, { brk: BUILD_NEEDS[bs[j]] })
        : "-";
    },
  ]);
  rows.push(["sec", "Equipment"]);
  rows.push([
    "item",
    "Necklace",
    (j) => {
      const x = V(bs[j]).slots[0];
      const w = WH(bs[j]).slots.neck || {};
      return x
        ? itemHtml("Equipment", x.n, x.m) + backupHtml(w.alt, { mut: w.mut, brk: BUILD_NEEDS[bs[j]] })
        : "-";
    },
  ]);
  rows.push([
    "item",
    "Charm",
    (j) => {
      const x = V(bs[j]).slots[1];
      const w = WH(bs[j]).slots.charm || {};
      return x
        ? itemHtml("Equipment", x.n, x.m) + backupHtml(w.alt, { mut: w.mut, brk: BUILD_NEEDS[bs[j]] })
        : "-";
    },
  ]);
  const grp = (label, lists, key, draw, N) => {
    const R = alignRows(bs, lists, key, N);
    R.forEach((row, i) => rows.push(["item", i === 0 ? label : "", (j) => (row[j] ? draw(row[j]) : "-")]));
  };
  const lists = {};
  bs.forEach(
    (k) =>
      (lists[k] = V(k)
        .slots.slice(2)
        .map((x, i) => x && Object.assign({}, x, { w: WH(k).slots["r" + i] || {} }))),
  );
  // each build's own order: the ring it would miss most first
  for (let i = 0; i < (getData().rings || 8); i++)
    rows.push([
      "item",
      i ? "" : "Rings",
      (j) => {
        const x = lists[bs[j]][i];
        return x
          ? itemHtml("Equipment", x.n, x.m) + backupHtml(x.w.alt, { mut: x.w.mut, brk: BUILD_NEEDS[bs[j]] })
          : "-";
      },
    ]);
  rows.push(["sec", "Runes"]);
  const rl = {};
  bs.forEach((k) => (rl[k] = V(k).runes.map((r) => ({ r, k, w: WH(k).runes[r] }))));
  grp(
    "Runes",
    rl,
    (x) => x.r,
    (x) => itemHtml("Rune", x.r) + backupHtml(x.w, { brk: BUILD_NEEDS[x.k] }),
    5,
  );
  rows.push(["sec", "Museum"]);
  rows.push([
    "raw",
    "",
    () =>
      bs
        .map(
          (k) =>
            `<td data-noexport><span class="chips"><button type="button" class="chip" data-mroute="${k}">Open in Farm route</button><button type="button" class="chip" data-mcopy="${k}">Copy as text</button></span></td>`,
        )
        .join(""),
  ]);
  const MU = getData().museums || {};
  const cell = (k, r, i) => {
    const x = (V(k).mus[r] || [])[i];
    const bk = ((MU[k] || {}).bk || {})[r];
    const b = bk && bk[i];
    const anyU = x && x.m === "Any" && x.u && x.u !== "None";
    const main = anyU
      ? `<div class="it"><i></i><span>Any ${escapeText(r)} <em>${escapeText(x.u)}</em></span></div>`
      : x && x.m !== "Any"
        ? itemHtml("Mineral", x.m, x.u)
        : `<div class="it"><i></i><span class="muted">Any ${escapeText(r)} (none left that helps)</span></div>`;
    const sub = [];
    if (b && backupsOn()) {
      if (b.mod && x && (x.m !== "Any" || anyU))
        sub.push(
          `Backup modifier: ${escapeText(b.mod)} (${speedNote(b.modLoss, b.modBrk && BUILD_NEEDS[k])})`,
        );
      if (b.alt)
        sub.push(
          `Backup: ${escapeText(b.alt.m)} ${escapeText(b.alt.u)} (${speedNote(b.altLoss, b.altBrk && BUILD_NEEDS[k])})`,
        );
    }
    return `<td class="mus">${main}${sub.length ? `<div class="bku">${sub.join("<br>")}</div>` : ""}</td>`;
  };
  RARITY_ORDER.forEach((r) => {
    const o = alignMuseum(bs, (k, i) => (V(k).mus[r] || [])[i], MS[r]);
    for (let i = 0; i < MS[r]; i++)
      rows.push(["raw", i === 0 ? r : "", () => bs.map((k, j) => cell(k, r, o[j][i])).join("")]);
  });
  rows.push(["sec", "Boosts"]);
  rows.push(["item", "Totems", (j) => (bs[j] === "1" ? "Luck, Strength, Luminant" : "None")]);
  rows.push(["item", "Potions", () => "Every money potion"]);
  byId("builds").innerHTML =
    `<div class="tw"><table class="bt" style="min-width:${(isSmallScreen() ? 84 : 120) + bs.length * (backupsOn() ? (isSmallScreen() ? 220 : 260) : isSmallScreen() ? 160 : 170)}px"><colgroup><col style="width:${isSmallScreen() ? 84 : 120}px">${bs.map(() => "<col>").join("")}</colgroup><tbody>` +
    rows
      .map(([t, l, f]) =>
        t === "sec"
          ? `<tr class="sec"><th colspan="${bs.length + 1}">${l}</th></tr>`
          : t === "raw" || t === "note"
            ? `<tr class="${t === "raw" ? "item" : "note"}"><th>${escapeText(l)}</th>${f()}</tr>`
            : `<tr class="${t}"><th>${escapeText(l)}</th>${bs.map((k, j) => `<td>${f(j)}</td>`).join("")}</tr>`,
      )
      .join("") +
    `</tbody></table></div>` +
    (!backupsOn()
      ? ""
      : `<p class="hint">Items per pan is capacity with every drop boost added, for the requests that variant is used on. The Excavating shovel has less of every stat, but Excavating gives 1.75× items on Commons to Rares, and their luck caps mean the lower luck costs nothing, so those requests finish about a third faster. All gear 6★ at 100%. Rings are in order of how much they help each build, the most important first. The same rune sits in the same row wherever it fits. Digs are an average where Critical runes give some digs 2× strength.</p>`);
}
function drawTable() {
  if (!DATA) return drawAll();
  const rows = getData()
    .mins.map((m) => Object.assign({ m }, pick(m)))
    .filter(
      (x) =>
        (pageState.fb ? buildOf(x.k) === pageState.fb : pageState.show.includes(buildOf(x.k))) &&
        (!pageState.rar || x.m.r === pageState.rar) &&
        (!pageState.find || (x.m.n + " " + x.z).toLowerCase().includes(pageState.find.toLowerCase())),
    );
  const key =
    {
      n: (x) => x.m.n,
      r: (x) => RARITY_ORDER.indexOf(x.m.r),
      b: (x) => buildOf(x.k) + x.k,
      z: (x) => x.z,
      c: (x) => x.cap,
      p: (x) => x.per,
      pm: (x) => 1 / x.per,
      pa: (x) => x.pans,
      t: (x) => x.min,
    }[pageState.sort] || ((x) => x.min);
  rows.sort((a, b) => {
    const u = key(a),
      v = key(b);
    return (u < v ? -1 : u > v ? 1 : 0) * pageState.dir;
  });
  const th = (k, l, c = "", sh) =>
    `<th data-s="${k}" class="${c} w-${k}">${sh ? `<span class="hl">${l}</span><span class="hs">${sh}</span>` : l}${pageState.sort === k ? (pageState.dir > 0 ? " ▲" : " ▼") : ""}</th>`;
  byId("tbl").innerHTML =
    `<thead><tr>${th("n", "Mineral")}${th("r", "Rarity", "hide-sm")}${th("b", "Build", "", "B")}${th("z", "Zone")}${th("c", "Luck cap", "r", "Cap")}${th("p", "Found per pan", "r hide-sm")}${th("pm", "Pans per mineral", "r hide-xs")}${th("pa", "Pans", "r")}${th("t", "Time", "r")}</tr></thead><tbody>` +
    rows
      .map(
        (x) =>
          `<tr><td><div class="mn">${iconHtml("Mineral", x.m.n)}<span>${escapeText(x.m.n)}<small>×${formatCount(x.m.N)}</small></span></div></td><td class="hide-sm">${x.m.r}</td><td class="bc"><span class="bk">${buildOf(x.k)}</span>${x.k === "D" ? `<small class="vn">${getData().builds.D.shEn !== "Excavating" ? (isSmallScreen() ? "2nd" : "2nd shovel") : isSmallScreen() ? "Exc." : "Excavating"}</small>` : ""}</td><td>${escapeText(x.z)}</td><td class="r">${x.cap ? compactNumber(x.cap) : "-"}</td><td class="r hide-sm">${x.per < 0.01 ? x.per.toExponential(2) : formatCount(x.per, 2)}</td><td class="r hide-xs">${formatCount(1 / x.per, 1 / x.per < 10 ? 2 : 0)}</td><td class="r">${compactNumber(x.pans)}</td><td class="r">${formatMinutes(x.min)}</td></tr>`,
      )
      .join("") +
    "</tbody>";
  const by = {},
    n = {};
  buildKeys().forEach((k) => {
    by[k] = 0;
    n[k] = 0;
  });
  getData()
    .mins.map(pick)
    .forEach((x) => {
      const k = buildOf(x.k);
      by[k] += x.min;
      n[k]++;
    });
  byId("out").innerHTML =
    `Flat luck from these: <b>${formatCount(3 * (+pageState.q || 0) + 5 * (+pageState.x || 0))}</b> · Every request once: <b>${formatMinutes(buildKeys().reduce((a, k) => a + by[k], 0))}</b> (${buildKeys()
      .filter((k) => n[k])
      .map((k) => `build ${k}: ${formatMinutes(by[k])} for ${n[k]}`)
      .join(", ")})`;
}
function drawFallbacks() {
  byId("fb").innerHTML =
    `<span class="lab">Build</span>` +
    [["", "All shown"]]
      .concat(buildKeys().map((k) => [k, k + " · " + BUILD_NAMES[k][0]]))
      .map(
        ([k, l]) =>
          `<button type="button" class="chip" data-fb="${k}" aria-pressed="${pageState.fb === k}">${l}</button>`,
      )
      .join("");
}
function drawRarities() {
  byId("rar").innerHTML = [""]
    .concat(RARITY_ORDER)
    .map(
      (r) =>
        `<button type="button" class="chip" data-r="${r}" aria-pressed="${pageState.rar === r}">${r || "All"}</button>`,
    )
    .join("");
}
function drawAll() {
  if (!pageState.show || !pageState.show.length || pageState.show.some((k) => !BUILDS[k]))
    pageState.show = buildKeys().slice();
  drawBsel();
  drawSkips();
  if (!DATA) {
    const e = `<p class="empty">No builds yet. Fill in your quests and experience, skip what you don't have, then press <b>Calculate builds</b>.</p>`;
    byId("builds").innerHTML = e;
    byId("tbl").innerHTML =
      `<tbody><tr><td class="muted">Calculate your builds to see every mineral here.</td></tr></tbody>`;
    byId("out").textContent =
      "Flat luck from these: " + formatCount(3 * (+pageState.q || 0) + 5 * (+pageState.x || 0));
    return;
  }
  drawBuilds();
  drawTable();
}
// ---- recalculating: the toolkit runs hidden in this page; nothing it does is saved ----
function shim(W, mem) {
  try {
    const P = W.Storage.prototype;
    if (P.__dm) return;
    const g = P.getItem,
      r = P.removeItem;
    P.getItem = function (k) {
      return k in mem ? mem[k] : g.call(this, k);
    };
    P.setItem = function (k, v) {
      mem[k] = String(v);
    };
    P.removeItem = function (k) {
      mem[k] = null;
    };
    P.__dm = 1;
  } catch (e) {}
}
function shimAll(W, mem) {
  shim(W, mem);
  try {
    [...W.document.querySelectorAll("iframe")].forEach((f) => {
      try {
        shimAll(f.contentWindow, mem);
      } catch (e) {}
    });
  } catch (e) {}
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function engine() {
  const mem = {};
  const ifr = document.createElement("iframe");
  ifr.style.cssText = "position:fixed;left:-20000px;top:0;width:1280px;height:900px;border:0";
  ifr.setAttribute("aria-hidden", "true");
  ifr.src = parentWin.location.href.split("#")[0] + "#dredgebuilds";
  document.body.appendChild(ifr);
  await new Promise((r) => ifr.addEventListener("load", r, { once: true }));
  const W = ifr.contentWindow;
  shimAll(W, mem);
  W.show("bestbuild");
  let bb = null;
  for (let i = 0; i < 200 && !bb; i++) {
    await wait(100);
    shimAll(W, mem);
    for (const f of W.document.querySelectorAll("iframe")) {
      try {
        const w = f.contentWindow;
        if (
          w.document.documentElement.dataset.tool === "bestbuild" &&
          w.document.readyState === "complete" &&
          w.goalFns
        ) {
          bb = w;
          break;
        }
      } catch (e) {}
    }
  }
  if (!bb) throw new Error("The toolkit didn't load");
  const keep = setInterval(() => shimAll(W, mem), 50);
  // open the hidden My setup frame now and cover it too, before anything changes in it
  try {
    await W.ptCalcWin();
  } catch (e) {}
  shimAll(W, mem);
  bb.eval(HARNESS);
  return {
    bb,
    done: () => {
      clearInterval(keep);
      ifr.remove();
    },
  };
}
// progress for a recalculation: a bar, the step it's on, time so far and an estimate of what's left
const formatDuration = (t) => {
  t = Math.max(0, Math.round(t));
  if (t < 60) return t + " s";
  const m = Math.floor(t / 60),
    r = t % 60;
  return m + " min" + (r ? " " + r + " s" : "");
};
let currentRun = null;
function progShow() {
  const R = currentRun;
  if (!R) return;
  const el = (performance.now() - R.t0) / 1000,
    f = Math.max(0, Math.min(1, R.f));
  byId("pfill").style.width = (f * 100).toFixed(1) + "%";
  byId("pbar").setAttribute("aria-valuenow", Math.round(f * 100));
  byId("ppct").textContent = Math.floor(f * 100) + "%";
  byId("plab").textContent = R.lab;
  byId("pel").textContent = formatDuration(el) + " so far";
  // until there's enough to go on, use how long the last run in this mode took (or a typical run)
  const prev = (pageState.dur || {})[R.mode] || (R.mode === "thorough" ? 110 : 32);
  let left;
  if (f > 0.08 && el > 5) {
    const est = (el * (1 - f)) / f;
    R.eta = R.eta == null ? est : R.eta * 0.5 + est * 0.5;
    left = R.eta;
  } else left = Math.max(5, prev - el);
  byId("peta").textContent =
    f >= 1
      ? "finishing"
      : left < 10
        ? "a few seconds left"
        : "about " +
          formatDuration(left < 60 ? Math.ceil(left / 5) * 5 : Math.ceil(left / 15) * 15) +
          " left";
}
function progSet(f, lab) {
  if (!currentRun) return;
  currentRun.f = Math.max(currentRun.f, f);
  if (lab) currentRun.lab = lab;
  progShow();
}
async function recalc() {
  const btn = byId("recalc");
  btn.disabled = true;
  byId("status").textContent = "";
  const mode = pageState.thorough ? "thorough" : "normal";
  currentRun = {
    t0: performance.now(),
    f: 0,
    lab: "Loading the toolkit",
    mode,
    eta: null,
    H: null,
    stop: false,
  };
  byId("prog").hidden = false;
  byId("pstop").disabled = false;
  progShow();
  const tick = setInterval(progShow, 500);
  let E = null;
  try {
    E = await engine();
    const H = E.bb.H;
    currentRun.H = H;
    if (currentRun.stop) throw new Error("stopped");
    progSet(0.03, "Setting up");
    await H.setup({ dredge: +pageState.q || 0, xp: +pageState.x || 0, fresh: true });
    progSet(0.04);
    // loading takes the first 4%, the search the rest
    const skip = pageState.skip.slice(),
      lim = !!pageState.lim,
      rings = +ptInv.prog().rings || 8;
    const r = await H.runAll2({
      skip,
      rings,
      thorough: !!pageState.thorough,
      limited: lim,
      prog: (f, lab) => progSet(0.04 + 0.96 * f, lab),
    });
    r.skip = skip;
    r.lim = lim;
    r.rings = rings;
    r.flat = 3 * (+pageState.q || 0) + 5 * (+pageState.x || 0);
    r.names = DEFAULT_DATA.names;
    pageState.dur = Object.assign({}, pageState.dur, {
      [mode]: Math.round((performance.now() - currentRun.t0) / 1000),
    });
    DATA = JSON.parse(JSON.stringify(r));
    save();
    drawAll();
    byId("status").textContent = "Done in " + formatDuration(pageState.dur[mode]) + ".";
  } catch (e) {
    byId("status").textContent =
      (currentRun && currentRun.stop) || /stopped/.test(e.message)
        ? "Stopped."
        : "Couldn't calculate: " + e.message;
  } finally {
    clearInterval(tick);
    currentRun = null;
    byId("prog").hidden = true;
    if (E) E.done();
    btn.disabled = false;
  }
}
byId("pstop").addEventListener("click", () => {
  if (!currentRun) return;
  currentRun.stop = true;
  if (currentRun.H) currentRun.H._stop = true;
  byId("pstop").disabled = true;
  currentRun.lab = "Stopping";
  progShow();
});
byId("th").value = pageState.th;
byId("th").addEventListener("input", () => {
  pageState.th = byId("th").value;
  save();
  drawTable();
});
byId("q").value = pageState.q;
byId("x").value = pageState.x;
byId("find").value = pageState.find;
byId("thorough").checked = !!pageState.thorough;
byId("lim").checked = !!pageState.lim;
byId("q").addEventListener("input", () => {
  pageState.q = byId("q").value;
  save();
  drawBuilds();
  drawTable();
});
byId("x").addEventListener("input", () => {
  pageState.x = byId("x").value;
  save();
  drawBuilds();
  drawTable();
});
byId("find").addEventListener("input", () => {
  pageState.find = byId("find").value;
  save();
  drawTable();
});
byId("thorough").addEventListener("change", () => {
  pageState.thorough = byId("thorough").checked;
  save();
});
byId("lim").addEventListener("change", () => {
  pageState.lim = byId("lim").checked;
  save();
  drawSkips();
});
const bkUI = () => {
  byId("bkOn").checked = backupsOn();
  byId("whyRow").hidden = byId("bkHint").hidden = !backupsOn();
};
bkUI();
byId("bkOn").addEventListener("change", () => {
  pageState.bk = byId("bkOn").checked;
  save();
  bkUI();
  drawBuilds();
});
byId("whyOn").checked = pageState.why !== false;
byId("whyOn").addEventListener("change", () => {
  pageState.why = byId("whyOn").checked;
  save();
  drawBuilds();
});
byId("skips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-n]");
  if (!b) return;
  const n = b.dataset.n;
  pageState.skip = pageState.skip.includes(n)
    ? pageState.skip.filter((x) => x !== n)
    : pageState.skip.concat([n]);
  save();
  drawSkips();
});
byId("addSkip").addEventListener("change", () => {
  const q = byId("addSkip").value.trim(),
    n = NAMES.find((x) => x.toLowerCase() === q.toLowerCase());
  if (q && !n) ptSay(`“${q.slice(0, 40)}” isn't something the builds could use. Pick one from the list.`);
  if (n && !pageState.skip.includes(n)) {
    pageState.skip.push(n);
    save();
    drawSkips();
  }
  byId("addSkip").value = "";
});
byId("recalc").addEventListener("click", recalc);
const drawRings = () => {
  byId("rings").innerHTML = ptInv.ringOpts();
  drawSkips();
};
drawRings();
window.ptInvChanged = drawRings;
byId("rings").addEventListener("change", () => ptInv.setProg({ rings: +byId("rings").value }));
byId("builds").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-mroute],[data-mcopy]");
  if (!b || !DATA) return;
  const bd = getData().builds[BUILDS[b.dataset.mroute || b.dataset.mcopy][0]].mus;
  if (b.dataset.mroute) {
    try {
      parentWin.ptSendMuseum("route", bd);
    } catch (err) {
      ptToast("Couldn't reach Museum farm route");
    }
    return;
  }
  ptToast(
    (await ptCopyText(parentWin.ptMuseumText(bd))) ? "Copied the museum as text" : "Couldn't copy here",
  );
});
byId("bsel").addEventListener("click", (e) => {
  const b = e.target.closest("[data-b]");
  if (!b) return;
  const k = b.dataset.b;
  let n = pageState.show.includes(k) ? pageState.show.filter((x) => x !== k) : pageState.show.concat([k]);
  if (!n.length) n = [k];
  pageState.show = buildKeys().filter((x) => n.includes(x));
  save();
  drawBsel();
  drawBuilds();
  drawTable();
});
byId("rar").addEventListener("click", (e) => {
  const b = e.target.closest("[data-r]");
  if (!b) return;
  pageState.rar = b.dataset.r;
  save();
  drawRarities();
  drawTable();
});
byId("tbl").addEventListener("click", (e) => {
  const t = e.target.closest("[data-s]");
  if (!t) return;
  if (pageState.sort === t.dataset.s) pageState.dir *= -1;
  else {
    pageState.sort = t.dataset.s;
    pageState.dir = t.dataset.s === "n" || t.dataset.s === "z" ? 1 : -1;
  }
  save();
  drawTable();
});
drawRarities();
drawFallbacks();
drawAll();
byId("fb").addEventListener("click", (e) => {
  const b = e.target.closest("[data-fb]");
  if (!b) return;
  pageState.fb = b.dataset.fb;
  save();
  drawFallbacks();
  drawTable();
});
let lastWidth = innerWidth;
addEventListener("resize", () => {
  if (lastWidth < 640 !== innerWidth < 640) {
    lastWidth = innerWidth;
    drawTable();
    drawBuilds();
  }
});
