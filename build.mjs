#!/usr/bin/env node
// Builds index.html (the whole site in one file) from the pieces in src/.
//
//   node build.mjs           write index.html
//   node build.mjs --check   fail if index.html is not what src/ builds (used by GitHub Actions)
//
// No dependencies: plain Node 18+.
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { execFileSync } from "child_process";
import crypto from "crypto";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, "src");
const OUT = path.join(ROOT, "index.html");
const read = (rel) => fs.readFileSync(path.join(SRC, rel), "utf8");
const readJson = (rel) => JSON.parse(read(rel));
const indent = (text, n) =>
  text
    .replace(/\n$/, "")
    .split("\n")
    .map((l) => (l === "" ? l : " ".repeat(n) + l))
    .join("\n");

const VERSION = read("version.txt").trim();

// ---- checks: stop the build when the pieces don't line up ----
// (every tool is listed, named and in the menu; every picture and %%PART%% a tool mentions exists)
function checks() {
  const problems = [];
  const toolIds = readJson("tools/tools.json");
  const listSrc = read("shell/js/04-tool-list.js");
  const hubSrc = read("shell/js/07-hubs.js");
  const listIds = [...listSrc.matchAll(/\{\s*id:\s*"([a-z0-9]+)"/g)].map((m) => m[1]);
  const names = [...listSrc.matchAll(/\{\s*id:\s*"[a-z0-9]+",\s*name:\s*"([^"]+)"/g)].map((m) => m[1]);
  const menuIds = new Set([...hubSrc.matchAll(/\[\s*"([a-z0-9]+)",\s*"/g)].map((m) => m[1]));
  const dupes = (a) => [...new Set(a.filter((x, i) => a.indexOf(x) !== i))];
  dupes(toolIds).forEach((id) => problems.push(`tools.json lists "${id}" twice`));
  dupes(names).forEach((n) => problems.push(`two tools are called "${n}" in 04-tool-list.js`));
  for (const id of toolIds) {
    if (!fs.existsSync(path.join(SRC, "tools", id, "index.html")))
      problems.push(`tool "${id}" has no src/tools/${id}/index.html`);
    if (!listIds.includes(id)) problems.push(`tool "${id}" has no name in 04-tool-list.js`);
    if (!menuIds.has(id)) problems.push(`tool "${id}" isn't in a menu group in 07-hubs.js`);
  }
  for (const id of listIds)
    if (!toolIds.includes(id)) problems.push(`04-tool-list.js names "${id}", which isn't in tools.json`);
  for (const id of menuIds)
    if (!toolIds.includes(id)) problems.push(`07-hubs.js has "${id}" in the menu, which isn't in tools.json`);
  // pictures
  const imgs = readJson("images/images.json");
  const labels = new Set(imgs.map(([l]) => l));
  dupes(imgs.map(([l]) => l)).forEach((l) => problems.push(`images.json has "${l}" twice`));
  for (const [l, f] of imgs)
    if (!fs.existsSync(path.join(SRC, "images", f)))
      problems.push(`images.json: "${l}" points to missing file ${f}`);
  // every %%IMG:...%% and %%PART%% in the tools, shared pieces and data
  const PARTS = new Set(["COMMON", "EQUIPMENT_ENTRY", "ROUTE", "MONEYMODEL", "MINS", "PTVER", "EDITED"]);
  const walk = (dir) =>
    fs
      .readdirSync(dir, { withFileTypes: true })
      .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  for (const f of ["tools", "shared", "data"]
    .flatMap((d) => walk(path.join(SRC, d)))
    .filter((f) => /\.(js|html|json)$/.test(f))) {
    const t = fs.readFileSync(f, "utf8"),
      rel = path.relative(ROOT, f).replace(/\\/g, "/");
    for (const m of t.matchAll(/%%IMG:([^%]+)%%/g))
      if (!labels.has(m[1])) problems.push(`${rel}: no picture called "${m[1]}" in images.json`);
    for (const m of t.matchAll(/%%([A-Z_]+)%%/g))
      if (!PARTS.has(m[1])) problems.push(`${rel}: unknown piece %%${m[1]}%%`);
  }
  if (problems.length) {
    console.error("The build found problems:\n  - " + [...new Set(problems)].join("\n  - "));
    process.exit(1);
  }
}
checks();

// A JS string literal for a whole file (a tool's page, a shared piece), written as a
// template literal so the file keeps its own lines and stays readable in index.html.
// Escapes: \ ` and ${ so the text comes out exactly as written, "</" as "<\/" so it
// can't end the <script>, and "<!--" as "<\!--".
function jsString(s) {
  const body = s
    .replace(/\\/g, "\\\\")
    .replace(/`/g, "\\`")
    .replace(/\$\{/g, "\\${")
    .replace(/\r/g, "\\r")
    .replace(/<\//g, "<\\/")
    .replace(/<!--/g, "<\\!--");
  return "`" + body + "`";
}

// "key: value," on one line when the key is short, otherwise the value goes on the next line
const entry = (key, value) => (key.length <= 4 ? `    ${key}: ${value},` : `    ${key}:\n      ${value},`);

// every picture, as "Kind: Name": "src/images/kind/name.webp?v=<hash>". The pictures stay separate files
// (the page loads them as needed and sw.js keeps them for offline); ?v= changes when a picture does,
// so browsers never show an old copy.
function images() {
  return readJson("images/images.json")
    .map(([label, file]) => {
      const hash = crypto
        .createHash("sha1")
        .update(fs.readFileSync(path.join(SRC, "images", file)))
        .digest("hex")
        .slice(0, 8);
      return `    ${JSON.stringify(label)}: "src/images/${file}?v=${hash}",`;
    })
    .join("\n");
}

// the minerals, read from src/data/mins.js (the one copy: PTDATA.mins and %%MINS%% both come from it)
const MINERALS = (await import(pathToFileURL(path.join(SRC, "data/mins.js")).href)).default;

// pieces that many tools share; tools mention them as %%COMMON%%, %%ROUTE%%, %%MINS%%
function parts() {
  // one mineral per line
  const mins = "[\n" + MINERALS.map((m) => JSON.stringify(m)).join(",\n") + "\n]";
  return [
    entry("COMMON", jsString(read("shared/common.html"))),
    entry("EQUIPMENT_ENTRY", jsString(read("shared/equipment-entry.html"))),
    entry("ROUTE", jsString(read("shared/route.html"))),
    entry("MONEYMODEL", jsString(read("shared/money-model.js"))),
    entry("MINS", jsString(mins)),
  ].join("\n");
}

// a tool's "Last edited" date, as DD/MM/YY: the last commit that changed src/tools/<id>/,
// or today while that folder has changes not yet committed. Without git, today.
const ddmmyy = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(2, 4)}`;
const today = () => {
  const d = new Date();
  return ddmmyy(
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
  );
};
function edited(id) {
  // the Codes page is all data, so its date follows the codes themselves
  const dir = [`src/tools/${id}`, ...(id === "codes" ? ["src/data/codes.js"] : [])];
  try {
    const git = (args) =>
      execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    if (git(["status", "--porcelain", "--", ...dir])) return today();
    const iso = git(["log", "-1", "--format=%cs", "--", ...dir]);
    return iso ? ddmmyy(iso) : today();
  } catch (e) {
    return today();
  }
}

// each tool's page, with its <style data-file="..."> / <script data-file="..."> filled in
function tools() {
  return readJson("tools/tools.json")
    .map((id) => {
      const dir = `tools/${id}/`;
      let html = read(dir + "index.html").replace(
        /<(style|script) data-file="([^"]+)"><\/\1>/g,
        (_, tag, file) => `<${tag}>${read(dir + file)}</${tag}>`,
      );
      // the page's <html> says which tool it is; the stylesheet's rules for this tool hang off it
      html = html.replace(/<html([^>]*)>/i, `<html$1 data-tool="${id}">`);
      // "Last edited %%EDITED%%": when the tool's folder last changed
      html = html.replace(/%%EDITED%%/g, edited(id));
      return entry(id, jsString(html));
    })
    .join("\n");
}

// the shared game data (window.PTDATA), one file per part
function data() {
  return readJson("data/data.json")
    .map((key) => {
      const src = read(`data/${key}.js`);
      const m = src.match(/^export default ([\s\S]*);\n$/);
      if (!m) throw new Error(`src/data/${key}.js must be "export default ...;"`);
      const [first, ...rest] = m[1].split("\n");
      return [`    ${key}: ${first}`, ...rest.map((l) => (l === "" ? l : "    " + l))].join("\n") + ",";
    })
    .join("\n");
}

// the shell's script, in file-name order
function shellScript() {
  const dir = path.join(SRC, "shell/js");
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".js"))
    .sort()
    .map((f) => indent(fs.readFileSync(path.join(dir, f), "utf8"), 2))
    .join("\n");
}

const fill = {
  "@@images@@": images,
  "@@parts@@": parts,
  "@@tools@@": tools,
  "@@data@@": data,
  "@@js@@": shellScript,
};
const page = read("page.html")
  .split("\n")
  .map((l) => {
    const css = l.match(/^@@css (.+)@@$/);
    if (css) return indent(read(css[1]), 2);
    return fill[l] ? fill[l]() : l;
  })
  .join("\n")
  .replace("%%PTVER%%", VERSION);

if (process.argv.includes("--check")) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
  if (cur !== page) {
    console.error("index.html is out of date: run  node build.mjs  and commit the result.");
    process.exit(1);
  }
  console.log("index.html is up to date (version " + VERSION + ").");
} else {
  fs.writeFileSync(OUT, page);
  console.log(`Built index.html: ${(page.length / 1024 / 1024).toFixed(2)} MB, version ${VERSION}.`);
}
