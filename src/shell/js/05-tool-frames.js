// Boxes that keep their height (runs in every tool's page): when the text or tiles inside change, the box stays as tall as it
// has been at this width, so nothing under it jumps. A big drop (more than 140px) is a real change of content: the box follows it.
// The 20px slack is for a scrollbar that comes and goes.
function ptSteadyInit() {
  const HOLD = {
    calc: "#toolsCard,#out,#musTxt,#upHint",
    odds: "#sum",
    boosts: ".modsec",
    buildcmp: "#sum,#tbl,#blds",
    craftquality: "#verdict",
    reforge: "#res",
    museumfind: "#tot,#board",
    museumguess: "#res",
    museumopt: "#curSum",
    sizefinder: "#uout,#out",
    museumsize: "#out",
    pansize: "#out,#distCard,#need",
    mododds: "#oneOut,#tbl",
    minmuts: "#pinfo",
    mechanics: "section:has(#night)",
    tierlist: "#pool",
    dredge: "#dqOut,#plan",
    checklist: "#pNote",
    moneymaker: "#bsum",
    farmroute: "#cInfo,#cGrid",
    bestcap: "#count",
    sluiceplan: "#stats,#costs",
    rpm: "#out",
    runes: "#slots",
  };
  const LIM = 140;
  const watch = (el, fn) =>
    new MutationObserver(fn).observe(el, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["hidden"],
    });
  const hold = (el) => {
    let top = 0,
      w = 0;
    const fit = () => {
      el.style.minHeight = "";
      const r = el.getBoundingClientRect();
      if (!r.width) {
        top = 0;
        return;
      }
      if (Math.abs(r.width - w) > 20) {
        w = r.width;
        top = r.height;
        return;
      }
      if (r.height >= top - 0.5 || top - r.height > LIM) {
        top = r.height;
        return;
      }
      const c = getComputedStyle(el),
        n = (k) => parseFloat(c[k]) || 0;
      el.style.minHeight =
        (c.boxSizing === "border-box"
          ? top
          : top - n("paddingTop") - n("paddingBottom") - n("borderTopWidth") - n("borderBottomWidth")) + "px";
    };
    watch(el, fit);
    new ResizeObserver(() => {
      const n = el.getBoundingClientRect().width;
      if (Math.abs(n - w) > 20) fit();
    }).observe(el);
  };
  // a "12 of 89" counter keeps its width, so the filter row doesn't re-wrap
  const wide = (el) => {
    let top = 0;
    const see = () => {
      const n = el.getBoundingClientRect().width;
      if (n > top) top = n;
      return n;
    };
    watch(el, () => {
      el.style.minWidth = "";
      if (see() < top) el.style.minWidth = Math.ceil(top) + "px";
    });
    new ResizeObserver(see).observe(el);
  };
  document.addEventListener("DOMContentLoaded", () => {
    const q = HOLD[document.documentElement.dataset.tool];
    if (q) document.querySelectorAll(q).forEach(hold);
    document.querySelectorAll(".filters .count:not(label *)").forEach(wide);
  });
}
// ---- picture helpers shared by every tool (runs at the top of each tool's page) ----
function ptFrameInit() {
  var P = window.parent;
  try {
    P.ptInstallMeta && P.ptInstallMeta(window);
  } catch (e) {}
  try {
    if (P.ptAccentInto) P.ptAccentInto(document);
  } catch (e) {}
  try {
    var th = P.document.documentElement.getAttribute("data-theme");
    if (th) document.documentElement.setAttribute("data-theme", th);
  } catch (e) {}
  document.addEventListener(
    "keydown",
    function (e) {
      try {
        P.ptHotkey && P.ptHotkey(e, document);
      } catch (x) {}
    },
    true,
  );
  var PTID = null;
  try {
    PTID = P.ptFrameId && P.ptFrameId(window);
  } catch (e) {}
  function ptCfg() {
    try {
      return P.ptSettings ? P.ptSettings() : {};
    } catch (e) {
      return {};
    }
  }
  // remember where you were in each tool
  if (PTID) {
    var sT = 0;
    window.addEventListener(
      "scroll",
      function () {
        clearTimeout(sT);
        sT = setTimeout(function () {
          if (ptCfg().scroll === false) return;
          try {
            var m = JSON.parse(localStorage.getItem("pt-scroll") || "{}");
            m[PTID] = Math.round(scrollY);
            localStorage.setItem("pt-scroll", JSON.stringify(m));
          } catch (e) {}
        }, 200);
      },
      { passive: true },
    );
    window.addEventListener("load", function () {
      if (ptCfg().scroll === false) return;
      var y = 0;
      try {
        y = JSON.parse(localStorage.getItem("pt-scroll") || "{}")[PTID] || 0;
      } catch (e) {}
      if (!y) return;
      var n = 0;
      (function go() {
        scrollTo(0, y);
        if (Math.abs(scrollY - y) > 2 && n++ < 12) setTimeout(go, 120);
      })();
    });
  }
  // short numbers: $1,000,000,000 becomes $1B, the full number shows on hover
  var NUMRE = /(\d{1,3}(?:,\d{3}){2,})(\.\d+)?/g,
    UN = [
      ["Qi", 1e18],
      ["Qa", 1e15],
      ["T", 1e12],
      ["B", 1e9],
      ["M", 1e6],
    ];
  function ptShortN(n, dec) {
    for (var i = 0; i < UN.length; i++)
      if (n >= UN[i][1]) {
        var v = (n / UN[i][1]).toFixed(dec);
        if (v.indexOf(".") >= 0) v = v.replace(/0+$/, "").replace(/\.$/, "");
        return v + UN[i][0];
      }
    return null;
  }
  var SKIP = "SCRIPT,STYLE,TEXTAREA,INPUT,SELECT,OPTION,CODE,PRE,SVG,TITLE";
  function ptNumApply() {
    var c = ptCfg();
    if (!c.short || !document.body) return;
    var dec = +c.dec;
    if (!(dec >= 0)) dec = 2;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (t) {
        if (!t.data || t.data.length < 9 || !/\d,\d{3},\d{3}/.test(t.data)) return 2;
        for (var e = t.parentElement; e; e = e.parentElement) {
          if (
            SKIP.indexOf(e.tagName) >= 0 ||
            e.isContentEditable ||
            e.classList.contains("pt-num") ||
            e.classList.contains("pt-noshort")
          )
            return 2;
        }
        return 1;
      },
    });
    var list = [],
      t;
    while ((t = w.nextNode())) list.push(t);
    list.forEach(function (t) {
      var s = t.data,
        f = document.createDocumentFragment(),
        last = 0,
        m;
      NUMRE.lastIndex = 0;
      while ((m = NUMRE.exec(s))) {
        var n = parseFloat(m[0].replace(/,/g, ""));
        var sh = ptShortN(n, dec);
        if (!sh) continue;
        f.appendChild(document.createTextNode(s.slice(last, m.index)));
        var sp = document.createElement("span");
        sp.className = "pt-num";
        sp.dataset.full = m[0];
        sp.title = (s.charAt(m.index - 1) === "$" ? "$" : "") + m[0];
        sp.textContent = sh;
        f.appendChild(sp);
        last = m.index + m[0].length;
      }
      if (last) {
        f.appendChild(document.createTextNode(s.slice(last)));
        t.parentNode.replaceChild(f, t);
      }
    });
  }
  function ptNumClear() {
    document.querySelectorAll(".pt-num").forEach(function (sp) {
      var p = sp.parentNode;
      p.replaceChild(document.createTextNode(sp.dataset.full), sp);
      p.normalize();
    });
  }
  window.ptNumRefresh = function () {
    ptNumClear();
    ptNumApply();
  };
  window.ptK = function (n) {
    var m = {
      Luck: "luck",
      Capacity: "cap",
      "Size Boost": "size",
      "Dig Strength": "digstr",
      "Dig Speed": "digspd",
      "Sell Boost": "sell",
      "Walk Speed": "walk",
      "Modifier Boost": "mod",
      "Shake Strength": "shkstr",
      "Shake Speed": "shkspd",
      "Inventory Size": "inv",
      "Jump Power": "jump",
    }[n];
    return m ? "var(--k-" + m + ")" : "";
  };
  try {
    if (P.ptCompactOn && P.ptCompactOn()) document.documentElement.setAttribute("data-compact", "");
  } catch (e) {}
  window.ptBig = function (u) {
    try {
      return P.ptBig(u);
    } catch (e) {
      return u;
    }
  };
  window.ptIc = function (n, k) {
    var u = "";
    try {
      u = P.ptIcon(k || "Mineral", n);
    } catch (e) {}
    return u ? '<img class="pti" src="' + u + '" alt="">' : "";
  };
  window.ptRecent = function (k, n) {
    try {
      P.ptRecent(k, n);
    } catch (e) {}
  };

  var ACT = [
    ["tg", /^(hide|show|only show)\b(?!.*(more|limited))/i],
    ["clr", /^clear( board)?$/i],
    ["open", /^(open|use) in\b/i],
    ["save", /^(save to my|add to build)/i],
    ["copy", /^copy\b/i],
    ["imp", /^import\b/i],
    ["dl", /^download\b/i],
    ["img", /^(save as image|copy image|copy & save image)$/i],
  ];
  function ptKind(e) {
    var t = (e.textContent || "").trim();
    if (e.tagName === "LABEL" && !e.classList.contains("btn")) return null;
    for (var i = 0; i < ACT.length; i++) if (ACT[i][1].test(t)) return ACT[i][0];
    return null;
  }
  function ptShine() {
    var ic = document.querySelectorAll(".ph .icon");
    for (var i = 0; i < ic.length; i++) {
      var ph = ic[i].closest(".ph"),
        r = ph && ph.querySelector(".rr");
      ic[i].classList.toggle("pt-shine", !!r && /\b(exotic|mythic)\b/i.test(r.textContent));
    }
  }
  function ptImgLabels() {
    var m = ptCfg().img || "save",
      t = m === "copy" ? "Copy image" : m === "both" ? "Copy & save image" : "Save as image";
    var b = document.querySelectorAll("[data-pta=img]");
    for (var i = 0; i < b.length; i++) {
      var e = b[i];
      if (
        /^(save as image|copy image|copy & save image)$/i.test(e.textContent.trim()) &&
        e.textContent.trim() !== t
      )
        e.textContent = t;
    }
  }
  window.ptImgLabels = ptImgLabels;
  function ptActs() {
    ptShine();
    try {
      ptNumApply();
    } catch (e) {}
    var els = document.querySelectorAll("button,label");
    var groups = new Map();
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e.closest(".sheet,.pt-noacts") || e.classList.contains("pt-more")) continue;
      var k = e.dataset.pta || ptKind(e);
      if (!k) continue;
      e.dataset.pta = k;
      var par = e.parentElement;
      if (par && par.classList.contains("pt-acts")) continue;
      if (!groups.has(par)) groups.set(par, []);
      groups.get(par).push(e);
    }
    groups.forEach(function (list, par) {
      var w = document.createElement("span");
      w.className = "pt-acts";
      par.insertBefore(w, list[0]);
      var ord = ACT.map(function (a) {
        return a[0];
      });
      list.sort(function (a, b) {
        return ord.indexOf(a.dataset.pta) - ord.indexOf(b.dataset.pta);
      });
      list.forEach(function (e) {
        w.appendChild(e);
      });
    });
    try {
      ptImgLabels();
    } catch (e) {}
    document.querySelectorAll("[data-ptopt]").forEach(function (o) {
      var w = o.parentElement && o.parentElement.querySelector(":scope>.pt-acts");
      if (!w) return;
      var im = w.querySelector("[data-pta=img]");
      w.insertBefore(o, im || null);
    });
  }
  var ptT = 0;
  function ptSoon() {
    clearTimeout(ptT);
    ptT = setTimeout(ptActs, 60);
  }
  document.addEventListener("DOMContentLoaded", function () {
    ptActs();
    new MutationObserver(ptSoon).observe(document.body, { childList: true, subtree: true });
  });
  var skip = "button,a,label,select,input,[role=option],[role=button],[data-i],[data-pick],[data-open]";
  document.addEventListener(
    "mouseover",
    function (e) {
      var im = e.target;
      if (!im || im.tagName !== "IMG" || im.dataset.ptc) return;
      var w = null;
      try {
        w = P.ptImgWho(im.src);
      } catch (_) {}
      if (!w || im.closest(skip) || getComputedStyle(im).cursor === "pointer") {
        im.dataset.ptc = "0";
        return;
      }
      im.dataset.ptc = "1";
      im.style.cursor = "zoom-in";
      if (!im.title) im.title = "Open " + w.name;
    },
    true,
  );
  document.addEventListener(
    "click",
    function (e) {
      var im = e.target;
      if (!im || im.tagName !== "IMG" || im.dataset.ptc !== "1") return;
      e.preventDefault();
      e.stopPropagation();
      try {
        P.ptOpenWho(P.ptImgWho(im.src));
      } catch (_) {}
    },
    true,
  );
  // every dropdown (<select>) on desktop: the toolkit's own list instead of the browser's, in the tool's theme.
  // Mutation pickers (<select data-ptmut>) also show what each mutation does when you hover it.
  // Phones keep the normal picker; <select data-native> opts out.
  (function () {
    var MU = {};
    try {
      (P.PTDATA.ench.muts || []).forEach(function (m) {
        MU[m.n] = m;
      });
    } catch (e) {}
    var COL = {
      Silver: "#a9b4be",
      Gold: "#d9a520",
      Diamond: "#5fc8e8",
      Granite: "#b08d64",
      Overclocked: "#6b8cff",
      Festive: "#e05555",
      Prismatic: "#c05bd8",
    };
    var PCT = { "Shake Speed": 1, "Dig Speed": 1, "Size Boost": 1, "Modifier Boost": 1, "Sell Boost": 1 };
    var esc = function (t) {
      return String(t).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    };
    var nf = function (v) {
      return (+v).toLocaleString("en-US", { maximumFractionDigits: 2 });
    };
    var box = null,
      sel = null,
      act = -1,
      mut = false,
      typed = "",
      typedT = 0;
    function info(v) {
      var m = MU[v];
      if (!m) return "<b>No mutation</b><span class='h'>The item's normal stats</span>";
      var h = "<b style='color:" + (COL[v] || "inherit") + "'>" + esc(v) + "</b>";
      h +=
        "<span class='l'><span>Item's stats</span><span>×" +
        nf(m.x) +
        " (+" +
        Math.round((m.x - 1) * 100) +
        "%)</span></span>";
      Object.keys(m.a || {}).forEach(function (n) {
        h +=
          "<span class='l'><span>" +
          esc(n) +
          "</span><span>+" +
          nf(m.a[n]) +
          (PCT[n] ? "%" : "") +
          " flat</span></span>";
      });
      if (m.ev) h += "<span class='h'>" + esc(m.ev) + "</span>";
      return h;
    }
    function items() {
      return box ? [].slice.call(box.querySelectorAll("li[data-i]")) : [];
    }
    function close() {
      if (box) box.remove();
      box = null;
      sel = null;
      act = -1;
    }
    function focusItem(i) {
      var li = items();
      if (!li.length) return;
      act = (i + li.length) % li.length;
      li.forEach(function (x, j) {
        x.classList.toggle("on", j === act);
      });
      li[act].scrollIntoView({ block: "nearest" });
      if (mut) box.querySelector(".det").innerHTML = info(li[act].getAttribute("data-v"));
    }
    function pick(li) {
      if (!li || li.classList.contains("off")) return;
      var s = sel;
      close();
      if (!s) return;
      s.selectedIndex = +li.getAttribute("data-o");
      s.dispatchEvent(new Event("input", { bubbles: true }));
      s.dispatchEvent(new Event("change", { bubbles: true }));
      s.focus();
    }
    function open(s) {
      close();
      sel = s;
      mut = s.hasAttribute("data-ptmut");
      typed = "";
      var h = "",
        n = 0,
        cur = 0,
        lastGrp = null;
      [].forEach.call(s.options, function (o, oi) {
        if (mut && o.value === "") return; // "Set all mutations…" is a prompt, not a choice
        if (o.hidden) return;
        var g = o.parentNode && o.parentNode.tagName === "OPTGROUP" ? o.parentNode : null;
        if (g && g !== lastGrp) h += "<li class='g' role='presentation'>" + esc(g.label) + "</li>";
        lastGrp = g;
        var isCur = oi === s.selectedIndex;
        if (isCur) cur = n;
        var cls =
          (isCur ? " cur" : "") + (o.disabled || (g && g.disabled) ? " off" : "") + (mut ? " mu" : "");
        var m = mut && MU[o.value],
          col = mut && COL[o.value] ? "var(--pt-no-mutation," + COL[o.value] + ")" : o.style.color;
        h +=
          "<li role='option' data-i='" +
          n++ +
          "' data-o='" +
          oi +
          "' data-v='" +
          esc(o.value) +
          "'" +
          (cls ? " class='" + cls.trim() + "'" : "") +
          "><span" +
          (col ? " style='color:" + esc(col) + "'" : "") +
          ">" +
          esc(mut ? (m ? o.value : "No mutation") : o.text) +
          "</span>" +
          (m ? "<small>×" + nf(m.x) + "</small>" : "") +
          "</li>";
      });
      if (!n) return (sel = null);
      box = document.createElement("div");
      box.className = "ptmx";
      box.setAttribute("role", "listbox");
      box.innerHTML = "<ul>" + h + "</ul>" + (mut ? "<div class='det'></div>" : "");
      document.body.appendChild(box);
      var r = s.getBoundingClientRect();
      box.style.minWidth = Math.max(r.width, mut ? 230 : 160) + "px";
      var w = box.offsetWidth,
        bh = box.offsetHeight;
      box.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + "px";
      box.style.top =
        (r.bottom + 4 + bh > innerHeight && r.top - 4 - bh > 0 ? r.top - 4 - bh : r.bottom + 4) + "px";
      focusItem(cur);
    }
    var isSel = function (t) {
      return t && t.tagName === "SELECT" && !t.multiple && !(t.size > 1) && !t.hasAttribute("data-native");
    };
    var lastTouch = 0;
    document.addEventListener(
      "touchstart",
      function () {
        lastTouch = Date.now();
      },
      { capture: true, passive: true },
    );
    document.addEventListener(
      "mousedown",
      function (e) {
        var t = e.target;
        if (box && box.contains(t)) {
          e.preventDefault();
          pick(t.closest("li[data-i]"));
          return;
        }
        if (isSel(t) && e.button === 0 && Date.now() - lastTouch > 800 && !t.disabled) {
          e.preventDefault();
          if (sel === t) close();
          else {
            t.focus();
            open(t);
          }
          return;
        }
        if (box) close();
      },
      true,
    );
    document.addEventListener("mouseover", function (e) {
      var li = box && e.target.closest && e.target.closest(".ptmx li[data-i]");
      if (li) focusItem(+li.getAttribute("data-i"));
    });
    document.addEventListener(
      "keydown",
      function (e) {
        if (box) {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            focusItem(act + (e.key === "ArrowDown" ? 1 : -1));
          } else if (e.key === "Home" || e.key === "End") {
            e.preventDefault();
            focusItem(e.key === "Home" ? 0 : items().length - 1);
          } else if (e.key === "Enter" || (e.key === " " && !typed)) {
            e.preventDefault();
            pick(items()[act]);
          } else if (e.key === "Escape" || e.key === "Tab") {
            if (e.key === "Escape") e.preventDefault();
            close();
          } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            // type to jump, like the browser's own dropdown
            e.preventDefault();
            if (Date.now() - typedT > 700) typed = "";
            typedT = Date.now();
            typed += e.key.toLowerCase();
            var li = items(),
              k = li.findIndex(function (x) {
                return x.textContent.trim().toLowerCase().indexOf(typed) === 0;
              });
            if (k >= 0) focusItem(k);
          }
          return;
        }
        if (
          isSel(e.target) &&
          !e.altKey &&
          (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ")
        ) {
          e.preventDefault();
          open(e.target);
        }
      },
      true,
    );
    window.addEventListener(
      "scroll",
      function (e) {
        if (box && !box.contains(e.target)) close();
      },
      true,
    );
    window.addEventListener("resize", close);
    window.addEventListener("blur", close);
  })();
}
const FRAME_HEAD =
  '<base target="_blank"><script>try{if(!window.hostBridge&&window.parent&&window.parent.hostBridge)window.hostBridge=window.parent.hostBridge}catch(e){}document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("[data-mineral],[data-location],[data-equip]");if(!t)return;if(!(e.ctrlKey||e.metaKey)&&!(t.classList.contains("mlink")&&!e.target.closest("button,a,input,select,label")))return;e.preventDefault();e.stopPropagation();try{window.parent.ptOpen(t.hasAttribute("data-mineral")?"mineral":t.hasAttribute("data-equip")?"equip":"location",t.getAttribute("data-mineral")||t.getAttribute("data-equip")||t.getAttribute("data-location"))}catch(err){}},true);document.addEventListener("DOMContentLoaded",function(){document.querySelectorAll("p").forEach(function(p){if(!/Made by @__coastal\\s*$/.test(p.innerHTML)||p.classList.contains("pt-ft"))return;var m=p.textContent.match(/Last\\s+edited\\s*([0-9\\/]+)/);p.classList.add("pt-ft");p.innerHTML="<span class=\\"p1\\"><a href=\\"https://www.youtube.com/watch?v=dQw4w9WgXcQ\\" target=\\"_blank\\" rel=\\"noopener\\"><i class=\\"lg\\">Made by <\/i>@__coastal<\/a><\/span><span class=\\"p3\\"><i class=\\"lg\\">Last edited <\/i>"+(m?m[1]:"")+"<\/span><span class=\\"p4\\"><a class=\\"pt-dc\\" href=\\"https://discord.gg/TuXc7dguFG\\" target=\\"_blank\\" rel=\\"noopener\\"><i class=\\"lg\\">Join the official <\/i>Discord<\/a><\/span>";if(!p.querySelector(\".pt-ver\"))p.insertAdjacentHTML(\"beforeend\",\"<div class=\\\"pt-fix\\\">Spotted something wrong or out of date? Message <b>@__coastal<\/b> on Discord.<\/div><div class=\\\"pt-ver\\\">Version %%PTVER%%<\/div>\");var p3=p.querySelector(".p3");if(p3&&m){var q=m[1].split("/");var d=new Date(2000+(+q[2]),(+q[1])-1,+q[0]);var n=Math.round((new Date().setHours(0,0,0,0)-d.getTime())/864e5);p3.title=n<=0?"That was today":n===1?"That was 1 day ago":"That was "+n+" days ago";p3.style.cursor="help"}var a1=p.querySelector(".p1 a"),a2=p.querySelector(".p2 a"),a4=p.querySelector(".p4 a");if(a4)a4.title="Click to get invited";if(a1){var MS=["Psst... click me","Click for a secret","Don\\u2019t click this","Bet you won\\u2019t click","Hidden developer tips inside","You\\u2019ve been chosen. Click.","Click to claim your reward","Secret pan strategy, one click away","Only 1 in 26,764 players find this","Meet the mind behind the toolkit","Click for the ultimate luck boost","Exclusive behind-the-scenes content","The best-kept secret in Prospecting","Something rare is waiting for you","Click to unlock developer mode"],li=-1;var pick=function(){var i;do{i=Math.floor(Math.random()*MS.length)}while(i===li);li=i;a1.title=MS[i]};pick();a1.addEventListener("mouseenter",pick);a1.addEventListener("focus",pick)}})});<\/script>';
// less clutter in every tool: long notes and intros fold to two lines, "How it works" cards start closed,
// and the luck-formula warning is one line you can open
// colours mutation names (Perfect, Irradiated, Sunforged...) and stat names (Luck, Dig Strength...) in their own colour wherever they're written
function ptColorize() {
  var MUT = [
    "Perfect",
    "Treasured",
    "Entombed",
    "Lunar",
    "Voidtorn",
    "Mutated",
    "Cosmic",
    "Electrified",
    "Iridescent",
    "Irradiated",
    "Crystalline",
    "Scorching",
    "Glowing",
    "Pure",
    "Shiny",
    "Sunforged",
    "Prismatic",
    "Overclocked",
    "Festive",
  ];
  var ST = {
    "Luck": "luck",
    "Capacity": "cap",
    "Size Boost": "size",
    "Modifier Boost": "mod",
    "Sell Boost": "sell",
    "Dig Strength": "digstr",
    "Dig Speed": "digspd",
    "Shake Strength": "shkstr",
    "Shake Speed": "shkspd",
    "Walk Speed": "walk",
    "Walkspeed": "walk",
    "Inventory Size": "inv",
    "Jump Power": "jump",
  };
  var names = MUT.concat(Object.keys(ST)).sort(function (a, b) {
    return b.length - a.length;
  });
  // "Dig and Shake Strength": the first word belongs to the stat too
  var PAIR = /^(?:Dig (?:and|&) Shake|Shake (?:and|&) Dig) (Strength|Speed)(?![A-Za-z])/;
  var re = new RegExp(
    "(^|[^A-Za-z'])(" +
      names.join("|") +
      "|Dig(?= (?:and|&) Shake (?:Strength|Speed))|Shake(?= (?:and|&) Dig (?:Strength|Speed)))(?![A-Za-z])",
    "g",
  );
  var SKIP =
    "script,style,textarea,input,select,option,button,code,pre,svg,canvas,title,a,[contenteditable],.chip,.pt-noc,.ptc,.pt-mmod,.mu,[style*='color']";
  var cap = /^[A-Z][a-z]/;
  function colorOf(n) {
    return ST[n] ? "var(--k-" + ST[n] + ")" : "var(--m-" + n.toLowerCase() + ")";
  }
  function doText(t) {
    var v = t.nodeValue;
    if (!v || v.length < 3 || !/[A-Z]/.test(v)) return;
    var p = t.parentElement;
    if (!p || p.closest(SKIP)) return;
    var inTitle = !!p.closest("h1,h2,h3");
    re.lastIndex = 0;
    var m,
      last = 0,
      frag = null;
    while ((m = re.exec(v))) {
      var name = m[2],
        start = m.index + m[1].length,
        end = start + name.length;
      // part of a longer name ("Lunar Mask", "Basic Luck Potion"): leave it
      var after = v.slice(end).match(/^ ([A-Za-z][a-z]+)/),
        before = v.slice(0, start).match(/([A-Za-z][a-z']+) $/);
      if (after && cap.test(after[1])) continue;
      if (
        before &&
        cap.test(before[1]) &&
        !/^(Max|Your|Total|Base|Extra|Best|More|Less|No|And|Or|With|Without|Each|Every|All|For|Of|Most|Higher|Lower)$/.test(
          before[1],
        )
      )
        continue;
      // a title stays one colour
      if (inTitle && ST[name]) continue;
      frag = frag || document.createDocumentFragment();
      frag.appendChild(document.createTextNode(v.slice(last, start)));
      var sp = document.createElement("span");
      sp.className = "ptc";
      sp.style.color = colorOf(
        name === "Dig" || name === "Shake" ? name + " " + PAIR.exec(v.slice(start))[1] : name,
      );
      sp.textContent = name;
      frag.appendChild(sp);
      last = end;
    }
    if (!frag) return;
    frag.appendChild(document.createTextNode(v.slice(last)));
    // one inline wrapper, so a flex or grid parent still sees a single piece of text
    var wrap = document.createElement("span");
    wrap.className = "ptc ptw";
    wrap.style.color = "inherit";
    wrap.appendChild(frag);
    t.parentNode.replaceChild(wrap, t);
  }
  function walk(root) {
    if (!root || root.nodeType === 3) {
      if (root) doText(root);
      return;
    }
    if (root.nodeType !== 1 || root.closest(SKIP)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT),
      list = [],
      n;
    while ((n = w.nextNode())) list.push(n);
    list.forEach(doText);
  }
  var pend = new Set(),
    sched = false;
  function flush() {
    sched = false;
    var a = Array.from(pend);
    pend.clear();
    a.forEach(function (x) {
      if (x.isConnected) walk(x);
    });
  }
  function go() {
    walk(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (mu) {
        if (mu.type === "characterData") pend.add(mu.target);
        else
          mu.addedNodes.forEach(function (x) {
            if (!(x.nodeType === 1 && x.classList.contains("ptc"))) pend.add(x);
          });
      });
      if (!sched && pend.size) {
        sched = true;
        requestAnimationFrame(flush);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.body) go();
  else document.addEventListener("DOMContentLoaded", go);
}

// "Some numbers are estimates": one small fold under the tool's title with where the numbers come from
// (src/data/sources.js) and the tool's own warnings, so they don't fill the top of the page
function ptEvidence() {
  function go() {
    try {
      var S = (parent.PTDATA || {}).sources,
        id = document.documentElement.getAttribute("data-tool");
      var L = (S && S.tools[id]) || [],
        h = document.querySelector("header");
      if (!h || h.querySelector(".pt-sure")) return;
      // warnings that sit between the title and the first card
      var warns = [];
      for (
        var n = h.nextElementSibling;
        n && n.matches("details.pt-warn:not([data-keep])");
        n = n.nextElementSibling
      )
        warns.push(n);
      // only where something is really an estimate or a guess (measured and community numbers alone don't need it)
      if (
        !L.some(function (x) {
          return x[0] === "fitted" || x[0] === "unverified";
        })
      )
        L = [];
      if (!L.length && !warns.length) return;
      var d = document.createElement("details");
      d.className = "pt-sure";
      d.setAttribute("data-noexport", "");
      var sm = document.createElement("summary");
      sm.textContent = "Some numbers are estimates";
      d.appendChild(sm);
      var box = document.createElement("div");
      box.className = "pt-surebox";
      d.appendChild(box);
      if (L.length) {
        var p = document.createElement("ul");
        p.className = "pt-ev";
        L.forEach(function (x) {
          var k = S.kinds[x[0]] || ["", ""],
            c = document.createElement("li");
          c.className = "pt-evc";
          c.setAttribute("data-ev", x[0]);
          c.title = k[1];
          var b = document.createElement("b");
          b.textContent = k[0] + ": ";
          c.appendChild(b);
          c.appendChild(document.createTextNode(x[1]));
          p.appendChild(c);
        });
        box.appendChild(p);
      }
      warns.forEach(function (w) {
        var t = w.querySelector("summary"),
          div = document.createElement("div");
        div.className = "pt-sw";
        var hh = document.createElement("b");
        hh.textContent = t ? t.textContent : "";
        div.appendChild(hh);
        if (t) t.remove();
        while (w.firstChild) div.appendChild(w.firstChild);
        box.appendChild(div);
        w.remove();
      });
      h.appendChild(d);
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go);
  else go();
}
function ptDeclutter() {
  function go() {
    try {
      // long notes and intros: two lines, then "Read more"
      document.querySelectorAll("p.disc, header .lede").forEach(function (p) {
        if (p.textContent.length < 230) return;
        // clamp an inner wrapper, so the note's own padding and border stay intact
        var inner = document.createElement("span");
        inner.className = "pt-clamp";
        while (p.firstChild) inner.appendChild(p.firstChild);
        p.appendChild(inner);
        var b = document.createElement("button");
        b.type = "button";
        b.className = "pt-more";
        b.textContent = "Read more";
        b.onclick = function () {
          var o = inner.classList.toggle("pt-open");
          b.textContent = o ? "Show less" : "Read more";
        };
        p.appendChild(b);
      });
      // "How it works" cards start closed
      document.querySelectorAll("section.card").forEach(function (sec) {
        var h = sec.querySelector(":scope > h2");
        if (!h || !/^how (it|this) works$/i.test(h.textContent.trim())) return;
        var d = document.createElement("details");
        d.className = "pt-how";
        var sm = document.createElement("summary");
        sec.insertBefore(d, h);
        sm.appendChild(h);
        d.appendChild(sm);
        while (d.nextSibling) d.appendChild(d.nextSibling);
      });
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go);
  else go();
}
// share links, available in every tool
function ptShareKit() {
  // spreadsheets: any table as a .csv file that Excel and Google Sheets open
  window.ptDownloadCSV = async function (name, rows) {
    const q = (v) => {
      v = v == null ? "" : String(v);
      return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    };
    const csv = "\ufeff" + rows.map((r) => (r || []).map(q).join(",")).join("\r\n");
    const fn =
      (String(name || "Export")
        .replace(/[\\/:*?"<>|]+/g, " ")
        .trim() || "Export") + ".csv";
    try {
      if (window.parent !== window && typeof window.parent.ptSave === "function") {
        await window.parent.ptSave(fn, csv);
        return true;
      }
    } catch (e) {
      if (e && e.code === "declined") return false;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = fn;
    a.target = "_self";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
    return true;
  };
  // share links: a build's text squeezed into the address (?b=…#builds), so a whole build fits in one link
  window.ptB64u = {
    enc: (u) => {
      let s = "";
      for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
      return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    },
    dec: (t) => {
      const s = atob(t.replace(/-/g, "+").replace(/_/g, "/"));
      const u = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
      return u;
    },
  };
  window.ptPackText = async function (t) {
    const by = new TextEncoder().encode(t);
    try {
      const st = new Blob([by]).stream().pipeThrough(new CompressionStream("deflate-raw"));
      return "z" + window.ptB64u.enc(new Uint8Array(await new Response(st).arrayBuffer()));
    } catch (e) {
      return "t" + window.ptB64u.enc(by);
    }
  };
  window.ptUnpackText = async function (p) {
    p = String(p || "");
    const k = p[0],
      body = window.ptB64u.dec(p.slice(1));
    if (k === "z") {
      const st = new Blob([body]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return new TextDecoder().decode(await new Response(st).arrayBuffer());
    }
    return new TextDecoder().decode(body);
  };
  window.ptShareURL = function (p) {
    let L;
    try {
      L = window.parent.location;
    } catch (e) {
      L = location;
    }
    return L.origin + L.pathname + "?b=" + p + "#builds";
  };
  // the link is made after the click, so it's handed to the clipboard as a promise (keeps the click's copy permission)
  window.ptCopyShare = function (text) {
    const pr = window.ptPackText(text).then(window.ptShareURL);
    const plain = () =>
      pr.then((u) =>
        navigator.clipboard.writeText(u).then(
          () => u,
          () => null,
        ),
      );
    try {
      if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write)
        return navigator.clipboard
          .write([new ClipboardItem({ "text/plain": pr.then((u) => new Blob([u], { type: "text/plain" })) })])
          .then(() => pr, plain);
    } catch (e) {}
    return plain().catch(() => null);
  };
}
// every tool page gets the site stylesheet (the same text as the <style id="site-css"> in this page),
// minus the rules written only for other tools, so each frame parses a fraction of it
const SITE_CSS = (document.getElementById("site-css") || {}).textContent || "";
// the stylesheet's top-level pieces (rules, @media blocks, comments), each with the tools it is for (null: any page)
let CSS_UNITS = null;
function cssUnits() {
  if (CSS_UNITS) return CSS_UNITS;
  const s = SITE_CSS,
    units = [];
  // tools a selector is limited to: the list right after :root (":root[data-tool=x]", ":root:is(...)", ":root:where(:is(...))")
  const forSel = (sel) => {
    const m = sel.match(/:root(?::where\()?(?::is\()?((?:\[data-tool="[a-z]+"\],?)+)/);
    return m ? [...m[1].matchAll(/"([a-z]+)"/g)].map((x) => x[1]) : null;
  };
  const forText = (prelude, body, at) => {
    if (at) {
      // an @media block is for the tools its rules are for
      const inner = [];
      body.replace(/([^{}]+)\{[^{}]*\}/g, (_, p) => inner.push(p));
      const sets = inner.map((p) => forText(p, "", false));
      return sets.length && sets.every(Boolean) ? [].concat(...sets) : null;
    }
    const sels = prelude.split(/,(?![^()]*\))/);
    const sets = sels.map(forSel);
    return sets.every(Boolean) ? [].concat(...sets) : null;
  };
  let i = 0;
  while (i < s.length) {
    if (/\s/.test(s[i])) {
      i++;
      continue;
    }
    if (s.startsWith("/*", i)) {
      const e = s.indexOf("*/", i + 2) + 2;
      units.push([s.slice(i, e), null]);
      i = e;
      continue;
    }
    let j = i,
      q = null;
    while (j < s.length) {
      const c = s[j];
      if (q) {
        if (c === "\\") j++;
        else if (c === q) q = null;
      } else if (c === '"' || c === "'") q = c;
      else if (c === "{" || c === ";") break;
      j++;
    }
    if (s[j] === ";") {
      units.push([s.slice(i, j + 1), null]);
      i = j + 1;
      continue;
    }
    let k = j + 1,
      depth = 1;
    q = null;
    while (k < s.length && depth) {
      const c = s[k];
      if (q) {
        if (c === "\\") k++;
        else if (c === q) q = null;
      } else if (c === '"' || c === "'") q = c;
      else if (s.startsWith("/*", k)) k = s.indexOf("*/", k + 2) + 1;
      else if (c === "{") depth++;
      else if (c === "}") depth--;
      k++;
    }
    const prelude = s.slice(i, j);
    const at = /^@/.test(prelude);
    const tools = /^@(media|supports|container)\b/.test(prelude)
      ? forText(prelude, s.slice(j + 1, k - 1), true)
      : at
        ? null
        : forText(prelude, "", false);
    units.push([s.slice(i, k), tools]);
    i = k;
  }
  return (CSS_UNITS = units);
}
const cssCache = {};
const cssFor = (id) =>
  cssCache[id] ||
  (cssCache[id] = cssUnits()
    .filter(([, t]) => !t || t.includes(id))
    .map(([x]) => x)
    .join("\n"));
const PRE_JS =
  "<script>(" +
  ptInputGuard.toString() +
  ")()<\/script><script>(" +
  ptFrameInit.toString() +
  ")()<\/script><script>(" +
  ptSteadyInit.toString() +
  ")()<\/script><script>(" +
  ptShareKit.toString() +
  ")()<\/script><script>(" +
  ptExportKit.toString() +
  ")()<\/script><script>(" +
  ptEvidence.toString() +
  ")()<\/script><script>(" +
  ptDeclutter.toString() +
  ")()<\/script><script>(" +
  ptColorize.toString() +
  ")()<\/script>";
const preFor = (id) => FRAME_HEAD + "<style data-site>" + cssFor(id) + "</style>" + PRE_JS;

function syncTheme(f) {
  try {
    const t = document.documentElement.getAttribute("data-theme");
    const r = f.contentDocument && f.contentDocument.documentElement;
    if (!r) return;
    if (t) r.setAttribute("data-theme", t);
    else r.removeAttribute("data-theme");
  } catch (e) {}
}
function frameFor(id) {
  if (frames[id]) return frames[id];
  const f = document.createElement("iframe");
  f.title = LIST.find((x) => x.id === id).name;
  f.srcdoc = TOOLS[id].replace(/<head>/i, () => "<head>" + preFor(id));
  f.addEventListener("load", () => {
    syncTheme(f);
    f.dataset.ok = "1";
    ptAddReset(f, id);
    if (!f.hidden) document.getElementById("skel").hidden = true;
  });
  main.appendChild(f);
  frames[id] = f;
  return f;
}
