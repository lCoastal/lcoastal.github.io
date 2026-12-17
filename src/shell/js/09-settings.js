// reset everything: click once, wait 5 seconds, then click again within 10 seconds
// compact view: tighter tables and cards in every tool, kept per browser
let COMPACT = false;
try {
  COMPACT = localStorage.getItem("pt-compact") === "1";
} catch (e) {}
window.ptCompactOn = () => COMPACT;
function syncCompact(f) {
  try {
    const r = f && f.contentDocument && f.contentDocument.documentElement;
    if (r) r.toggleAttribute("data-compact", COMPACT);
  } catch (e) {}
}
// settings, shared by every tool and changed from the Settings tool
let settings = {
  nerdy: false,
  shareStats: true,
  color_all: true,
  color_rarity: true,
  color_mutation: true,
  color_modifier: true,
  color_stat: false,
  color_event: true,
  color_comparison: true,
  color_tier: true,
  short: false,
  dec: 2,
  scroll: true,
  recent: 8,
  hk: { ctrl: true, key: "k" },
  theme: "auto",
  accent: "grey",
  img: "save",
};
try {
  Object.assign(settings, JSON.parse(localStorage.getItem("pt-settings") || "{}"));
} catch (e) {}
// stat names in plain text are no longer coloured by default (turn them back on in Settings › Stat colors)
try {
  if (!localStorage.getItem("pt-statcol-default")) {
    settings.color_stat = false;
    localStorage.setItem("pt-settings", JSON.stringify(settings));
    localStorage.setItem("pt-statcol-default", "1");
  }
  // grey became the default accent; teal was the old default, so it moves over once
  if (!localStorage.getItem("pt-grey-default")) {
    if (settings.accent === "teal") settings.accent = "grey";
    localStorage.setItem("pt-settings", JSON.stringify(settings));
    localStorage.setItem("pt-grey-default", "1");
  }
} catch (e) {}
syncResearchMenu();
window.ptSettings = () => Object.assign({ compact: COMPACT }, settings);
window.ptSetSetting = (k, v) => {
  if (k === "compact") {
    COMPACT = !!v;
    try {
      localStorage.setItem("pt-compact", COMPACT ? "1" : "0");
    } catch (e) {}
    Object.values(frames).forEach(syncCompact);
    Object.values(pops).forEach((p) => syncCompact(p));
  } else {
    settings[k] = v;
    try {
      localStorage.setItem("pt-settings", JSON.stringify(settings));
    } catch (e) {}
    if (k === "shareStats" && v) window.ptYou.set({});
    if (k === "nerdy") syncResearchMenu();
    if (k === "rtools") drawQuick();
    if (k === "recent") {
      RECENT = RECENT.slice(0, +v);
      try {
        localStorage.setItem("pt-recent", JSON.stringify(RECENT));
      } catch (e) {}
      drawRecent();
    }
    if (k === "img")
      [...Object.values(frames), ...Object.values(pops)].forEach((f) => {
        try {
          f && f.contentWindow.ptImgLabels && f.contentWindow.ptImgLabels();
        } catch (e) {}
      });
    if (k === "theme") applyTheme();
    if (k === "accent" || k.startsWith("color_")) {
      ptAccentInto(document);
      [...Object.values(frames), ...Object.values(pops)].forEach((f) => {
        try {
          f && ptAccentInto(f.contentDocument);
        } catch (e) {}
      });
    }
    if (k === "short" || k === "dec")
      [...Object.values(frames), ...Object.values(pops)].forEach((f) => {
        try {
          f && f.contentWindow.ptNumRefresh && f.contentWindow.ptNumRefresh();
        } catch (e) {}
      });
  }
};
window.ptFrameId = (w) =>
  Object.keys(frames).find((k) => {
    try {
      return frames[k].contentWindow === w;
    } catch (e) {
      return false;
    }
  }) || null;
new MutationObserver(() => {
  const cur = document.documentElement.getAttribute("data-theme");
  if (ownTheme !== undefined && cur === ownTheme) {
    Object.values(frames).forEach(syncTheme);
    try {
      Object.values(pops).forEach((p) => syncTheme(p));
    } catch (e) {}
    return;
  }
  hostTheme = cur;
  if (settings.theme === "light" || settings.theme === "dark") {
    if (hostTheme !== settings.theme) applyTheme();
  } else {
    Object.values(frames).forEach(syncTheme);
    Object.values(pops).forEach((p) => syncTheme(p));
  }
}).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
ptAccentInto(document);
applyTheme();
