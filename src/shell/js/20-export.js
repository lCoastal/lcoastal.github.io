// ---- one image exporter for every tool (runs at the top of each tool's page) ----
// A tool marks what it wants in the picture and calls ptExportImage(element, {title, notes}). The result is copied
// into a hidden page at a fixed width (so a phone and a computer give the same picture), using the site stylesheet,
// the current light or dark theme and the default accent (so the accent colour you picked doesn't change exports).
// Then it's painted onto a canvas box by box and line by line: backgrounds, borders, text, pictures, charts.
// Charts drawn on a <canvas> are copied as pictures; inline SVG charts are drawn as SVG pictures.
function ptExportKit() {
  var EXPORT_W = 980; // the page width every export is laid out at
  var SCALE = 2;
  function cssColor(c) {
    return c && c !== "transparent" && !/rgba?\([^)]*,\s*0\)$/.test(c) ? c : null;
  }
  function loadImg(src) {
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () {
        res(im);
      };
      im.onerror = function () {
        res(null);
      };
      im.src = src;
    });
  }
  // the copy: canvases become pictures, form fields keep what's typed, nothing interactive is left
  function prepClone(el) {
    var cl = el.cloneNode(true);
    cl.classList.remove("pt-offscreen");
    var src = el.querySelectorAll("canvas,input,select,textarea"),
      dst = cl.querySelectorAll("canvas,input,select,textarea");
    for (var i = 0; i < src.length; i++) {
      var a = src[i],
        b = dst[i];
      if (a.tagName === "CANVAS") {
        var im = document.createElement("img");
        try {
          im.src = a.toDataURL("image/png");
        } catch (e) {}
        var r = a.getBoundingClientRect();
        im.className = a.className;
        im.setAttribute("style", (a.getAttribute("style") || "") + ";width:" + r.width + "px;height:" + r.height + "px");
        b.replaceWith(im);
      } else if (a.tagName === "SELECT") {
        Array.from(b.options).forEach(function (o, k) {
          if (k === a.selectedIndex) o.setAttribute("selected", "");
          else o.removeAttribute("selected");
        });
      } else if (a.type === "checkbox" || a.type === "radio") {
        if (a.checked) b.setAttribute("checked", "");
        else b.removeAttribute("checked");
      } else if (a.tagName === "TEXTAREA") b.textContent = a.value;
      else b.setAttribute("value", a.value);
    }
    cl.querySelectorAll("[data-noexport],.pt-acts,.acts,script,[data-bskip],[data-skip],.rst").forEach(function (x) {
      x.remove();
    });
    // icon-only toggles (pin stars and the like) aren't part of the result
    cl.querySelectorAll("button").forEach(function (b) {
      if (/^[☆★✕×⋮⠿]$/.test((b.textContent || "").trim())) b.remove();
    });
    // open menus and popups aren't part of the result
    cl.querySelectorAll("[role=menu],[role=listbox],[role=dialog],.ptmx").forEach(function (x) {
      x.remove();
    });
    // a fold marked data-export-open is shown opened in the picture
    [cl].concat(Array.from(cl.querySelectorAll("details[data-export-open]"))).forEach(function (d) {
      if (d.tagName !== "DETAILS" || !d.hasAttribute("data-export-open")) return;
      d.setAttribute("open", "");
    });
    return cl;
  }
  // paints one element and everything inside it
  function paint(ctx, root, ox, oy) {
    var jobs = [];
    var R = root.getBoundingClientRect();
    function box(el, cs, r) {
      var rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.width / 2, r.height / 2);
      var path = function () {
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(r.left - R.left + ox, r.top - R.top + oy, r.width, r.height, rad);
        else ctx.rect(r.left - R.left + ox, r.top - R.top + oy, r.width, r.height);
      };
      var bg = cssColor(cs.backgroundColor);
      if (bg) {
        ctx.fillStyle = bg;
        path();
        ctx.fill();
      }
      var bw = ["Top", "Right", "Bottom", "Left"].map(function (s) {
        return parseFloat(cs["border" + s + "Width"]) || 0;
      });
      var bc = ["Top", "Right", "Bottom", "Left"].map(function (s) {
        return cs["border" + s + "Style"] === "none" ? null : cssColor(cs["border" + s + "Color"]);
      });
      if (bw.every(function (w, k) {
        return w === bw[0] && bc[k] === bc[0];
      }) && bw[0] && bc[0]) {
        ctx.strokeStyle = bc[0];
        ctx.lineWidth = bw[0];
        var h = bw[0] / 2;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(r.left - R.left + ox + h, r.top - R.top + oy + h, r.width - bw[0], r.height - bw[0], Math.max(0, rad - h));
        else ctx.rect(r.left - R.left + ox + h, r.top - R.top + oy + h, r.width - bw[0], r.height - bw[0]);
        ctx.stroke();
      } else {
        var x = r.left - R.left + ox,
          y = r.top - R.top + oy;
        if (bw[0] && bc[0]) (ctx.fillStyle = bc[0]), ctx.fillRect(x, y, r.width, bw[0]);
        if (bw[1] && bc[1]) (ctx.fillStyle = bc[1]), ctx.fillRect(x + r.width - bw[1], y, bw[1], r.height);
        if (bw[2] && bc[2]) (ctx.fillStyle = bc[2]), ctx.fillRect(x, y + r.height - bw[2], r.width, bw[2]);
        if (bw[3] && bc[3]) (ctx.fillStyle = bc[3]), ctx.fillRect(x, y, bw[3], r.height);
      }
      var bi = cs.backgroundImage;
      var m = bi && bi.match(/^url\("?(data:[^")]+)"?\)$/);
      if (m) jobs.push({ src: m[1], r: r, fit: cs.backgroundSize });
    }
    function text(node, cs) {
      var t = node.textContent;
      if (!t || !t.trim()) return;
      if (cs.textTransform === "uppercase") t = t.toUpperCase();
      ctx.font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
      ctx.fillStyle = cs.color;
      ctx.textBaseline = "alphabetic";
      var asc = ctx.measureText("Hg").fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.8;
      var rg = document.createRange();
      // split into words, then join the words that sit on the same line
      var re = /\S+\s*/g,
        mm,
        line = null;
      var flush = function () {
        if (line) ctx.fillText(line.s.replace(/\s+$/, ""), line.x - R.left + ox, line.y - R.top + oy + asc);
        line = null;
      };
      while ((mm = re.exec(node.textContent))) {
        rg.setStart(node, mm.index);
        rg.setEnd(node, mm.index + mm[0].length);
        var rs = rg.getClientRects();
        if (!rs.length) continue;
        var rr = rs[0];
        var w = t.substr(mm.index, mm[0].length);
        if (line && Math.abs(rr.top - line.y) < 2) line.s += w;
        else {
          flush();
          line = { s: w, x: rr.left, y: rr.top };
        }
      }
      flush();
    }
    function field(el, cs, r) {
      var v = "";
      var x0 = r.left - R.left + ox,
        y0 = r.top - R.top + oy;
      if (el.type === "checkbox" || el.type === "radio") {
        var acc = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#0f7c6b";
        var sz = Math.min(r.width, r.height);
        ctx.beginPath();
        if (el.type === "radio") ctx.arc(x0 + sz / 2, y0 + sz / 2, sz / 2 - 0.5, 0, Math.PI * 2);
        else if (ctx.roundRect) ctx.roundRect(x0 + 0.5, y0 + 0.5, sz - 1, sz - 1, 3);
        else ctx.rect(x0 + 0.5, y0 + 0.5, sz - 1, sz - 1);
        if (el.checked) {
          ctx.fillStyle = acc;
          ctx.fill();
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(x0 + sz * 0.25, y0 + sz * 0.52);
          ctx.lineTo(x0 + sz * 0.43, y0 + sz * 0.7);
          ctx.lineTo(x0 + sz * 0.76, y0 + sz * 0.32);
          ctx.stroke();
        } else {
          ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--muted").trim() || "#888";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        return;
      }
      if (el.type === "range") {
        var mn = +el.min || 0,
          mx = el.max === "" ? 100 : +el.max,
          fr = mx > mn ? (+el.value - mn) / (mx - mn) : 0;
        var accR = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#0f7c6b";
        ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--line").trim() || "#888";
        ctx.fillRect(x0, y0 + r.height / 2 - 2, r.width, 4);
        ctx.fillStyle = accR;
        ctx.fillRect(x0, y0 + r.height / 2 - 2, r.width * fr, 4);
        ctx.beginPath();
        ctx.arc(x0 + r.width * fr, y0 + r.height / 2, 7, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      if (el.tagName === "SELECT") {
        v = el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : "";
        ctx.font = "12px " + cs.fontFamily;
        ctx.fillStyle = cs.color;
        ctx.textBaseline = "middle";
        ctx.fillText("▾", x0 + r.width - 18, y0 + r.height / 2);
      } else v = el.value || el.getAttribute("placeholder") || "";
      if (!v) return;
      ctx.font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
      ctx.fillStyle = el.value || el.tagName === "SELECT" ? cs.color : "rgba(128,128,128,.7)";
      ctx.textBaseline = "middle";
      var pl = parseFloat(cs.paddingLeft) || 6,
        pr = parseFloat(cs.paddingRight) || 6;
      if (el.tagName === "SELECT") pr = Math.max(pr, 24);
      var tw = ctx.measureText(v).width;
      var x = cs.textAlign === "right" || cs.textAlign === "end" ? r.right - pr - tw : r.left + pl;
      ctx.fillText(v, x - R.left + ox, r.top + r.height / 2 - R.top + oy);
    }
    function walk(el) {
      var cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) return;
      // the inside of a closed fold, and anything else the browser isn't showing
      if (el.checkVisibility && !el.checkVisibility()) return;
      var r = el.getBoundingClientRect();
      var op = +cs.opacity;
      ctx.save();
      if (op < 1) ctx.globalAlpha *= op;
      box(el, cs, r);
      var tag = el.tagName;
      if (tag === "IMG") {
        if (el.complete && el.naturalWidth) jobs.push({ img: el, r: r, fit: cs.objectFit });
      } else if (tag === "svg" || tag === "SVG") {
        jobs.push({ svg: el, r: r });
      } else if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") {
        field(el, cs, r);
      } else {
        var clip = cs.overflow !== "visible" || cs.overflowX !== "visible" || cs.overflowY !== "visible";
        if (clip) {
          ctx.beginPath();
          ctx.rect(r.left - R.left + ox, r.top - R.top + oy, r.width, r.height);
          ctx.clip();
        }
        el.childNodes.forEach(function (n) {
          if (n.nodeType === 3) text(n, cs);
          else if (n.nodeType === 1) walk(n);
        });
      }
      ctx.restore();
    }
    walk(root);
    return jobs;
  }
  // pictures and SVG charts are drawn once they've loaded, on top of their boxes
  async function drawJobs(ctx, jobs, R, ox, oy) {
    for (var i = 0; i < jobs.length; i++) {
      var j = jobs[i],
        im = j.img;
      if (j.src) im = await loadImg(j.src);
      if (j.svg) {
        var s = j.svg.cloneNode(true);
        // carry the computed colours into the copy (SVGs often use the page's colour variables)
        var a = j.svg.querySelectorAll("*"),
          b = s.querySelectorAll("*");
        for (var k = 0; k < a.length; k++) {
          var c = getComputedStyle(a[k]);
          ["fill", "stroke", "stopColor", "color", "fontFamily", "fontSize", "fontWeight", "opacity"].forEach(function (p) {
            var v = c[p];
            if (v) b[k].style[p] = v;
          });
        }
        var cs0 = getComputedStyle(j.svg);
        s.setAttribute("width", j.r.width);
        s.setAttribute("height", j.r.height);
        s.style.color = cs0.color;
        if (!s.getAttribute("xmlns")) s.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        im = await loadImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(s)));
      }
      if (!im) continue;
      var r = j.r,
        x = r.left - R.left + ox,
        y = r.top - R.top + oy,
        w = r.width,
        h = r.height;
      if (j.fit === "contain" || j.fit === "cover") {
        var iw = im.naturalWidth || im.width,
          ih = im.naturalHeight || im.height,
          sc = j.fit === "contain" ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih);
        var dw = iw * sc,
          dh = ih * sc;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
        ctx.restore();
      } else ctx.drawImage(im, x, y, w, h);
    }
  }
  // lays the copy out in a hidden page at the export width and paints it
  // o.split: a selector for the blocks the picture may be split between (whole sections, or table rows inside them).
  // Only pictures taller than about 1.4 times their width are split; a block cut between rows keeps its heading
  // and table header in the second column.
  async function splitCols(f, d, main, o, CW) {
    var H = main.getBoundingClientRect().height;
    if (H < CW * (o.splitAt || 1.4)) return;
    var top = main.getBoundingClientRect().top;
    var blocks = Array.from(main.querySelectorAll(o.split)).filter(function (b, i, all) {
      return !all.some(function (x) { return x !== b && x.contains(b); });
    });
    if (!blocks.length) return;
    var cands = [];
    blocks.forEach(function (b, i) {
      b.setAttribute("data-xb", i);
      if (i) cands.push({ i: i, j: -1, y: b.getBoundingClientRect().top - top });
      var rows = b.querySelectorAll("tbody > tr");
      var head = b.querySelector("thead") ? b.querySelector("thead").getBoundingClientRect().bottom - b.getBoundingClientRect().top : 0;
      Array.from(rows).forEach(function (r, j) {
        r.setAttribute("data-xr", j);
        if (j >= 3 && rows.length - j >= 3) cands.push({ i: i, j: j, y: r.getBoundingClientRect().top - top, extra: head });
      });
    });
    var best = null;
    cands.forEach(function (c) {
      var h = Math.max(c.y, H - c.y + (c.extra || 0));
      if (!best || h < best.h) best = { c: c, h: h };
    });
    if (!best || best.h > H * 0.8) return;
    var c = best.c,
      A = main.cloneNode(true),
      B = main.cloneNode(true);
    var drop = function (root, keep) {
      root.querySelectorAll("[data-xb]").forEach(function (b) {
        var i = +b.getAttribute("data-xb");
        if (!keep(i, -1)) return b.remove();
        if (i === c.i && c.j >= 0)
          b.querySelectorAll("[data-xr]").forEach(function (r) {
            if (!keep(i, +r.getAttribute("data-xr"))) r.remove();
          });
      });
    };
    drop(A, function (i, j) { return j < 0 ? (c.j < 0 ? i < c.i : i <= c.i) : j < c.j; });
    drop(B, function (i, j) { return j < 0 ? i >= c.i : j >= c.j; });
    // anything before the first block (shared headings and the like) only needs to be in the first column
    var first = B.querySelector("[data-xb]");
    if (first) for (var n = first; n && n !== B; n = n.parentElement) while (n.previousSibling) n.parentElement.removeChild(n.previousSibling);
    var GAP = 32;
    f.style.width = CW * 2 + GAP + "px";
    main.innerHTML = "";
    main.style.cssText = "display:grid;grid-template-columns:" + CW + "px " + CW + "px;column-gap:" + GAP + "px;align-items:start;width:" + (CW * 2 + GAP) + "px";
    [A, B].forEach(function (x) {
      var col = d.createElement("div");
      col.className = "pt-export pt-export-col";
      col.style.marginTop = "0";
      while (x.firstChild) col.appendChild(x.firstChild);
      main.appendChild(col);
      // both columns start level: nothing above a column's first block keeps a top margin
      var fb = col.querySelector("[data-xb]");
      for (var n = fb; n && n !== col; n = n.parentElement) n.style.marginTop = "0";
    });
    await new Promise(function (r) {
      requestAnimationFrame(function () {
        requestAnimationFrame(r);
      });
    });
  }
  window.ptExportImage = async function (el, o) {
    o = o || {};
    var P = window.parent,
      root = document.documentElement;
    var theme = root.getAttribute("data-theme");
    if (!theme) theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    var css = (document.querySelector("style[data-site]") || {}).textContent || "";
    var f = document.createElement("iframe");
    f.setAttribute("aria-hidden", "true");
    f.setAttribute("tabindex", "-1");
    f.className = "pt-export-frame";
    f.style.width = EXPORT_W + "px";
    document.body.appendChild(f);
    var d = f.contentDocument;
    d.open();
    d.write(
      '<!doctype html><html lang="en" data-tool="' +
        (root.getAttribute("data-tool") || "") +
        '" data-theme="' +
        theme +
        '" data-accent="grey" data-export><head><meta charset="utf-8"><style>' +
        css +
        '</style></head><body><main class="pt-export"></main></body></html>',
    );
    d.close();
    var main = d.querySelector(".pt-export");
    d.body.className = document.body.className;
    // each part keeps copies of the boxes it sat in (so rules like ".results .card" still apply), with their
    // own layout switched off so the part gets the full export width
    (Array.isArray(el) ? el : [el]).forEach(function (x) {
      if (!x) return;
      var host = main;
      var chain = [];
      for (var a = x.parentElement; a && a !== document.body; a = a.parentElement) chain.unshift(a);
      chain.forEach(function (a) {
        var c = d.createElement(a.tagName.toLowerCase() === "details" ? "div" : a.tagName.toLowerCase());
        Array.from(a.attributes).forEach(function (at) {
          if (at.name !== "style" && at.name !== "hidden") c.setAttribute(at.name, at.value);
        });
        c.classList.add("pt-export-shell");
        host.appendChild(c);
        host = c;
      });
      host.appendChild(d.importNode(prepClone(x), true));
    });
    if (o.notes && o.notes.length) {
      var nt = d.createElement("div");
      nt.className = "pt-export-notes";
      o.notes.forEach(function (n) {
        var p = d.createElement("p");
        p.textContent = n;
        nt.appendChild(p);
      });
      main.appendChild(nt);
    }
    // pictures are files: load them all now (this frame is never "in view", so lazy ones would wait forever),
    // and give up on any that take longer than 10 s rather than hang
    await Promise.race([
      Promise.all(
        Array.from(d.images).map(function (im) {
          im.loading = "eager";
          return im.complete ? 0 : new Promise(function (r) {
            im.onload = im.onerror = r;
          });
        }),
      ),
      new Promise(function (r) {
        setTimeout(r, 10000);
      }),
    ]);
    await new Promise(function (r) {
      requestAnimationFrame(function () {
        requestAnimationFrame(r);
      });
    });
    // a table wider than the page widens the picture instead of being cut off
    var wide = Math.max.apply(null, [0].concat(Array.from(main.querySelectorAll("table")).map(function (t) { return Math.ceil(t.scrollWidth); })));
    var colW = Math.min(1400, Math.max(EXPORT_W, wide));
    if (colW > EXPORT_W) { f.style.width = colW + "px"; await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }); }
    // too long for one column: lay it out as two side by side, split where the two halves come out most even
    if (o.split) await splitCols(f, d, main, o, colW);
    var W = Math.ceil(main.getBoundingClientRect().width) || EXPORT_W,
      PAD = 28,
      HEAD = o.title ? 62 : 16,
      FOOT = 40;
    var H = Math.ceil(main.getBoundingClientRect().height);
    var cs = getComputedStyle(d.documentElement);
    var bg = cs.getPropertyValue("--bg").trim() || (theme === "dark" ? "#14181c" : "#eef0f2");
    var fg = cs.getPropertyValue("--fg").trim() || (theme === "dark" ? "#e6e9ec" : "#1d2228");
    var mu = cs.getPropertyValue("--muted").trim() || "#98a2ad";
    var ac = cs.getPropertyValue("--accent").trim() || "#3cc2a8";
    // very long results get a smaller scale so the picture stays inside what browsers can draw
    var TW = W + PAD * 2,
      TH = H + HEAD + FOOT + PAD;
    var sc = Math.min(SCALE, 32000 / TH, Math.sqrt(120e6 / (TW * TH)));
    var cv = document.createElement("canvas");
    cv.width = Math.round(TW * sc);
    cv.height = Math.round(TH * sc);
    var ctx = cv.getContext("2d");
    ctx.scale(sc, sc);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W + PAD * 2, H + HEAD + FOOT + PAD);
    var fam = getComputedStyle(d.body).fontFamily;
    if (o.title) {
      ctx.fillStyle = fg;
      ctx.font = "700 26px " + fam;
      ctx.textBaseline = "alphabetic";
      ctx.fillText(o.title, PAD, PAD + 22);
      if (o.subtitle) {
        ctx.fillStyle = mu;
        ctx.font = "500 14px " + fam;
        ctx.fillText(o.subtitle, PAD, PAD + 44);
      }
    }
    var jobs = paint(ctx, main, PAD, PAD + HEAD);
    await drawJobs(ctx, jobs, main.getBoundingClientRect(), PAD, PAD + HEAD);
    // credit at the bottom
    var y = PAD + HEAD + H + 26;
    ctx.font = "600 13px " + fam;
    ctx.fillStyle = ac;
    ctx.textBaseline = "alphabetic";
    ctx.fillText("Made by @__coastal", PAD, y);
    if (!o.keep) f.remove();
    return await new Promise(function (r) {
      cv.toBlob(r, "image/png");
    });
  };
  // copy text to the clipboard, with the old select-and-copy way as a fallback; true when it worked
  window.ptCopyText = async function (t) {
    try {
      await navigator.clipboard.writeText(t);
      return true;
    } catch (e) {
      var ok = false;
      try {
        var ta = document.createElement("textarea");
        ta.value = t;
        ta.className = "pt-offscreen";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        ta.remove();
      } catch (e2) {}
      return ok;
    }
  };
  // what a tool puts in its pictures: every visible element it marked with data-export, in page order
  window.ptExportTargets = function () {
    return Array.from(document.querySelectorAll("[data-export]")).filter(function (e) {
      return !e.closest("[hidden]") && e.getClientRects().length;
    });
  };
  // save (or copy, as picked in Settings) a picture of the marked results
  window.ptExportSave = async function (name, o) {
    var toast = window.ptToast || function () {};
    var els = (o && o.els ? [].concat(o.els) : window.ptExportTargets()).filter(Boolean);
    if (!els.length) {
      toast((o && o.empty) || "Nothing to save yet");
      return;
    }
    var blob = null;
    try {
      blob = await window.ptExportImage(els, Object.assign({ title: name }, o || {}));
    } catch (e) {
      console.error(e);
    }
    if (!blob) {
      toast("Couldn't draw the image");
      return;
    }
    try {
      await window.parent.ptSave(String(name).replace(/[\\/:*?"<>|]+/g, " ").trim() + ".png", blob);
      var msg = "Image saved";
      try {
        msg = window.parent.ptImgMsg();
      } catch (e) {}
      toast(msg);
    } catch (e) {
      var c = e && e.code;
      if (c !== "declined") toast(c === "rate_limited" ? "A save prompt is already open" : "Couldn't save the image here");
    }
  };
}
