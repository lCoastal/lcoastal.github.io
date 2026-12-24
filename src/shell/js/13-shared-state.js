// your luck, capacity, Size Boost, magnifier, modifier boost and pans per hour, shared by every tool that asks for them
window.ptYou = {
  get: (scope) => {
    if (settings.shareStats === false && !scope) return {};
    try {
      return (
        JSON.parse(
          localStorage.getItem(
            settings.shareStats === false && scope === "minerals" ? "pt-you-minerals" : "pt-you",
          ) || "{}",
        ) || {}
      );
    } catch (e) {
      return {};
    }
  },
  set: (p, from, scope) => {
    if (settings.shareStats === false && !scope) return;
    const o = Object.assign(window.ptYou.get(scope), p);
    try {
      localStorage.setItem(
        settings.shareStats === false && scope === "minerals" ? "pt-you-minerals" : "pt-you",
        JSON.stringify(o),
      );
    } catch (e) {}
    clearTimeout(window.ptYou._t);
    window.ptYou._t = setTimeout(() => {
      [...Object.values(frames), ...Object.values(pops)].forEach((f) => {
        try {
          if (f && f.contentWindow !== from && f.contentWindow.ptYouChanged) f.contentWindow.ptYouChanged();
        } catch (e) {}
      });
    }, 150);
  },
};
// the toolkit's formulas (shared/common.html) loaded once in a hidden frame, for pages that don't load them themselves
let MODEL = null;
const modelFrame = () =>
  MODEL ||
  (MODEL = new Promise((res) => {
    const f = document.createElement("iframe");
    f.hidden = true;
    f.title = "Formulas";
    f.srcdoc = "<!doctype html><html><head>" + ptImg(PT_PARTS.COMMON) + "</head><body></body></html>";
    f.addEventListener("load", () => res(f.contentWindow), { once: true });
    document.body.appendChild(f);
  }));
window.ptMineralStats = async (name) => {
  try {
    const w = await modelFrame();
    return w.ptMineralStats(name, window.ptYou.get());
  } catch (e) {
    return null;
  }
};
// call a function inside a tool once it has loaded
function callTool(id, fn, ...args) {
  show(id);
  const f = frames[id];
  const go = () => {
    try {
      f.contentWindow[fn](...args);
    } catch (e) {}
  };
  try {
    if (f.contentWindow && typeof f.contentWindow[fn] === "function") {
      go();
      return;
    }
  } catch (e) {}
  f.addEventListener("load", () => setTimeout(go, 0), { once: true });
}
// favourites + owned, shared by every tool
let owned = {};
try {
  owned = JSON.parse(localStorage.getItem("pt-own") || "{}") || {};
} catch (e) {}
window.ptStore = {
  get: (n) => owned[n] || {},
  all: () => owned,
  toggle: (n, k) => {
    const o = Object.assign({}, owned[n]);
    o[k] = !o[k];
    if (!o.fav && !o.own) delete owned[n];
    else owned[n] = o;
    try {
      localStorage.setItem("pt-own", JSON.stringify(owned));
    } catch (e) {}
    [...Object.values(frames), ...Object.values(pops)].forEach((f) => {
      try {
        f && f.contentWindow && f.contentWindow.ptStoreChanged && f.contentWindow.ptStoreChanged();
      } catch (e) {}
    });
  },
};
// set one mark on many items at once (one save, one refresh)
window.ptStore.setMany = (names, k, v) => {
  names.forEach((n) => {
    const o = Object.assign({}, owned[n]);
    if (v) o[k] = true;
    else delete o[k];
    if (!o.fav && !o.own) delete owned[n];
    else owned[n] = o;
  });
  try {
    localStorage.setItem("pt-own", JSON.stringify(owned));
  } catch (e) {}
  ptInvBroadcast();
};
// the progress and inventory profile changed (src/shared/common.html, ptInv): every open tool re-reads it
window.ptInvBroadcast = () => {
  [...Object.values(frames), ...Object.values(pops)].forEach((f) => {
    try {
      const w = f && f.contentWindow;
      if (w && w.ptStoreChanged) w.ptStoreChanged();
      if (w && w.ptInvChanged) w.ptInvChanged();
    } catch (e) {}
  });
};
// a museum as plain text, one line per rarity: what the Museum planner copies and the farm route reads
window.ptMuseumText = (bd) =>
  ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"]
    .map(
      (r) =>
        r +
        ": " +
        (((bd || {})[r] || [])
          .map((x) =>
            x && x.m && !(x.m === "Any" && (!x.u || x.u === "None"))
              ? x.m + (x.u && x.u !== "None" ? " (" + x.u + ")" : "")
              : "empty",
          )
          .join(", ") || "empty"),
    )
    .join("\n");
window.ptSendMuseum = (target, bd, name) =>
  target === "route"
    ? callTool("farmroute", "ptLoadRoute", window.ptMuseumText(bd))
    : target === "planner"
      ? callTool("planner", "ptLoadBoard", bd, name)
      : target === "compare"
        ? callTool("planner", "ptLoadCompare", bd, name)
        : callTool("calc", "ptLoadMuseum", bd);
// save a named board into the Museum planner's saved loadouts without leaving the current page
window.ptSaveLoadout = (name, board) => {
  let L = [];
  try {
    L = JSON.parse(localStorage.getItem("mp-loadouts") || "[]");
    if (!Array.isArray(L)) L = [];
  } catch (e) {}
  const i = L.findIndex((o) => o && o.name && o.name.toLowerCase() === name.toLowerCase());
  const entry = { name, board, saved: new Date().toISOString() };
  if (i >= 0) L[i] = entry;
  else L.push(entry);
  try {
    localStorage.setItem("mp-loadouts", JSON.stringify(L));
  } catch (e) {
    return false;
  }
  try {
    frames.planner &&
      frames.planner.contentWindow.ptReloadLoadouts &&
      frames.planner.contentWindow.ptReloadLoadouts();
  } catch (e) {}
  return i >= 0 ? "updated" : "saved";
};
// read My setup's totals, loading it in the background if needed
window.ptGetTotals = () =>
  new Promise((res) => {
    const had = !!frames.calc;
    const f = frameFor("calc");
    if (!had) f.hidden = true;
    const go = () => {
      try {
        res(f.contentWindow.ptTotals());
      } catch (e) {
        res(null);
      }
    };
    try {
      if (f.contentWindow && f.contentWindow.ptTotals) {
        go();
        return;
      }
    } catch (e) {}
    f.addEventListener("load", () => setTimeout(go, 0), { once: true });
  });
window.ptCallTool = (id, fn, ...a) => callTool(id, fn, ...a);
// My setup's window, loaded in the background if needed (the Best Build tool runs its search there)
window.ptCalcWin = () =>
  new Promise((res) => {
    const had = !!frames.calc;
    const f = frameFor("calc");
    if (!had) f.hidden = true;
    const go = () => {
      try {
        res(f.contentWindow);
      } catch (e) {
        res(null);
      }
    };
    try {
      if (f.contentWindow && f.contentWindow.ptAdv) {
        go();
        return;
      }
    } catch (e) {}
    f.addEventListener("load", () => setTimeout(go, 0), { once: true });
  });
window.ptOpenTool = (id) => show(id);
// Build sheets' window, loaded in the background if needed
window.ptBuildsWin = () =>
  new Promise((res) => {
    const had = !!frames.builds;
    const f = frameFor("builds");
    if (!had) f.hidden = true;
    const go = () => {
      try {
        res(f.contentWindow);
      } catch (e) {
        res(null);
      }
    };
    try {
      if (f.contentWindow && f.contentWindow.ptBuildsList) {
        go();
        return;
      }
    } catch (e) {}
    f.addEventListener("load", () => setTimeout(go, 0), { once: true });
  });
// Load the tools that own the comparison formulas without changing the visible tool.
window.ptComparisonTools = () =>
  Promise.all([
    window.ptBuildsWin(),
    ...[
      ["planner", "ptMuseumComparison"],
      ["eqload", "ptEquipmentComparison"],
    ].map(([id, method]) => {
      const had = !!frames[id];
      const f = frameFor(id);
      if (!had) f.hidden = true;
      return new Promise((resolve) => {
        if (typeof f.contentWindow?.[method] === "function") resolve(f.contentWindow);
        else f.addEventListener("load", () => resolve(f.contentWindow), { once: true });
      });
    }),
  ]);
// stats breakdown for a Build sheets build, worked out by My setup (loaded in the background if needed)
window.ptBuildStats = (st) =>
  new Promise((res) => {
    const had = !!frames.calc;
    const f = frameFor("calc");
    if (!had) f.hidden = true;
    const go = () => {
      try {
        res(f.contentWindow.ptBreakdown(st));
      } catch (e) {
        res(null);
      }
    };
    try {
      if (f.contentWindow && f.contentWindow.ptBreakdown) {
        go();
        return;
      }
    } catch (e) {}
    f.addEventListener("load", () => setTimeout(go, 0), { once: true });
  });

// Which special modifiers a mineral can have (used by the museum tools):
// Treasured: non-Exotic minerals from the treasure-chest zones, anything from the Pharaoh's Tomb deposits, and Feather of Ma'at.
// Entombed: only minerals from the tomb deposits. Feather of Ma'at only ever comes Treasured.
function ptModRules(w) {
  const CHEST = new Set([
    "Sunset Beach",
    "Volcanic Sands",
    "Windswept Beach",
    "Frostbite River",
    "Rotwood Swamp",
    "Starfall River",
  ]);
  const ONLY = { "Feather of Ma'at": "Treasured" };
  let T = null,
    E = null;
  const build = () => {
    T = new Set();
    E = new Set();
    ((w.PTDATA || {}).mins || []).forEach((m) => {
      const zs = (m.ch || []).map((c) => String(c[0]).replace(/\s*\(.*\)$/, ""));
      const tomb = zs.some((z) => /^Tomb Vein/.test(z));
      if (tomb) {
        E.add(m.n);
        T.add(m.n);
      }
      if (m.r !== "Exotic" && zs.some((z) => CHEST.has(z))) T.add(m.n);
    });
    Object.keys(ONLY).forEach((n) => T.add(n));
  };
  w.ptModAllowed = (name, mod) => {
    if (!T) build();
    if (ONLY[name]) return mod === ONLY[name] || mod === "Any";
    if (mod === "Treasured") return T.has(name);
    if (mod === "Entombed") return E.has(name);
    return true;
  };
  w.ptModOnly = (name) => ONLY[name] || null;
  w.ptModWhy = (name, mod) =>
    ONLY[name]
      ? `${name} only comes ${ONLY[name]}`
      : mod === "Treasured"
        ? `${name} isn't in treasure chests or the tomb`
        : mod === "Entombed"
          ? `${name} isn't found in the tomb deposits`
          : "";
}
ptModRules(window);
