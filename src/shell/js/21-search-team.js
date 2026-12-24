// The Build advisor's search on several threads at once. Every thread loads My setup's and the Build advisor's own code with a stand-in
// for the page, and runs the same search from other random starts; the advisor scores every answer again itself and keeps the best.
// Where threads don't work, ptSearchTeam gives null and the advisor searches on the page like before.

// what runs in a thread (sent there as text, so it can only use what it's given)
function ptSearchThread() {
  let INIT = null,
    PAGES = null;
  // a page element nobody looks at: takes anything, gives back nothing
  const nothing = () => {
    const f = function () {},
      P = new Proxy(f, {
        get(t, k) {
          if (k === Symbol.toPrimitive || k === "toString") return () => "";
          if (k === Symbol.iterator) return function* () {};
          if (k === "then") return undefined;
          if (k === "length") return 0;
          if (["value", "innerHTML", "textContent", "id", "className"].includes(k)) return t["_" + k] ?? "";
          if (["checked", "hidden", "disabled"].includes(k)) return t["_" + k] ?? false;
          if (["forEach", "map", "filter", "querySelectorAll"].includes(k)) return () => [];
          if (k === "dataset" || k === "style") return t["_" + k] || (t["_" + k] = { setProperty() {} });
          return t["_" + String(k)] ?? P;
        },
        set(t, k, v) {
          t["_" + String(k)] = v;
          return true;
        },
        apply: () => P,
        construct: () => P,
        has: () => true,
      });
    return P;
  };
  const watcher = class {
    observe() {}
    disconnect() {}
  };
  const NATIVE = new Set(Object.getOwnPropertyNames(self));
  for (let p = Object.getPrototypeOf(self); p; p = Object.getPrototypeOf(p))
    Object.getOwnPropertyNames(p).forEach((k) => NATIVE.add(k));
  const pageWindow = (parent, ls) => {
    const none = () => {};
    const w = {
      console,
      setTimeout: self.setTimeout.bind(self),
      clearTimeout: self.clearTimeout.bind(self),
      setInterval: () => 0,
      clearInterval: none,
      queueMicrotask: self.queueMicrotask.bind(self),
      performance,
      MessageChannel,
      localStorage: ls,
      document: nothing(),
      parent,
      CSS: { escape: (x) => x },
      navigator: { userAgent: "", clipboard: {} },
      location: { hash: "", search: "", href: "" },
      matchMedia: () => ({ matches: false, addEventListener: none }),
      getComputedStyle: nothing,
      MutationObserver: watcher,
      ResizeObserver: watcher,
      IntersectionObserver: watcher,
      requestAnimationFrame: () => 0,
      addEventListener: none,
      removeEventListener: none,
      dispatchEvent: none,
      scrollTo: none,
      scrollY: 0,
      innerWidth: 1200,
      innerHeight: 900,
      Image: class {},
      HTMLElement: class {},
      Node: class {},
      history: { replaceState: none },
      alert: none,
      confirm: () => true,
      top: parent,
    };
    // what a page puts on its window is also there without "window."
    const W = new Proxy(w, {
      set(t, k, v) {
        t[k] = v;
        if (typeof k === "string" && !NATIVE.has(k)) self[k] = v;
        return true;
      },
    });
    w.window = w.self = W;
    return W;
  };
  const NAMES = Object.keys(pageWindow({}, {})).filter((k) => k !== "console");
  const compile = (src) => new Function(...NAMES, src);
  const open = (id, parent, ls) => {
    const W = pageWindow(parent, ls);
    PAGES[id](...NAMES.map((k) => W[k]));
    return W;
  };
  const run = async (m) => {
    const store = new Map(Object.entries(m.saved));
    const ls = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => void store.set(k, String(v)),
      removeItem: (k) => void store.delete(k),
    };
    const parent = {
      PTDATA: INIT.data,
      document: nothing(),
      localStorage: ls,
      ptStore: { get: (n) => m.own[n] || {}, all: () => m.own, toggle() {}, setMany() {} },
      ptYou: { get: () => m.you, set() {} },
      ptIcon: () => "",
      ptInvBroadcast() {},
      scrollY: 0,
      scrollTo() {},
    };
    parent.window = parent.parent = parent;
    new Function("window", INIT.shell)(parent);
    const calc = open("calc", parent, ls);
    parent.ptCalcWin = async () => calc;
    const adv = open("bestbuild", parent, ls);
    let last = 0;
    return adv.ptSearchJob(calc.ptAdv, m.job, (i, n) => {
      if (performance.now() - last < 60) return;
      last = performance.now();
      self.postMessage({ id: m.id, i, n });
    });
  };
  self.onmessage = async (e) => {
    const m = e.data;
    try {
      if (m.data) {
        INIT = m;
        PAGES = { calc: compile(m.calc), bestbuild: compile(m.bestbuild) };
        return;
      }
      const R = await run(m);
      self.postMessage({ id: m.id, R: JSON.parse(JSON.stringify({ st: R.st, sc: R.sc, viol: R.viol, base: R.base, fails: R.fails, museum: R.museum })) });
    } catch (err) {
      self.postMessage({ id: m.id, err: String((err && err.message) || err) });
    }
  };
}

window.ptSearchTeam = (() => {
  // threads: about half the cores; fewer on phones and with little memory. The more there are, the less each has to do
  const SIZE = Math.min(
      Math.round((navigator.hardwareConcurrency || 2) * 0.6),
      matchMedia("(pointer: coarse)").matches ? 3 : 6,
      navigator.deviceMemory && navigator.deviceMemory < 4 ? 2 : 6,
    ),
    // half of them look at crit builds, the other half try more small changes
    effort = (seed) =>
      SIZE > 4
        ? Object.assign({ priced: 3, runs: 1, again: 3 }, seed % 2 ? { tries: 80, crits: 0 } : { tries: 25, crits: 3 })
        : SIZE > 2
          ? { priced: 6, runs: 2, again: 4 }
          : {};
  let team = [],
    broken = SIZE < 2 || typeof Worker === "undefined",
    url = "",
    init = null,
    ids = 0,
    idle = 0;
  const scripts = (id) =>
    [...TOOLS[id].matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("\n;\n");
  const thread = () => {
    url = url || URL.createObjectURL(new Blob(["(" + ptSearchThread + ")()"], { type: "text/javascript" }));
    init = init || {
      data: window.PTDATA,
      calc: scripts("calc"),
      bestbuild: scripts("bestbuild"),
      shell: "(" + ptModRules + ")(window);window.ptCleanBoard=" + window.ptCleanBoard + ";",
    };
    const w = new Worker(url);
    w.postMessage(init);
    return w;
  };
  const drop = (w) => {
    w.terminate();
    team = team.filter((x) => x !== w);
  };
  const fill = () => {
    while (team.length < SIZE) team.push(thread());
  };
  // job: what to search (see ptSearchJob in the Build advisor). Gives every thread's answer, or null when there are none
  return (job, onProg) => {
    if (broken) return Promise.resolve(null);
    clearTimeout(idle);
    return new Promise((res) => {
      const saved = {},
        out = [],
        at = [];
      let left = 0,
        late = 0;
      const t0 = performance.now();
      const finish = () => {
        clearTimeout(late);
        if (!out.length) broken = true; // not here: don't try again until the page is opened again
        res(out.length ? out : null);
        // a thread's second search runs a lot slower than its first (the browser made the code fast for the first one's objects), so the
        // next search gets new ones, ready before it's asked for and gone after two minutes without a search
        team.slice().forEach(drop);
        if (!broken)
          idle = setTimeout(() => {
            fill();
            idle = setTimeout(() => team.slice().forEach(drop), 120000);
          }, 1500);
      };
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          saved[k] = localStorage.getItem(k);
        }
        fill();
        const id = ++ids,
          busy = new Set(team);
        left = team.length;
        const done = (w, r) => {
          if (!busy.delete(w)) return;
          if (r) out.push(r);
          else drop(w);
          if (!--left) return finish();
          // a thread that takes far longer than the others isn't waited for
          if (r && out.length === 1)
            late = setTimeout(
              () => {
                [...busy].forEach(drop);
                busy.clear();
                finish();
              },
              3000 + 2 * (performance.now() - t0),
            );
        };
        late = setTimeout(() => {
          if (!out.length) {
            [...busy].forEach(drop);
            busy.clear();
            finish();
          }
        }, 60000);
        team.slice().forEach((w, seed) => {
          w.onmessage = (e) => {
            const m = e.data;
            if (m.id !== id) return;
            if (m.R) done(w, Object.assign(m.R, { seed }));
            else if (m.n) {
              at[seed] = m.i / m.n;
              if (onProg) onProg(at.reduce((a, x) => a + (x || 0), 0) / SIZE);
            } else done(w, null);
          };
          w.onerror = () => done(w, null);
          w.postMessage({
            id,
            saved,
            own: window.ptStore.all(),
            you: window.ptYou.get(),
            job: Object.assign({}, job, { how: Object.assign({ seed }, effort(seed)) }),
          });
        });
      } catch (e) {
        team.slice().forEach(drop);
        out.length = 0;
        finish();
      }
    });
  };
})();
