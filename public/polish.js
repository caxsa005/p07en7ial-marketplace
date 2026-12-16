(function () {
  if (window.__p07Polish) return;
  window.__p07Polish = true;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const byId = (id) => document.getElementById(id);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const studioOpen = () => { const ws = byId("admin-workspace"); return !!(ws && ws.classList.contains("open")); };

  /* ================= CSS ================= */
  const CSS = `
    /* ---- softer light surfaces (no glare) ---- */
    html:not(.p07-dark):not(.p07-m3) {
      --pure-white: #E9E1D3 !important;
      --sand-light: #EADFCB !important;
      --sand-base: #E2D5BC !important;
      --sand-deep: #D7C7A9 !important;
    }
    html:not(.p07-dark):not(.p07-m3) .p07-soft-light { background-color: var(--p07-s-light) !important; }
    html.p07-dark .p07-soft-dark { background-color: var(--p07-s-dark) !important; }
    html.p07-m3 .p07-soft-m3 { background-color: var(--p07-s-m3) !important; }

    /* ---- one split pill: 7I | BAG ---- */
    #p07-dock {
      position: fixed; right: calc(16px + env(safe-area-inset-right, 0px)); left: auto; bottom: calc(16px + env(safe-area-inset-bottom, 0px));
      transform-origin: right bottom; z-index: 9998;
      display: flex; align-items: stretch; border-radius: 999px; overflow: hidden;
      border: 1.5px solid rgba(60, 40, 28, 0.55);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.28);
      animation: p07-dock-in 0.9s cubic-bezier(0.16, 1, 0.3, 1) both;
    }
    @keyframes p07-dock-in {
      from { opacity: 0; transform: translateY(26px) scale(0.92); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    html #p07-dock > #p07-visitor-ai-launcher,
    html #p07-dock > #p07-bag-fab {
      position: relative !important; left: auto !important; right: auto !important; bottom: auto !important;
      margin: 0 !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important;
      min-height: 46px; display: inline-flex; align-items: center; justify-content: center;
      overflow: hidden; transition: filter 0.3s ease;
    }
    html #p07-dock > #p07-visitor-ai-launcher { padding: 12px 20px 12px 26px !important; }
    html #p07-dock > #p07-bag-fab { padding: 12px 26px 12px 20px !important; border-left: 1px solid rgba(255, 255, 255, 0.2) !important; }
    html #p07-dock > button:hover { filter: brightness(1.07); }
    html #p07-dock > button:active { filter: brightness(0.93); }
    html #p07-visitor-ai-box {
      left: auto !important; right: calc(16px + env(safe-area-inset-right, 0px)) !important; transform: none;
      bottom: calc(76px + env(safe-area-inset-bottom, 0px)) !important;
    }
    body.p07-studio-open #p07-dock,
    body.p07-studio-open #p07-visitor-ai-box,
    body.p07-studio-open #p07-trail { display: none !important; }

    /* ---- cards rise into view ---- */
    .p07-rv { opacity: 0; transform: translateY(22px) scale(0.985);
      transition: opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1), transform 0.8s cubic-bezier(0.16, 1, 0.3, 1);
      transition-delay: var(--p07-d, 0ms); }
    .p07-rv.p07-in { opacity: 1; transform: none; }

    /* ---- gentle 3D tilt ---- */
    .garment-card.p07-tilt {
      transform: perspective(900px) rotateX(var(--p07-rx, 0deg)) rotateY(var(--p07-ry, 0deg)) translateY(-5px) !important;
      transition: transform 0.25s ease-out !important;
    }

    /* ---- sand ripple on press ---- */
    .p07-ripple {
      position: absolute; border-radius: 50%; pointer-events: none; background: currentColor; opacity: 0.2;
      transform: translate(-50%, -50%) scale(0); animation: p07-rip 0.75s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    @keyframes p07-rip { to { transform: translate(-50%, -50%) scale(1); opacity: 0; } }

    @media (prefers-reduced-motion: reduce) {
      #p07-dock { animation: none; }
      .p07-rv { opacity: 1; transform: none; transition: none; }
    }`;
  function injectCss() {
    let st = byId("p07-polish-css");
    if (!st) { st = document.createElement("style"); st.id = "p07-polish-css"; st.textContent = CSS; }
    if (!st.isConnected || st.nextElementSibling) document.head.appendChild(st);
  }

  /* ================= merged 7I | BAG pill ================= */
  function mountDock() {
    const ai = byId("p07-visitor-ai-launcher");
    const bag = byId("p07-bag-fab");
    if (!ai && !bag) return;
    let dock = byId("p07-dock");
    if (!dock) { dock = document.createElement("div"); dock.id = "p07-dock"; document.body.appendChild(dock); }
    [ai, bag].forEach((b) => { if (b && b.parentElement !== dock) dock.appendChild(b); });
  }

  /* ================= soften white surfaces ================= */
  const THEME = () => { const c = document.documentElement.classList; return c.contains("p07-dark") ? "dark" : c.contains("p07-m3") ? "m3" : "light"; };
  const SKIP = new Set(["SCRIPT", "STYLE", "IMG", "SVG", "PATH", "CANVAS", "VIDEO", "BR", "LINK", "META", "HEAD", "TITLE", "NOSCRIPT", "PICTURE", "SOURCE"]);
  function parseRGBA(s) {
    const m = s && s.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  }
  function softenElement(el, theme) {
    if (SKIP.has(el.tagName.toUpperCase()) || el.closest("#p07-dock, #p07-trail") || el.matches(":hover")) return;
    const c = parseRGBA(getComputedStyle(el).backgroundColor);
    if (!c || c.a < 0.35 || Math.min(c.r, c.g, c.b) < 226) return;
    const nr = Math.round(c.r * 0.9), ng = Math.round(c.g * 0.885), nb = Math.round(c.b * 0.855);
    el.style.setProperty("--p07-s-" + theme, "rgba(" + nr + "," + ng + "," + nb + "," + c.a + ")");
    el.classList.add("p07-soft-" + theme);
  }
  function fullScan() {
    const theme = THEME();
    const els = document.body ? document.body.querySelectorAll("*") : [];
    let i = 0;
    (function step() {
      const end = Math.min(i + 500, els.length);
      for (; i < end; i++) { try { softenElement(els[i], theme); } catch (e) {} }
      if (i < els.length) (window.requestIdleCallback || setTimeout)(step);
    })();
  }
  let scanTimer = null;
  const scheduleScan = (ms) => { clearTimeout(scanTimer); scanTimer = setTimeout(fullScan, ms || 350); };

  /* ================= cards rise on scroll ================= */
  const io = !reduced && "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target;
          io.unobserve(el);
          el.classList.add("p07-in");
          setTimeout(() => el.classList.remove("p07-rv", "p07-in"), 1100); // hand control back to the card's own hover styles
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" })
    : null;
  function scanReveal() {
    if (!io) return;
    $$(".garment-card").forEach((el) => {
      if (el.dataset.p07Rv) return;
      el.dataset.p07Rv = "1";
      const idx = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty("--p07-d", (idx % 6) * 70 + "ms");
      el.classList.add("p07-rv");
      io.observe(el);
    });
  }

  /* ================= tilt + magnetic + ripple ================= */
  let tiltEl = null, magEl = null;
  const resetTilt = () => { if (tiltEl) { tiltEl.classList.remove("p07-tilt"); tiltEl.style.removeProperty("--p07-rx"); tiltEl.style.removeProperty("--p07-ry"); tiltEl = null; } };
  const resetMag = () => { if (magEl) { magEl.style.translate = ""; magEl = null; } };

  if (finePointer && !reduced) {
    document.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const t = e.target.closest ? e.target : null;
      const card = t && t.closest(".garment-card");
      if (card !== tiltEl) resetTilt();
      if (card) {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty("--p07-rx", (-py * 6).toFixed(2) + "deg");
        card.style.setProperty("--p07-ry", (px * 7).toFixed(2) + "deg");
        card.classList.add("p07-tilt");
        tiltEl = card;
      }
      const mag = t && t.closest(".btn-dark, .garment-card button");
      if (mag !== magEl) resetMag();
      if (mag) {
        const r = mag.getBoundingClientRect();
        mag.style.translate = ((e.clientX - (r.left + r.width / 2)) * 0.16).toFixed(1) + "px " + ((e.clientY - (r.top + r.height / 2)) * 0.2).toFixed(1) + "px";
        magEl = mag;
      }
    }, { passive: true });
    document.addEventListener("pointerleave", () => { resetTilt(); resetMag(); }, true);
  }

  const RIPPLE_SEL = "button.btn-dark, button.btn-sand, button.sand-pill, .garment-card button, #p07-dock > button, .modal-sheet button, button.p07-dz-btn-primary";
  document.addEventListener("pointerdown", (e) => {
    if (reduced) return;
    const b = e.target.closest && e.target.closest(RIPPLE_SEL);
    if (!b || b.disabled) return;
    const cs = getComputedStyle(b);
    if (cs.position === "static") b.style.position = "relative";
    if (cs.overflow === "visible") b.style.overflow = "hidden";
    const r = b.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2.2;
    const dot = document.createElement("span");
    dot.className = "p07-ripple";
    dot.style.cssText = "left:" + (e.clientX - r.left) + "px;top:" + (e.clientY - r.top) + "px;width:" + size + "px;height:" + size + "px;";
    b.appendChild(dot);
    setTimeout(() => dot.remove(), 800);
  }, { passive: true });

  /* ================= soft glow trail (desktop only) ================= */
  function startTrail() {
    if (!finePointer || reduced) return;
    const c = document.createElement("canvas");
    c.id = "p07-trail";
    c.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9990;";
    document.body.appendChild(c);
    const ctx = c.getContext("2d");
    let w = 0, h = 0;
    const resize = () => { const d = Math.min(devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight; c.width = w * d; c.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    resize();
    addEventListener("resize", resize);
    const pts = [];
    let mx = -200, my = -200, lx = -200, ly = -200, moved = 0;
    addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; mx = e.clientX; my = e.clientY; moved = performance.now(); }, { passive: true });
    const LIFE = 650;
    (function frame() {
      const now = performance.now();
      if (now - moved < 900) {
        lx += (mx - lx) * 0.22; ly += (my - ly) * 0.22;
        pts.push({ x: lx, y: ly, t: now });
      }
      while (pts.length && now - pts[0].t > LIFE) pts.shift();
      ctx.clearRect(0, 0, w, h);
      if (pts.length) {
        const cl = document.documentElement.classList;
        const dark = cl.contains("p07-dark") || cl.contains("p07-m3");
        const rgb = dark ? "232,200,150" : "150,112,70";
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i], age = (now - p.t) / LIFE, a = (1 - age) * 0.1, rad = 26 * (1 - age * 0.6) + 6;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
          g.addColorStop(0, "rgba(" + rgb + "," + a + ")");
          g.addColorStop(1, "rgba(" + rgb + ",0)");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 6.283); ctx.fill();
        }
      }
      requestAnimationFrame(frame);
    })();
  }

  /* ================= rename: Outfit Matcher -> Couture ================= */
  const RE_TEST = /outfit\s*matcher/i;
  const RE_ALL = /(?:7\s*I\s*)?outfit\s*matcher/gi;
  function renameCouture() {
    const nodes = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => {
        const p = n.parentElement;
        if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/i.test(p.tagName)) return NodeFilter.FILTER_REJECT;
        return RE_TEST.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((n) => { n.nodeValue = n.nodeValue.replace(RE_ALL, "Couture"); });
    $$("[title], [aria-label], [placeholder]").forEach((el) => {
      ["title", "aria-label", "placeholder"].forEach((a) => {
        const v = el.getAttribute(a);
        if (v && RE_TEST.test(v)) el.setAttribute(a, v.replace(RE_ALL, "Couture"));
      });
    });
    renameCornerButton();
  }

  /* ============ bottom-left floating button -> Couture ============ */
  function relabel(el, label) {
    if ((el.textContent || "").trim().toLowerCase() === label.toLowerCase()) return;
    const texts = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) if (w.currentNode.nodeValue.trim()) texts.push(w.currentNode);
    if (!texts.length) return;
    texts[0].nodeValue = label;
    texts.slice(1).forEach((t) => (t.nodeValue = ""));
    el.title = label;
    el.setAttribute("aria-label", label);
  }
  function renameCornerButton() {
    if (document.body.classList.contains("p07-studio-open")) return;
    const probes = [[30, 30], [48, 44], [70, 36], [44, 64], [90, 44]];
    const seen = new Set();
    probes.forEach(([dx, dy]) => {
      document.elementsFromPoint(dx, innerHeight - dy).forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        if (el.closest("#p07-dock, #p07-visitor-ai-box, #p07-trail, #p07-bag-drawer, #admin-workspace")) return;
        let node = el, fixed = null;
        while (node && node !== document.body) {
          if (getComputedStyle(node).position === "fixed") { fixed = node; break; }
          node = node.parentElement;
        }
        if (!fixed) return;
        const r = fixed.getBoundingClientRect();
        if (r.width > 170 || r.height > 100) return;          // small floating buttons only
        if (fixed.id && /^p07-(search|delivery|theme)/.test(fixed.id)) return;
        relabel(fixed, "Couture");
      });
    });
  }

  /* ================= run ================= */
  function tick() {
    try {
      injectCss();
      mountDock();
      renameCouture();
      scanReveal();
      document.body.classList.toggle("p07-studio-open", studioOpen());
    } catch (e) { console.warn("[p07-polish]", e); }
  }

  function start() {
    injectCss();
    tick();
    startTrail();
    scheduleScan(200);
    new MutationObserver((muts) => {
      const real = muts.some((m) => Array.from(m.addedNodes).some((n) => n.nodeType === 1 && !(n.classList && (n.classList.contains("p07-ripple"))) && n.id !== "p07-trail"));
      if (real) { tick(); scheduleScan(400); }
    }).observe(document.body, { childList: true, subtree: true });
    new MutationObserver(() => scheduleScan(200)).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("click", () => scheduleScan(300), { passive: true });
    setInterval(() => { tick(); if (!document.hidden) fullScan(); }, 4000);
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start) : start();
})();
