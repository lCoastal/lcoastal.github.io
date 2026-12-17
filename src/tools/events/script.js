const byId = (id) => document.getElementById(id);
const EVENTS = (gameData.x2 && gameData.x2.events) || [];
// timed areas: open for 30 minutes starting at these minutes past the hour
const AREAS = [
  { n: "Infernal Heart", start: 15, len: 30, c: "var(--c-mythic)" },
  { n: "Timelocked Sanctuary", start: 45, len: 30, c: "var(--c-epic)" },
];
const mmss = (s) => {
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    x = s % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0");
};
const clock = (d) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
function tick() {
  const now = new Date();
  const secH = now.getUTCMinutes() * 60 + now.getUTCSeconds();
  const toRoll = 1800 - (secH % 1800);
  const nextRoll = new Date(now.getTime() + toRoll * 1000);
  let h = `<div class="tm"><span class="lab">Next event roll</span><b>Events can start at :00 and :30</b><span class="cd">${mmss(toRoll)}</span><div class="bar"><i style="width:${((1800 - toRoll) / 1800) * 100}%"></i></div><small>Next roll at ${clock(nextRoll)} your time. Every server gets the same event.</small></div>`;
  AREAS.forEach((a) => {
    const st = a.start * 60,
      en = st + a.len * 60;
    let open;
    let left;
    const s = secH;
    const inWin = (x) => (((x - st) % 3600) + 3600) % 3600 < a.len * 60;
    open = inWin(s);
    if (open) {
      left = a.len * 60 - ((((s - st) % 3600) + 3600) % 3600);
    } else {
      left = (((st - s) % 3600) + 3600) % 3600;
    }
    const at = new Date(now.getTime() + left * 1000);
    h += `<div class="tm" style="--tc:${a.c}"><span class="lab">Timed area</span><b><span data-location="${escapeHtml(a.n)}">${escapeHtml(a.n)}</span></b><span class="st ${open ? "open" : "shut"}">${open ? "Open now" : "Closed"}</span><span class="cd">${mmss(left)}</span><div class="bar"><i style="width:${open ? (1 - left / (a.len * 60)) * 100 : (1 - left / ((60 - a.len) * 60)) * 100}%"></i></div><small>${open ? "Closes" : "Opens"} at ${clock(at)} your time. Open :${String(a.start).padStart(2, "0")}–:${String((a.start + a.len) % 60).padStart(2, "0")} every hour.</small></div>`;
  });
  // Saturday update: the update goes live at 10:00 New York time and Admin Abuse starts 15 minutes before
  const U = nextUpdate(now),
    aa = U.aa,
    up = U.up,
    live = now >= aa && now < new Date(up.getTime() + 3600e3);
  const wd = (d) => d.toLocaleDateString([], { weekday: "long" });
  h += `<div class="tm" style="--tc:var(--c-exotic)"><span class="lab">Saturday update</span><b>Admin Abuse ${clock(aa)}, Update ${clock(up)}</b><span class="st ${live ? "open" : "shut"}">${live ? (now < up ? "Admin Abuse is on now" : "Update is out") : "AA " + relativeTime(aa - now)}</span><span class="cd">${live ? (now < up ? mmss((up - now) / 1000) : "Live") : mmss((aa - now) / 1000)}</span><small>${live && now < up ? "Until the update" : "Until Admin Abuse, " + wd(aa) + " your time"}. Only on weeks with an update.</small><span id="aaSlot"></span></div>`;
  byId("timers").innerHTML = h;
  byId("aaSlot").replaceWith(actionsSlot);
}
// one copy button that's moved into the card on every tick, not rebuilt, so it stays put and keeps its hover/focus
const copyButton = document.createElement("button");
copyButton.type = "button";
copyButton.className = "btn sm";
copyButton.id = "cpAA";
copyButton.textContent = "Copy for Discord"; // it sits in the site's own action group from the start, so the shared code doesn't move it around every tick
const actionsSlot = document.createElement("span");
actionsSlot.className = "pt-acts";
actionsSlot.style.marginTop = "4px";
actionsSlot.appendChild(copyButton);
// "in 5 hours", "in 45 minutes", "in 3 days", like Discord's relative timestamps
const RELATIVE_TIME = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const relativeTime = (ms) => {
  const m = ms / 60e3;
  return m < 60
    ? RELATIVE_TIME.format(Math.max(1, Math.round(m)), "minute")
    : m < 60 * 24
      ? RELATIVE_TIME.format(Math.round(m / 60), "hour")
      : RELATIVE_TIME.format(Math.round(m / 1440), "day");
};
// offset (ms) of a time zone at a moment, from Intl (handles summer time)
function zoneOffset(d, tz) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - d.getTime();
}
function timeInZone(y, m, d, h, mi, tz) {
  let t = Date.UTC(y, m, d, h, mi);
  t -= zoneOffset(new Date(t), tz);
  t = Date.UTC(y, m, d, h, mi) - zoneOffset(new Date(t), tz);
  return new Date(t);
}
const GAME_TIMEZONE = "America/New_York";
function nextUpdate(now) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: GAME_TIMEZONE,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      weekday: "short",
    })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  for (let add = (6 - dow + 7) % 7; ; add += 7) {
    const up = timeInZone(+p.year, +p.month - 1, +p.day + add, 10, 0, GAME_TIMEZONE); // keep this week's until an hour after the update
    if (now < new Date(up.getTime() + 3600e3)) return { up, aa: new Date(up.getTime() - 15 * 60e3) };
  }
}
// Discord turns <t:unix:t> into a time in each reader's own time zone
document.addEventListener("click", (e) => {
  if (!e.target.closest("#cpAA")) return;
  const { up, aa } = nextUpdate(new Date());
  const u = (x) => Math.floor(x.getTime() / 1000);
  // <t:…:R> shows as "in 5 hours" and counts down live in Discord; <t:…:t> is the time in each reader's time zone
  const txt = `**AA <t:${u(aa)}:R>** (<t:${u(aa)}:t>), update at <t:${u(up)}:t>`;
  const done = (ok) => ptToast(ok ? "Copied. Paste it in Discord" : "Couldn't copy");
  navigator.clipboard
    ? navigator.clipboard.writeText(txt).then(
        () => done(true),
        () => done(false),
      )
    : Promise.resolve(done(false));
});
byId("tz").textContent =
  `Times are shown in your local time (${Intl.DateTimeFormat().resolvedOptions().timeZone || "your time zone"}). The game counts minutes past the hour, so these line up wherever you are.`;
let onlyReg = false;
function render() {
  const q = byId("q").value.trim().toLowerCase();
  byId("onlyReg").setAttribute("aria-pressed", String(onlyReg));
  const groups = {};
  EVENTS.filter(
    (e) =>
      (!onlyReg || /Regular/.test(e.cat)) &&
      (!q ||
        (e.n + " " + e.d + " " + (e.relic || []).join(" ") + " " + e.fx.join(" ")).toLowerCase().includes(q)),
  ).forEach((e) => (groups[e.cat || "Other"] = groups[e.cat || "Other"] || []).push(e));
  const ORL = onlyReg
    ? []
    : ((gameData.x2 && gameData.x2.relics) || []).filter(
        (r) => !q || (r.n + " " + r.d).toLowerCase().includes(q),
      );
  const COL = {
    "Regular Events": "var(--pt-no-event,var(--accent))",
    "Limited-Time Events": "var(--ev)",
    "Admin-Exclusive Events": "var(--pt-no-event,var(--c-exotic))",
  };
  byId("evs").innerHTML =
    Object.entries(groups)
      .map(
        ([c, es]) =>
          `<p class="grp">${escapeHtml(c)}</p><div class="ev">${es.map((e) => `<div class="e" style="border-top:3px solid ${COL[c] || "var(--line)"}"><b>${escapeHtml(e.n)}</b>${(e.relic || []).map((r) => `<div class="rl">${window.ptIc ? ptIc(r, "Relic") : ""}<span><span class="lab">Relic</span>${escapeHtml(r)}</span></div>`).join("")}${e.d ? `<p>${escapeHtml(e.d)}</p>` : ""}${e.fx.length ? `<ul>${e.fx.map((f) => `<li${f.startsWith("  ") ? ' data-lx="l-ff3657"' : ""}>${escapeHtml(f.trim())}</li>`).join("")}</ul>` : ""}</div>`).join("")}</div>`,
      )
      .join("") +
      (ORL.length
        ? `<p class="grp">Other relics</p><div class="ev">${ORL.map((r) => `<div class="e" style="border-top:3px solid var(--line)"><div class="rl">${window.ptIc ? ptIc(r.n, "Relic") : ""}<span>${escapeHtml(r.n)}</span></div><p>${escapeHtml(r.d)}</p></div>`).join("")}</div>`
        : "") || '<div class="empty">No events match.</div>';
}
byId("q").oninput = render;
byId("onlyReg").onclick = () => {
  onlyReg = !onlyReg;
  render();
};
render();
tick();
setInterval(tick, 1000);
