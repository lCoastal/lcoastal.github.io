// theme (auto follows the device or app, or force light/dark) and accent colour, both from Settings
window.PT_ACCENTS = {
  grey: ["Grey", "#4b5563", "#b4bac3"],
  teal: ["Teal", "#0f7c6b", "#3cc2a8"],
  blue: ["Blue", "#2563eb", "#60a5fa"],
  purple: ["Purple", "#7c3aed", "#a78bfa"],
  pink: ["Pink", "#c0267a", "#f472b6"],
  red: ["Red", "#c62828", "#f87171"],
  orange: ["Orange", "#c2410c", "#fb923c"],
  gold: ["Gold", "#9a6b00", "#facc15"],
};

const PT_COLOR_GROUPS = {
  "rarity": [
    "--c-common",
    "--c-uncommon",
    "--c-rare",
    "--c-epic",
    "--c-legendary",
    "--c-mythic",
    "--c-exotic",
    "--c-ascended",
    "--pt-no-rarity",
  ],
  "mutation": ["--pt-no-mutation"],
  "modifier": [
    "--m-perfect",
    "--m-treasured",
    "--m-entombed",
    "--m-lunar",
    "--m-voidtorn",
    "--m-mutated",
    "--m-cosmic",
    "--m-electrified",
    "--m-iridescent",
    "--m-irradiated",
    "--m-crystalline",
    "--m-scorching",
    "--m-glowing",
    "--m-pure",
    "--m-shiny",
    "--m-sunforged",
    "--m-prismatic",
    "--m-overclocked",
    "--m-festive",
    "--pt-no-modifier",
  ],
  "stat": [
    "--k-luck",
    "--k-cap",
    "--k-size",
    "--k-digstr",
    "--k-digspd",
    "--k-sell",
    "--k-walk",
    "--k-mod",
    "--k-shkstr",
    "--k-shkspd",
    "--k-inv",
    "--k-jump",
    "--pt-no-stat",
  ],
  "event": ["--ev", "--pt-no-event"],
  "comparison": ["--pt-no-comparison"],
  "tier": ["--pt-tier-ink", "--pt-no-tier"],
};
// the accent colour and the colour switches are attributes on each page's <html>; the stylesheet does the rest
function ptThemeAttrs() {
  const a = PT_ACCENTS[settings.accent] ? settings.accent : "grey";
  const plain = settings.color_all === false;
  const off = Object.keys(PT_COLOR_GROUPS).filter((key) => plain || settings["color_" + key] === false);
  return {
    "data-accent": a,
    "data-coloroff": off.length ? off.join(" ") : null,
    "data-plain": plain ? "" : null,
  };
}
window.ptThemeAttrs = ptThemeAttrs;
function ptAccentInto(doc) {
  try {
    if (!doc) return;
    const r = doc.documentElement;
    Object.entries(ptThemeAttrs()).forEach(([k, v]) =>
      v === null ? r.removeAttribute(k) : r.setAttribute(k, v),
    );
  } catch (e) {}
}
window.ptAccentInto = ptAccentInto;
let hostTheme = document.documentElement.getAttribute("data-theme");
let ownTheme = undefined;
function applyTheme() {
  const r = document.documentElement;
  const want = settings.theme === "light" || settings.theme === "dark" ? settings.theme : hostTheme;
  ownTheme = want || null;
  if (want) r.setAttribute("data-theme", want);
  else r.removeAttribute("data-theme");
  Object.values(frames).forEach(syncTheme);
  try {
    Object.values(pops).forEach((p) => syncTheme(p));
  } catch (e) {}
}
