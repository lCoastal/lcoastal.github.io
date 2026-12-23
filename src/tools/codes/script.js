const codesData = gameData.codes || {};
const activeCodes = codesData["Active Codes"] || { hdr: [], rows: [] },
  expiredCodes = codesData["Expired Codes"] || { hdr: [], rows: [] };
const cleanHeader = (h) => h.replace(/^!\s*/, "").trim();
document.getElementById("upd").textContent =
  "Codes can expire without notice, so if one says it's invalid it has probably ended.";
const rewards = (hdr, r) =>
  hdr
    .slice(1)
    .map((h, i) => [cleanHeader(h), r[i + 1]])
    .filter(([, v]) => v && v !== "-" && v !== "-");
const customCodes = codesData.custom || [];
document.getElementById("act").innerHTML =
  activeCodes.rows.length || customCodes.length
    ? customCodes
        .map(
          (x) =>
            `<div class="code" data-lx="l-3f91c5"><div class="ctop"><code>${escapeHtml(x.c)}</code><button type="button" class="btn pri" data-copy="${escapeHtml(x.c)}">Copy</button></div><div class="rw"><span>Added by you</span>${x.rw ? `<span>${escapeHtml(x.rw)}</span>` : ""}</div></div>`,
        )
        .join("") +
      activeCodes.rows
        .map(
          (
            r,
          ) => `<div class="code"><div class="ctop"><code>${escapeHtml(r[0])}</code><button type="button" class="btn pri" data-copy="${escapeHtml(r[0])}">Copy</button></div>
  <div class="rw">${
    rewards(activeCodes.hdr, r)
      .map(([h, v]) => `<span>${escapeHtml(h)} <b>${escapeHtml(v)}</b></span>`)
      .join("") || "<span>Rewards not known yet</span>"
  }</div></div>`,
        )
        .join("")
    : '<div class="empty">No active codes right now.</div>';
document.getElementById("ext").innerHTML =
  `<tr>${expiredCodes.hdr.map((h) => `<th>${escapeHtml(cleanHeader(h))}</th>`).join("")}</tr>` +
  expiredCodes.rows
    .map(
      (r) =>
        `<tr>${r.map((c, i) => `<td${/^[-–—]?$/.test(String(c).trim()) ? ' class="no"' : ""} data-l="${escapeHtml(cleanHeader(expiredCodes.hdr[i]))}">${escapeHtml(c)}</td>`).join("")}</tr>`,
    )
    .join("");
document.getElementById("exp").querySelector("summary").textContent =
  `Expired codes (${expiredCodes.rows.length})`;
function toast(t) {
  const d = document.createElement("div");
  d.className = "toast";
  d.setAttribute("role", "status");
  d.textContent = t;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 1800);
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-copy]");
  if (!b) return;
  const t = b.dataset.copy;
  let ok = false;
  ok = await ptCopyText(t);
  toast(ok ? `Copied “${t}”` : `Couldn't copy, the code is “${t}”`);
});
