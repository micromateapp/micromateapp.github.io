// Page effects and the interactive phone. Everything here is decoration: the page and the
// sign-up form work without it. Sample numbers only; nothing is sent anywhere.
(function () {
  "use strict";

  const root = document.documentElement;
  root.classList.add("js"); // also set by the inline script in <head>
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));
  const fmt = (n) => Math.round(n).toLocaleString("en-AU");

  // ---------- Logo rings draw in ----------
  root.classList.add("is-loading-page");
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("is-loading-page")));

  // ---------- Count-up numbers ----------
  function countUp(el, to, ms = 1400, from = 0) {
    if (reduceMotion) { el.textContent = fmt(to); return; }
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = fmt(from + (to - from) * eased);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------- Split headings into words (each rises in on its own) ----------
  function splitWords(el) {
    let n = 0;
    const wrap = (node) => {
      const w = document.createElement("span"); w.className = "w";
      const wi = document.createElement("span"); wi.className = "wi"; wi.style.setProperty("--wi", n++);
      wi.appendChild(node); w.appendChild(wi);
      return w;
    };
    Array.from(el.childNodes).forEach((node) => {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          frag.appendChild(/^\s+$/.test(part) ? document.createTextNode(part) : wrap(document.createTextNode(part)));
        });
        node.replaceWith(frag);
      } else if (node.nodeType === 1 && node.tagName !== "BR") {
        const holder = document.createElement("span");
        node.replaceWith(holder);
        holder.replaceWith(wrap(node));
      }
    });
    el.classList.add("split");
  }
  $$("h1, .section-title").forEach(splitWords);
  $$(".fit-chips span").forEach((chip, i) => chip.style.setProperty("--i", i));
  $$(".faq details").forEach((d, i) => d.style.setProperty("--delay", i * 0.08 + "s"));

  // ---------- Intro: tidy up once it has played ----------
  const intro = $(".intro");
  if (intro) {
    if (root.classList.contains("has-intro")) {
      setTimeout(() => intro.remove(), 2500);
      setTimeout(() => root.classList.remove("has-intro"), 5000);
    } else {
      intro.remove();
    }
  }

  // ---------- Scroll progress ----------
  const bar = $(".progress i");
  if (bar && !reduceMotion) {
    let ticking = false;
    const update = () => {
      ticking = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.setProperty("--sp", max > 0 ? (scrollY / max).toFixed(4) : 0);
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  // ---------- Reveal on scroll ----------
  const onShow = new Map();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("in");
      const fn = onShow.get(entry.target);
      if (fn) fn();
      io.unobserve(entry.target);
    });
  }, { threshold: 0.18, rootMargin: "0px 0px -40px 0px" });
  $$(".reveal, .section, .marquee, .hero").forEach((el) => io.observe(el));

  // ---------- Pointer light, hero parallax, card tilt ----------
  if (finePointer && !reduceMotion) {
    const light = $(".cursor-light");
    const els = $$(".el");
    const phone = $("#phone");
    let raf = 0, mx = 0, my = 0;
    addEventListener("pointermove", (e) => {
      mx = e.clientX; my = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        light.style.setProperty("--mx", mx + "px");
        light.style.setProperty("--my", my + "px");
        const cx = mx / innerWidth - 0.5, cy = my / innerHeight - 0.5;
        if (scrollY < innerHeight) {
          els.forEach((el) => {
            const d = Number(el.dataset.depth || 20);
            el.style.setProperty("--px", (-cx * d).toFixed(1) + "px");
            el.style.setProperty("--py", (-cy * d).toFixed(1) + "px");
          });
          if (innerWidth > 1000) {
            phone.style.setProperty("--ry", (-8 + cx * 10).toFixed(2) + "deg");
            phone.style.setProperty("--rx", (4 - cy * 8).toFixed(2) + "deg");
          }
        }
      });
    }, { passive: true });

    $$(".tilt").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--sx", x * 100 + "%");
        card.style.setProperty("--sy", y * 100 + "%");
        card.style.setProperty("--ty", ((x - 0.5) * 8).toFixed(2) + "deg");
        card.style.setProperty("--tx", ((0.5 - y) * 8).toFixed(2) + "deg");
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--ty", "0deg");
        card.style.setProperty("--tx", "0deg");
      });
    });
  } else {
    const light = $(".cursor-light");
    if (light) light.remove();
  }

  // ---------- Nutrient tiles (sample week) ----------
  const statusOf = (p) => (p < 75 ? "well" : p < 100 ? "below" : "met");
  const statusLabel = { well: "Well below", below: "Below", met: "On target" };
  const tiles = $("#tiles");
  if (tiles) {
    const data = [
      ["Fe", "Iron", 48], ["Ω3", "Omega-3", 58], ["Mg", "Magnesium", 84], ["I", "Iodine", 88],
      ["K", "Potassium", 91], ["Ca", "Calcium", 104], ["Zn", "Zinc", 112], ["Fol", "Folate", 101],
      ["B12", "Vitamin B12", 140], ["C", "Vitamin C", 180], ["Se", "Selenium", 120], ["A", "Vitamin A", 110],
    ];
    tiles.innerHTML = data.map(([sym, name, p], i) => {
      const s = statusOf(p);
      const off = (100.5 - 100.5 * Math.min(p, 100) / 100).toFixed(1);
      return `<div class="tile ${s}" style="--i:${i};--off:${off}" role="img" aria-label="${name}: ${p}% of target, ${statusLabel[s]}">
        <svg class="ring" viewBox="0 0 40 40" aria-hidden="true"><circle class="bg" cx="20" cy="20" r="16"/><circle class="fg" cx="20" cy="20" r="16"/></svg>
        <span class="sym" aria-hidden="true">${sym}</span><span class="nm" aria-hidden="true">${name}</span>
        <span class="st" aria-hidden="true"><span>${statusLabel[s]}</span><span>${p}%</span></span></div>`;
    }).join("");
    io.observe(tiles);
  }

  // Macro dial: tick marks around the edge
  const ticks = $(".rings .ticks");
  if (ticks) {
    const ns = "http://www.w3.org/2000/svg";
    for (let i = 0; i < 72; i++) {
      const major = i % 6 === 0;
      const a = (i / 72) * Math.PI * 2;
      const r1 = major ? 125 : 128, r2 = 133;
      const line = document.createElementNS(ns, "line");
      line.setAttribute("x1", (150 + Math.sin(a) * r1).toFixed(2));
      line.setAttribute("y1", (150 - Math.cos(a) * r1).toFixed(2));
      line.setAttribute("x2", (150 + Math.sin(a) * r2).toFixed(2));
      line.setAttribute("y2", (150 - Math.cos(a) * r2).toFixed(2));
      if (major) line.setAttribute("class", "major");
      ticks.appendChild(line);
    }
  }

  // Macro rings: count the numbers up when they appear
  const macroViz = $(".macro-viz");
  if (macroViz) onShow.set(macroViz, () => $$(".count", macroViz).forEach((el) => countUp(el, Number(el.dataset.to), 1800)));

  // Weight chart dots appear one by one
  $$(".bc-dots circle").forEach((c, i) => c.style.setProperty("--n", i));

  // ================= The phone =================
  const phoneEl = $("#phone");
  if (!phoneEl) return;
  const app = $(".app", phoneEl);
  const toastEl = $("#toast");
  const hint = $("#tap-hint");

  // Sample day. "Well below" stands in for the app's EAR line; "On target" is 100%+.
  const BASE = {
    nutrients: {
      Iron: 48, "Omega-3": 58, Magnesium: 84, Iodine: 88, Potassium: 91,
      Calcium: 104, Zinc: 112, Folate: 101, "Vitamin B12": 140, "Vitamin C": 180,
      Selenium: 120, "Vitamin A": 110, Riboflavin: 130, Thiamin: 115,
    },
    energy: 3900, protein: 38, fat: 28, carbs: 98,
  };
  const TARGET = { energy: 8700, protein: 90, fat: 70, carbs: 230 };
  const FOCUS = ["Iron", "Omega-3", "Magnesium", "Iodine"];
  let state = JSON.parse(JSON.stringify(BASE));

  const FLOWS = {
    photo: {
      status: "Found 4 foods",
      foods: [["Salmon fillet", "120 g"], ["Brown rice", "1 cup"], ["Broccoli", "1 cup"], ["Avocado", "¼"]],
      add: { nutrients: { "Omega-3": 54, Magnesium: 19, Iron: 8, Potassium: 12 }, energy: 2200, protein: 36, fat: 18, carbs: 50 },
      toast: "Saved · Omega-3 now on target",
    },
    describe: {
      text: "Lentil curry with rice and spinach",
      status: "Found 3 foods",
      foods: [["Lentil curry", "1 bowl"], ["White rice", "1 cup"], ["Spinach", "½ cup"]],
      add: { nutrients: { Iron: 30, Magnesium: 14, Potassium: 10, Folate: 20 }, energy: 1900, protein: 22, fat: 12, carbs: 78 },
      toast: "Saved · Iron up 30%",
    },
    scan: {
      status: "Greek yoghurt · saved for next time",
      foods: [["Greek yoghurt", "170 g"]],
      add: { nutrients: { Iodine: 14, Calcium: 22 }, energy: 550, protein: 17, fat: 5, carbs: 8 },
      toast: "Saved · Iodine now on target",
    },
  };

  function nudgeText() {
    const n = state.nutrients;
    if (n["Omega-3"] < 100) return "Salmon, 1 fillet: covers 60% of your omega-3 gap";
    if (n.Iron < 100) return "Lentils, 1 cup cooked: covers 35% of your iron gap";
    if (n.Magnesium < 100) return "Pumpkin seeds, 30 g: covers 50% of your magnesium gap";
    return "Nice work. No gaps to close this week";
  }

  let firstPaint = true;
  function render(changed = []) {
    const n = state.nutrients;
    // Week summary
    const counts = { met: 0, below: 0, well: 0 };
    Object.values(n).forEach((p) => counts[statusOf(p)]++);
    const set = (k, v) => { const el = $(`[data-k="${k}"]`, app); if (el) el.textContent = v; };
    set("met", counts.met); set("met2", counts.met); set("below", counts.below); set("well", counts.well);
    $('[data-k="segMet"]', app).style.setProperty("--f", counts.met);
    $('[data-k="segBelow"]', app).style.setProperty("--f", counts.below);
    $('[data-k="segWell"]', app).style.setProperty("--f", counts.well);
    $('[data-k="segWell"]', app).style.display = counts.well ? "" : "none";
    $('[data-k="segBelow"]', app).style.display = counts.below ? "" : "none";

    // Macros
    ["energy", "protein", "fat", "carbs"].forEach((k) => {
      const el = $(`[data-k="${k}"]`, app);
      const prev = Number(el.textContent.replace(/,/g, "")) || 0;
      if (firstPaint || reduceMotion) el.textContent = fmt(state[k]);
      else countUp(el, state[k], 1000, prev);
      $(`[data-bar="${k}"]`, app).style.setProperty("--w", Math.min(100, (state[k] / TARGET[k]) * 100) + "%");
    });

    // Focus list (lowest first)
    const list = $("#focus-list");
    const rows = FOCUS.slice().sort((a, b) => n[a] - n[b]);
    list.innerHTML = rows.map((name) => {
      const p = n[name], s = statusOf(p);
      return `<div class="nrow${changed.includes(name) ? " flash" : ""}">
        <div class="nrow-top"><span class="nm">${name}</span><span class="pill ${s}">${statusLabel[s]}</span><span class="pc">${Math.min(p, 999)}%</span></div>
        <div class="pbar"><i style="--w:${changed.includes(name) ? Math.min(100, p - (lastAdd[name] || 0)) : Math.min(100, p)}%"></i></div></div>`;
    }).join("");
    if (changed.length) requestAnimationFrame(() => requestAnimationFrame(() => {
      $$(".nrow", list).forEach((row, i) => row.querySelector(".pbar i").style.setProperty("--w", Math.min(100, n[rows[i]]) + "%"));
    }));
    set("nudge", nudgeText());
    const gaps = FOCUS.filter((k) => n[k] < 100).sort((a, b) => n[a] - n[b]);
    $(".mini-gaps", app).innerHTML = gaps.length ? gaps.map((k) => `<span>${k}</span>`).join("") : '<span class="none">None this week</span>';
    firstPaint = false;
  }
  let lastAdd = {};

  function showScreen(name) {
    app.dataset.screen = name;
    $$(".tabbar button", phoneEl).forEach((b) => b.classList.toggle("on", b.dataset.tab === name));
    $$(".scr", app).forEach((s) => { if (s.dataset.name === name) s.scrollTop = 0; });
    if (name !== "log") resetLog();
  }

  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  // ----- Log flows -----
  const pick = $("#log-pick"), run = $("#log-run"), viewer = $("#viewer");
  const statusEl = $("#run-status"), found = $("#found"), saveBtn = $("#save-meal"), typed = $("#typed");
  let running = null, timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, reduceMotion ? Math.min(ms, 150) : ms));

  function resetLog() {
    timers.forEach(clearTimeout); timers = [];
    running = null;
    pick.hidden = false; run.hidden = true;
    found.innerHTML = ""; saveBtn.hidden = true; typed.textContent = "";
    viewer.classList.remove("scanning");
  }

  function startFlow(kind) {
    resetLog();
    const flow = FLOWS[kind];
    running = kind;
    pick.hidden = true; run.hidden = false;
    viewer.dataset.flow = kind;
    statusEl.textContent = kind === "describe" ? "Describe your meal" : kind === "scan" ? "Point at the barcode" : "Checking your photo…";
    let t = 300;
    if (kind === "describe") {
      const text = flow.text;
      for (let i = 1; i <= text.length; i++) later(() => { typed.textContent = text.slice(0, i); }, t + i * 45);
      t += text.length * 45 + 400;
      later(() => { statusEl.textContent = "Working it out…"; }, t);
      t += 900;
    } else {
      later(() => viewer.classList.add("scanning"), t);
      t += kind === "scan" ? 1300 : 2100;
      later(() => viewer.classList.remove("scanning"), t);
    }
    later(() => {
      statusEl.textContent = flow.status;
      found.innerHTML = flow.foods.map(([f, g], i) => `<li style="animation-delay:${i * 120}ms"><span>${f}</span><small>${g}</small></li>`).join("");
    }, t);
    later(() => { saveBtn.hidden = false; }, t + flow.foods.length * 120 + 250);
    return t + flow.foods.length * 120 + 250;
  }

  function saveFlow() {
    const flow = FLOWS[running];
    if (!flow) return;
    const changed = [];
    lastAdd = {};
    Object.entries(flow.add.nutrients).forEach(([k, v]) => {
      state.nutrients[k] = Math.min(state.nutrients[k] + v, 400);
      lastAdd[k] = v;
      if (FOCUS.includes(k)) changed.push(k);
    });
    ["energy", "protein", "fat", "carbs"].forEach((k) => { state[k] += flow.add[k]; });
    const msg = flow.toast;
    showScreen("overview");
    setTimeout(() => {
      render(changed);
      toast(msg);
      const focusEl = $("#focus-list");
      const scr = $(".scr-overview", app);
      if (scr && focusEl) scr.scrollTo({ top: focusEl.offsetTop - 120, behavior: reduceMotion ? "auto" : "smooth" });
    }, 260);
  }

  // ----- Insights: weight chart -----
  (function weightChart() {
    const pts = [];
    for (let i = 0; i < 16; i++) {
      const trend = 30 + i * 3.4;
      const noise = Math.sin(i * 2.3) * 6 + Math.cos(i * 1.7) * 3;
      pts.push([10 + i * 16, trend + noise, trend]);
    }
    $(".w-dots", app).innerHTML = pts.map(([x, y]) => `<circle cx="${x}" cy="${y.toFixed(1)}" r="2.6"/>`).join("");
    $(".w-trend", app).setAttribute("d", "M" + pts.map(([x, , t]) => `${x} ${t.toFixed(1)}`).join(" L"));
  })();

  // ----- Wiring -----
  let interacted = false;
  function userTouched() {
    if (interacted) return;
    interacted = true;
    hint.classList.add("gone");
    cancelAutoplay();
  }
  phoneEl.addEventListener("pointerdown", userTouched);
  phoneEl.addEventListener("keydown", userTouched);

  $$(".tabbar button[data-tab]", phoneEl).forEach((b) => {
    if (b.classList.contains("inert")) return;
    b.addEventListener("click", () => showScreen(b.dataset.tab));
  });
  $$(".log-btn", phoneEl).forEach((b) => b.addEventListener("click", () => startFlow(b.dataset.flow)));
  saveBtn.addEventListener("click", saveFlow);
  $(".a-nudge .nudge-btns span", app).addEventListener("click", () => {
    showScreen("log");
    startFlow(state.nutrients["Omega-3"] < 100 ? "photo" : "describe");
  });
  $("#ci-accept").addEventListener("click", () => {
    $("#checkin").classList.add("done");
    toast("Target updated");
  });

  render();

  // ----- Autoplay once, the first time the phone is on screen -----
  let autoTimers = [];
  function cancelAutoplay() { autoTimers.forEach(clearTimeout); autoTimers = []; }
  const auto = (fn, ms) => autoTimers.push(setTimeout(fn, ms));
  if (!reduceMotion) {
    const pio = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      pio.disconnect();
      auto(() => {
        if (interacted) return;
        hint.classList.add("gone");
        showScreen("log");
        auto(() => {
          const total = startFlow("photo");
          auto(() => { saveFlow(); auto(() => { if (!interacted) hint.classList.remove("gone"); hint.textContent = "Your turn: tap Log"; }, 3200); }, total + 1100);
        }, 900);
      }, 3200);
    }, { threshold: 0.6 });
    pio.observe(phoneEl);
  }
})();
