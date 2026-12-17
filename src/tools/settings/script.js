const parentWin = window.parent;
const getSettings = () => {
  try {
    return parentWin.ptSettings();
  } catch (e) {
    return { compact: false, short: false, dec: 2, scroll: true };
  }
};
const setSetting = (k, v) => {
  try {
    parentWin.ptSetSetting(k, v);
  } catch (e) {}
  draw();
};
const colorSettings = document.getElementById("colorSettings");
colorSettings.open = getSettings().colorsOpen === true;
colorSettings.addEventListener("toggle", () => {
  if (colorSettings.open !== !!getSettings().colorsOpen) setSetting("colorsOpen", colorSettings.open);
});
const UNITS = [
  ["Qi", 1e18],
  ["Qa", 1e15],
  ["T", 1e12],
  ["B", 1e9],
  ["M", 1e6],
];
const shortNumber = (n, d) => {
  for (const [u, x] of UNITS)
    if (n >= x) {
      let v = (n / x).toFixed(d);
      if (v.includes(".")) v = v.replace(/0+$/, "").replace(/\.$/, "");
      return v + u;
    }
  return n.toLocaleString("en-US");
};
const ACCENTS = (() => {
  try {
    return parentWin.PT_ACCENTS;
  } catch (e) {
    return null;
  }
})() || { grey: ["Grey", "#4b5563", "#b4bac3"] };
document.getElementById("acc").innerHTML = Object.entries(ACCENTS)
  .map(
    ([k, [n, l, d]]) =>
      `<button type="button" class="swb" role="radio" data-a="${k}" style="--l:${l};--d:${d}" aria-label="${n}" title="${n}"></button>`,
  )
  .join("");
function draw() {
  const c = getSettings();
  document
    .querySelectorAll("#imgm [data-m]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === (c.img || "save"))));
  document
    .querySelectorAll("#thm [data-t]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.t === (c.theme || "auto"))));
  document
    .querySelectorAll("#acc [data-a]")
    .forEach((b) => b.setAttribute("aria-checked", String(b.dataset.a === (c.accent || "grey"))));
  document.getElementById("accN").textContent = (ACCENTS[c.accent || "grey"] || ACCENTS.grey)[0];
  document
    .querySelectorAll(".sw[data-k]")
    .forEach((b) =>
      b.setAttribute(
        "aria-checked",
        String(
          c[b.dataset.k] !== false &&
            !!c[b.dataset.k] &&
            !(/^color_/.test(b.dataset.k) && c.color_all === false),
        ),
      ),
    );
  document.getElementById("colAll").setAttribute("aria-checked", allColorsState(c));
  document
    .querySelectorAll("#dec [data-d]")
    .forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.d === +c.dec)));
  document.getElementById("dec").setAttribute("aria-disabled", String(!c.short));
  document.getElementById("ex1").textContent = c.short
    ? `$1,000,000,000 → $${shortNumber(1e9, c.dec)}`
    : "$1,000,000,000 stays as it is";
  document.getElementById("ex2").textContent =
    `~1 in 64,543,541,734 → ~1 in ${shortNumber(64543541734, c.dec)}`;
  const tv = c.rtools === undefined ? 5 : +c.rtools;
  document
    .querySelectorAll("#rtl [data-t]")
    .forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.t === tv)));
  const rv = c.recent === undefined ? 8 : +c.recent;
  document
    .querySelectorAll("#rec [data-r]")
    .forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.r === rv)));
  if (!recording) {
    const k = document.getElementById("hkNow");
    k.classList.remove("rec");
    k.textContent = hotkeyLabel(c.hk);
    document.getElementById("hkSet").textContent = "Change";
  }
  const h = c.hk || {};
  document.getElementById("hkReset").hidden =
    !!h.ctrl && !h.alt && !h.shift && !h.meta && String(h.key).toLowerCase() === "k";
}
// record a new shortcut: modifiers plus one key, two keys at most; Esc cancels
let recording = false;
const hotkeyLabel = (h) => {
  try {
    return parentWin.ptHkLabel(h);
  } catch (e) {
    return "Ctrl + K";
  }
};
const MODS = ["Control", "Alt", "Shift", "Meta", "AltGraph", "OS"];
function showMessage(t, bad) {
  const m = document.getElementById("hkMsg");
  m.textContent = t || "";
  m.classList.toggle("bad", !!bad);
}
function stopRecording() {
  recording = false;
  try {
    parentWin.ptHkRecording = false;
  } catch (e) {}
  draw();
}
document.getElementById("hkSet").onclick = () => {
  if (recording) {
    stopRecording();
    showMessage("");
    return;
  }
  recording = true;
  try {
    parentWin.ptHkRecording = true;
  } catch (e) {}
  const k = document.getElementById("hkNow");
  k.classList.add("rec");
  k.textContent = "Press keys…";
  document.getElementById("hkSet").textContent = "Cancel";
  showMessage("Press the key or keys you want. Esc cancels.");
};
document.getElementById("hkReset").onclick = () => {
  setSetting("hk", { ctrl: true, key: "k" });
  showMessage("Back to " + hotkeyLabel({ ctrl: true, key: "k" }) + ".");
};
document.addEventListener(
  "keydown",
  (e) => {
    if (!recording) return;
    e.preventDefault();
    e.stopPropagation();
    const k = document.getElementById("hkNow");
    if (e.key === "Escape") {
      stopRecording();
      showMessage("");
      return;
    }
    if (MODS.includes(e.key)) {
      k.textContent =
        hotkeyLabel({ ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey, meta: e.metaKey, key: "" }) + " + …";
      return;
    }
    const printable = e.key.length === 1;
    const h = {
      ctrl: e.ctrlKey,
      alt: e.altKey,
      shift: e.shiftKey && !printable ? true : false,
      meta: e.metaKey,
      key: e.key.length === 1 ? e.key.toLowerCase() : e.key,
    };
    // a capital letter or a symbol typed with Shift still counts Shift as one of the two keys
    if (e.shiftKey && printable) h.shift = true;
    const n = [h.ctrl, h.alt, h.shift, h.meta].filter(Boolean).length + 1;
    if (n > 2) {
      k.textContent = hotkeyLabel(h);
      showMessage("That's " + n + " keys. Use one key, or two pressed together.", true);
      return;
    }
    if (n === 1 && ["Tab", "Enter", "Backspace", " "].includes(e.key)) {
      showMessage("That key is needed for typing. Pick another, or add Ctrl or Alt.", true);
      return;
    }
    setSetting("hk", h);
    stopRecording();
    showMessage("Search now opens with " + hotkeyLabel(h) + ".");
  },
  true,
);
// colours: "All colors" sets every group at once; turning one group on also turns colours back on
const COLOR_GROUPS = ["rarity", "mutation", "modifier", "stat", "event", "comparison", "tier"];
function allColorsState(c) {
  const on = COLOR_GROUPS.filter((k) => c["color_" + k] !== false).length;
  return c.color_all === false || on === 0 ? "false" : on === COLOR_GROUPS.length ? "true" : "mixed";
}
document.getElementById("colAll").onclick = () => {
  const v = allColorsState(getSettings()) !== "true";
  COLOR_GROUPS.forEach((k) => {
    try {
      parentWin.ptSetSetting("color_" + k, v);
    } catch (e) {}
  });
  setSetting("color_all", v);
};
document.addEventListener("click", (e) => {
  const s = e.target.closest(".sw[data-k]");
  if (s) {
    const v = s.getAttribute("aria-checked") !== "true";
    if (v && /^color_/.test(s.dataset.k) && getSettings().color_all === false)
      try {
        parentWin.ptSetSetting("color_all", true);
      } catch (err) {}
    setSetting(s.dataset.k, v);
    return;
  }
  const d = e.target.closest("#dec [data-d]");
  if (d) {
    setSetting("dec", +d.dataset.d);
    return;
  }
  const rt = e.target.closest("#rtl [data-t]");
  if (rt) {
    setSetting("rtools", +rt.dataset.t);
    return;
  }
  const r = e.target.closest("#rec [data-r]");
  if (r) {
    setSetting("recent", +r.dataset.r);
    return;
  }
  const im = e.target.closest("#imgm [data-m]");
  if (im) {
    setSetting("img", im.dataset.m);
    return;
  }
  const t = e.target.closest("#thm [data-t]");
  if (t) {
    setSetting("theme", t.dataset.t);
    return;
  }
  const a = e.target.closest("#acc [data-a]");
  if (a) setSetting("accent", a.dataset.a);
});
draw();

// your stats, shared with every calculator
const getYourStats = () => {
  try {
    return parentWin.ptYou.get("settings");
  } catch (e) {
    return {};
  }
};
const drawYourStats = () => {
  const y = getYourStats();
  document.querySelectorAll("[data-y]").forEach((el) => {
    const k = el.dataset.y;
    if (el.type === "checkbox") el.checked = !!y[k];
    else if (document.activeElement !== el) el.value = y[k] ?? "";
  });
};
document.querySelectorAll("[data-y]").forEach((el) =>
  el.addEventListener(el.type === "checkbox" ? "change" : "input", () => {
    try {
      parentWin.ptYou.set(
        { [el.dataset.y]: el.type === "checkbox" ? el.checked : el.value },
        window,
        "settings",
      );
    } catch (e) {}
  }),
);
document.getElementById("yCalc").onclick = async () => {
  let t = null;
  try {
    t = await parentWin.ptGetTotals();
  } catch (e) {}
  if (!t) return;
  try {
    parentWin.ptYou.set(
      {
        luck: String(Math.round(t.Luck || 0) || ""),
        cap: String(Math.round(t.Capacity || 0) || ""),
        sb: String(Math.round((t["Size Boost"] || 0) * 10) / 10),
        mb: String(Math.round(t["Modifier Boost"] || 0)),
      },
      window,
      "settings",
    );
  } catch (e) {}
  drawYourStats();
};
document.getElementById("yClr").onclick = () => {
  try {
    parentWin.ptYou.set({ luck: "", cap: "", sb: "", mb: "", pph: "", mag: false }, window, "settings");
  } catch (e) {}
  drawYourStats();
};
window.ptYouChanged = drawYourStats;
window.ptRefresh = drawYourStats;
drawYourStats();
