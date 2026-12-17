// Number boxes only take numbers they can use (runs in every tool's page): no letters, no minus where it makes no sense, whole
// numbers where the box counts things (step="1"), and never past the box's own lowest and highest. Boxes without a highest stop at
// a billion. It runs before the tool's own code, so a tool never sees a bad value. An empty box is always fine.
function ptInputGuard() {
  const TOP = 1e9;
  const isNum = (t) => !!t && t.tagName === "INPUT" && t.type === "number";
  const lo = (t) => (t.min === "" ? -TOP : +t.min);
  const hi = (t) => (t.max === "" ? TOP : +t.max);
  const whole = (t) => t.getAttribute("step") === "1";
  const nice = (n) => n.toLocaleString("en-US");
  // a short note at the bottom of the page
  window.ptSay = (text) => {
    document.querySelectorAll(".pt-say").forEach((x) => x.remove());
    const d = document.createElement("div");
    d.className = "pt-say";
    d.setAttribute("role", "status");
    d.textContent = text;
    d.style.cssText =
      "position:fixed;left:50%;bottom:20px;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;background:var(--fg);color:var(--bg);padding:8px 14px;border-radius:8px;font-size:13.5px;z-index:80";
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 3200);
  };
  // "130,000", "$1.5k" or "475%" as a number; NaN when it isn't one
  const read = (text) => {
    let s = String(text)
      .trim()
      .toLowerCase()
      .replace(/[$%×\s]/g, "");
    if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
    else s = s.replace(/^(-?\d+),(\d+)/, "$1.$2");
    const m = s.match(/^(-?\d*\.?\d+)([kmb]?)$/);
    return m ? +m[1] * { "": 1, k: 1e3, m: 1e6, b: 1e9 }[m[2]] : NaN;
  };
  const bad = (t, s) => /[^\d.,-]/.test(s) || (lo(t) >= 0 && s.includes("-")) || (whole(t) && /[.,]/.test(s));
  addEventListener(
    "beforeinput",
    (e) => {
      if (isNum(e.target) && e.inputType === "insertText" && e.data && bad(e.target, e.data))
        e.preventDefault();
    },
    true,
  );
  const fire = (t) => t.dispatchEvent(new Event("input", { bubbles: true }));
  addEventListener(
    "paste",
    (e) => {
      const t = e.target;
      if (!isNum(t) || t.readOnly || t.disabled) return;
      e.preventDefault();
      const n = read((e.clipboardData && e.clipboardData.getData("text")) || "");
      if (!isFinite(n)) return window.ptSay("Only numbers go in this box");
      t.value = whole(t) ? Math.round(n) : n;
      fire(t);
    },
    true,
  );
  addEventListener(
    "input",
    (e) => {
      const t = e.target;
      if (!isNum(t) || t.value === "") return;
      if (+t.value > hi(t)) {
        t.value = hi(t);
        window.ptSay(`The highest this box takes is ${nice(hi(t))}`);
      } else if (lo(t) <= 0 && +t.value < lo(t)) t.value = lo(t);
    },
    true,
  );
  // the lowest and the rounding wait until you leave the box, so typing "0." or the first digit isn't interrupted
  addEventListener(
    "change",
    (e) => {
      const t = e.target;
      if (!isNum(t)) return;
      if (t.value === "") {
        if (t.validity.badInput) t.value = "";
        return;
      }
      let v = +t.value;
      if (whole(t)) v = Math.round(v);
      v = Math.min(hi(t), Math.max(lo(t), v));
      if (v === +t.value) return;
      if (+t.value < lo(t)) window.ptSay(`The lowest this box takes is ${nice(lo(t))}`);
      t.value = v;
      fire(t);
    },
    true,
  );
}
