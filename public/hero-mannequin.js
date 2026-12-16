(function () {
  if (window.__p07Hero) return;
  window.__p07Hero = true;

  const SRC = "/assets/hero-mannequin.jpeg";
  // Tweak these numbers (or open the site with ?tune=1, adjust, then copy the numbers here)
  const DEFAULTS = { yaw: 22, pitch: 9, smooth: 0.09, zoom: 1.0, cropRight: 0.59, offX: 0, offY: 0, cutout: true };
  const CFG = Object.assign({}, DEFAULTS);
  try { Object.assign(CFG, JSON.parse(localStorage.getItem("p07_hero_cfg") || "{}")); } catch (e) {}

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, r) => (r || document).querySelector(s);
  const clamp = (v) => Math.max(-1, Math.min(1, v));

  const CSS = `
    .hero-stage { position: relative; }
    .hero-stage > .zoom-node { position: relative; z-index: 2; }
    #p07-vitrine { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
      pointer-events: none; perspective: 1250px; z-index: 0; opacity: 0; transition: opacity 1.2s ease; }
    #p07-vitrine.p07-ready { opacity: 1; }
    .p07-v-card { position: relative; width: clamp(240px, 24vw, 360px); height: clamp(420px, 70vh, 640px);
      border-radius: 30px; overflow: hidden; transform-style: preserve-3d; will-change: transform;
      background: linear-gradient(180deg, rgba(232,223,210,0.55), rgba(221,210,194,0.32) 55%, rgba(238,231,220,0.6));
      border: 1px solid rgba(255,255,255,0.55);
      box-shadow: 0 30px 70px rgba(43,26,18,0.10), inset 0 1px 0 rgba(255,255,255,0.6); }
    html.p07-dark .p07-v-card, html.p07-m3 .p07-v-card {
      background: linear-gradient(180deg, rgba(60,44,34,0.55), rgba(30,22,17,0.35) 55%, rgba(50,38,30,0.6));
      border-color: rgba(255,255,255,0.12); box-shadow: 0 30px 70px rgba(0,0,0,0.35); }
    .p07-v-rig { position: absolute; inset: -3%; display: flex; align-items: center; justify-content: center;
      transform-style: preserve-3d; will-change: transform; }
    .p07-v-canvas { height: 100%; width: auto; max-width: none;
      -webkit-mask-image: radial-gradient(ellipse 70% 88% at 50% 50%, #000 70%, transparent 100%);
      mask-image: radial-gradient(ellipse 70% 88% at 50% 50%, #000 70%, transparent 100%); }
    .p07-v-sheen { position: absolute; inset: 0; pointer-events: none; mix-blend-mode: soft-light; }
    @media (max-width: 640px) { .p07-v-card { width: min(78vw, 300px); height: min(62vh, 520px); } }`;

  let srcImg = null, canvas, card, rig, sheen, wrap;
  let tx = 0, ty = 0, cx = 0, cy = 0, visible = true;

  // remove the plain studio backdrop by flood-filling from the photo's edges
  function removeBackdrop(ctx, w, h) {
    let fr;
    try { fr = ctx.getImageData(0, 0, w, h); } catch (e) { return 0.5; }
    const d = fr.data, n = w * h;
    let r = 0, g = 0, b = 0, c = 0;
    for (let y = 0; y < Math.min(6, h); y++) for (let x = 0; x < w; x += 3) { const i = (y * w + x) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; c++; }
    r /= c; g /= c; b /= c;
    const match = (i) => {
      const pr = d[i], pg = d[i + 1], pb = d[i + 2];
      return (Math.max(pr, pg, pb) - Math.min(pr, pg, pb)) < 30 && (Math.abs(pr - r) + Math.abs(pg - g) + Math.abs(pb - b)) < 96;
    };
    const seen = new Uint8Array(n);
    const stack = new Int32Array(n);
    let sp = 0, removed = 0;
    const seed = (x, y) => { const p = y * w + x; if (!seen[p] && match(p * 4)) { seen[p] = 1; stack[sp++] = p; } };
    for (let x = 0; x < w; x++) { seed(x, 0); seed(x, h - 1); }
    for (let y = 0; y < h; y++) { seed(0, y); seed(w - 1, y); }
    while (sp) {
      const p = stack[--sp];
      const x = p % w, y = (p / w) | 0;
      removed++;
      if (x > 0) seed(x - 1, y);
      if (x < w - 1) seed(x + 1, y);
      if (y > 0) seed(x, y - 1);
      if (y < h - 1) seed(x, y + 1);
    }
    for (let p = 0; p < n; p++) {
      if (seen[p]) { d[p * 4 + 3] = 0; continue; }
      const x = p % w, y = (p / w) | 0;
      if ((x > 0 && seen[p - 1]) || (x < w - 1 && seen[p + 1]) || (y > 0 && seen[p - w]) || (y < h - 1 && seen[p + w])) d[p * 4 + 3] = 140;
    }
    ctx.putImageData(fr, 0, 0);
    return 1 - removed / n;
  }

  function paint() {
    if (!srcImg) return;
    const sw = Math.max(10, Math.floor(srcImg.naturalWidth * CFG.cropRight));
    const sh = srcImg.naturalHeight;
    const sc = Math.min(1, 1100 / sh);
    canvas.width = Math.round(sw * sc);
    canvas.height = Math.round(sh * sc);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const draw = () => { ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(srcImg, 0, 0, sw, sh, 0, 0, canvas.width, canvas.height); };
    draw();
    if (CFG.cutout) {
      const kept = removeBackdrop(ctx, canvas.width, canvas.height);
      if (kept < 0.05 || kept > 0.97) draw(); // cut-out did not work on this photo: show it as is
    }
    canvas.style.transform = "translate(" + CFG.offX + "%," + CFG.offY + "%)";
  }

  function frame(t) {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    if (!finePointer) { tx = Math.sin(t / 2800) * 0.5; ty = Math.cos(t / 3400) * 0.2; }
    cx += (tx - cx) * CFG.smooth;
    cy += (ty - cy) * CFG.smooth;
    rig.style.transform = "translate3d(" + (cx * 14).toFixed(2) + "px," + (cy * 8).toFixed(2) + "px,24px) rotateY(" + (cx * CFG.yaw).toFixed(2) + "deg) rotateX(" + (-cy * CFG.pitch).toFixed(2) + "deg) scale(" + CFG.zoom + ")";
    card.style.transform = "rotateY(" + (cx * CFG.yaw * 0.28).toFixed(2) + "deg) rotateX(" + (-cy * CFG.pitch * 0.28).toFixed(2) + "deg)";
    sheen.style.background = "radial-gradient(circle 240px at " + (50 + cx * 32).toFixed(1) + "% " + (26 + cy * 22).toFixed(1) + "%, rgba(255,250,240,0.7), rgba(255,250,240,0) 72%)";
  }

  function buildTuner() {
    const p = document.createElement("div");
    p.style.cssText = "position:fixed;top:80px;right:14px;z-index:99999;width:260px;padding:12px;border-radius:14px;background:rgba(40,30,24,0.94);color:#f4ece0;font:11px/1.4 system-ui,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,0.35);";
    const rows = [["yaw", "Turn (deg)", 0, 42, 1], ["pitch", "Tilt (deg)", 0, 24, 1], ["smooth", "Smoothness", 2, 25, 0.01], ["zoom", "Zoom", 70, 140, 0.01],
                  ["cropRight", "Crop right edge %", 40, 100, 0.01], ["offX", "Shift left/right %", -40, 40, 1], ["offY", "Shift up/down %", -40, 40, 1]];
    let html = '<strong style="letter-spacing:.1em">HERO TUNER</strong>';
    rows.forEach(([k, label, mn, mx, sc]) => {
      html += '<div style="margin-top:8px"><div style="display:flex;justify-content:space-between"><span>' + label + '</span><span id="p07t-v-' + k + '"></span></div>' +
              '<input data-k="' + k + '" data-sc="' + sc + '" type="range" min="' + mn + '" max="' + mx + '" step="1" style="width:100%" /></div>';
    });
    html += '<label style="display:block;margin-top:8px"><input id="p07t-cut" type="checkbox" /> Remove photo backdrop</label>' +
            '<textarea id="p07t-out" readonly style="width:100%;height:58px;margin-top:8px;font:10px monospace"></textarea>' +
            '<div style="display:flex;gap:8px;margin-top:8px"><button id="p07t-save" type="button" style="flex:1;padding:6px;border-radius:999px;border:0;cursor:pointer">Save here</button><button id="p07t-reset" type="button" style="flex:1;padding:6px;border-radius:999px;border:0;cursor:pointer">Reset</button></div>' +
            '<div style="margin-top:6px;opacity:.75">Saved only on this device. To make it permanent, copy the box above into DEFAULTS in hero-mannequin.js.</div>';
    p.innerHTML = html;
    document.body.appendChild(p);
    const out = p.querySelector("#p07t-out");
    let timer = null;
    const sync = () => {
      rows.forEach(([k, , , , sc]) => {
        p.querySelector('[data-k="' + k + '"]').value = Math.round(CFG[k] / sc);
        p.querySelector("#p07t-v-" + k).textContent = (CFG[k]).toFixed ? Number(CFG[k]).toFixed(sc < 1 ? 2 : 0) : CFG[k];
      });
      p.querySelector("#p07t-cut").checked = !!CFG.cutout;
      out.value = "const DEFAULTS = " + JSON.stringify(CFG) + ";";
    };
    p.querySelectorAll("input[type=range]").forEach((el) => el.addEventListener("input", () => {
      CFG[el.dataset.k] = Number(el.value) * Number(el.dataset.sc);
      sync();
      if (el.dataset.k === "cropRight" || el.dataset.k === "offX" || el.dataset.k === "offY") { clearTimeout(timer); timer = setTimeout(paint, 200); }
    }));
    p.querySelector("#p07t-cut").addEventListener("change", (e) => { CFG.cutout = e.target.checked; sync(); paint(); });
    p.querySelector("#p07t-save").onclick = () => { try { localStorage.setItem("p07_hero_cfg", JSON.stringify(CFG)); } catch (e) {} };
    p.querySelector("#p07t-reset").onclick = () => { try { localStorage.removeItem("p07_hero_cfg"); } catch (e) {} Object.assign(CFG, DEFAULTS); sync(); paint(); };
    sync();
  }

  function mount() {
    const stage = $(".hero-stage");
    if (!stage) return false;
    if ($("#p07-vitrine")) return true;
    if (!document.getElementById("p07-hero-css")) { const st = document.createElement("style"); st.id = "p07-hero-css"; st.textContent = CSS; document.head.appendChild(st); }
    wrap = document.createElement("div");
    wrap.id = "p07-vitrine";
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML = '<div class="p07-v-card"><div class="p07-v-rig"><canvas class="p07-v-canvas"></canvas></div><div class="p07-v-sheen"></div></div>';
    stage.insertBefore(wrap, stage.firstChild);
    card = $(".p07-v-card", wrap); rig = $(".p07-v-rig", wrap); canvas = $(".p07-v-canvas", wrap); sheen = $(".p07-v-sheen", wrap);

    const img = new Image();
    img.decoding = "async";
    img.onload = () => { srcImg = img; paint(); wrap.classList.add("p07-ready"); };
    img.onerror = () => { wrap.remove(); console.warn("[p07-hero] Could not load " + SRC + ". Put your mannequin photo at public/assets/hero-mannequin.jpeg"); };
    img.src = SRC;

    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(stage);
    if (finePointer && !reduced) {
      addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch") return;
        const r = card.getBoundingClientRect();
        tx = clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth * 0.45));
        ty = clamp((e.clientY - (r.top + r.height * 0.32)) / (innerHeight * 0.45));
      }, { passive: true });
      document.addEventListener("mouseleave", () => { tx = 0; ty = 0; });
    }
    if (!reduced) requestAnimationFrame(frame);
    if (/[?&]tune=1/.test(location.search)) buildTuner();
    return true;
  }

  let tries = 0;
  const wait = setInterval(() => { if (mount() || ++tries > 40) clearInterval(wait); }, 250);
})();
