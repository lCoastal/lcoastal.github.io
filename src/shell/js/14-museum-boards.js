// One check for every museum board, wherever it comes from (typed, pasted, imported, sent by another tool or saved earlier):
// only real museum minerals, in their own rarity, and each mineral once. "Any" can be used in as many displays as you like.
// Returns {b: the clean board, n: minerals on it, out: what was left out and why}. strict also drops modifiers a mineral can't have.
window.ptCleanBoard = (src, strict) => {
  const SLOTS = { Exotic: 1, Mythic: 2, Legendary: 3, Epic: 3, Rare: 3, Uncommon: 3, Common: 3 };
  const D = window.PTDATA || {};
  const MIN = new Map((D.mins || []).filter((m) => m.mu).map((m) => [m.n.toLowerCase(), m]));
  const MODS = new Set((D.mods || []).map((m) => m[0]));
  const out = [],
    used = new Set(),
    b = {};
  let n = 0;
  const modOf = (u) => {
    if (typeof u !== "string") return "None";
    if (MODS.has(u) || u === "Any") return u;
    if (!u.startsWith("Any of: ")) return "None";
    const l = [
      ...new Set(
        u
          .slice(8)
          .split("/")
          .map((x) => x.trim()),
      ),
    ].filter((x) => MODS.has(x));
    return l.length > 1 ? "Any of: " + l.join("/") : l[0] || "None";
  };
  Object.keys(SLOTS).forEach((r) => {
    const row = src && Array.isArray(src[r]) ? src[r] : [];
    row
      .slice(SLOTS[r])
      .forEach((s) => s && typeof s.m === "string" && s.m && out.push(`${s.m} (no free ${r} display)`));
    b[r] = Array.from({ length: SLOTS[r] }, (_, i) => {
      const s = row[i] && typeof row[i] === "object" ? row[i] : {};
      let u = modOf(s.u);
      if (s.m == null || s.m === "") return { m: null, u };
      if (s.m === "Any") {
        n++;
        return { m: "Any", u };
      }
      const m = typeof s.m === "string" && MIN.get(s.m.trim().toLowerCase());
      const why = !m
        ? "not a museum mineral"
        : m.r !== r
          ? `${m.r}, not ${r}`
          : used.has(m.n)
            ? "already on the board"
            : "";
      if (why) {
        out.push(`${String(s.m).slice(0, 40)} (${why})`);
        return { m: null, u: "None" };
      }
      used.add(m.n);
      n++;
      if (strict && !u.startsWith("Any") && !window.ptModAllowed(m.n, u)) u = window.ptModOnly(m.n) || "None";
      return { m: m.n, u };
    });
  });
  return { b, n, out };
};
// boards saved before this check existed: cleaned once when the site opens, and only written back if something was wrong
window.ptCleanSaved = () => {
  const edit = (key, fn) => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      let v = null;
      try {
        v = JSON.parse(raw);
      } catch (e) {}
      const now = JSON.stringify(fn(v));
      if (now !== raw) localStorage.setItem(key, now);
    } catch (e) {}
  };
  const clean = (b) => {
    const c = window.ptCleanBoard(b);
    return c.out.length ||
      !b ||
      typeof b !== "object" ||
      Object.keys(c.b).some(
        (r) =>
          !Array.isArray(b[r]) ||
          b[r].length !== c.b[r].length ||
          b[r].some((s) => !s || typeof s !== "object"),
      )
      ? c.b
      : b;
  };
  edit("mp-board", clean);
  edit("mp-board-b", clean);
  edit("mp-loadouts", (l) =>
    (Array.isArray(l) ? l : [])
      .filter((o) => o && typeof o.name === "string" && o.name && o.board && typeof o.board === "object")
      .map((o) => Object.assign(o, { board: clean(o.board) })),
  );
  edit("pcalc", (s) =>
    s && typeof s === "object"
      ? s.museumBoard
        ? Object.assign(s, { museumBoard: clean(s.museumBoard) })
        : s
      : {},
  );
};
window.ptCleanSaved();
