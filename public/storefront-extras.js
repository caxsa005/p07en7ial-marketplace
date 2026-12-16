(function () {
  if (window.__p07Extras) return;
  window.__p07Extras = true;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const st = document.createElement("style");
  st.id = "p07-extras-css";
  st.textContent = `
    .garment-card.p07-sold { order: 9; }
    .garment-card.p07-sold .garment-media img { filter: grayscale(0.9) brightness(0.92); opacity: 0.78; transition: filter 0.4s ease; }
    .garment-card.p07-sold .acquire-btn { opacity: 0.55; cursor: not-allowed; }
    .scarcity-badge.p07-b-last { letter-spacing: 0.16em; font-weight: 700; box-shadow: inset 0 0 0 1px currentColor; }
    .scarcity-badge.p07-b-sold { letter-spacing: 0.16em; font-weight: 700; }`;
  document.head.appendChild(st);

  function badges() {
    $$(".garment-card").forEach((card) => {
      const b = $(".scarcity-badge", card);
      if (!b || b.dataset.p07) return;
      const t = (b.textContent || "").trim();
      if (b.classList.contains("sold-out") || /sold|claimed|allocated/i.test(t)) {
        b.textContent = "Sold";
        b.classList.add("p07-b-sold");
        card.classList.add("p07-sold");
        const btn = $(".acquire-btn[disabled]", card);
        if (btn) btn.textContent = "Sold";
      } else if (/^\s*1\b/.test(t)) {
        b.textContent = "1 of 1";
        b.classList.add("p07-b-last");
        card.classList.add("p07-last");
      }
      b.dataset.p07 = "1";
    });
  }

  function lazy() {
    $$(".garment-card img").forEach((img, i) => {
      if (img.dataset.p07L) return;
      img.dataset.p07L = "1";
      if (!img.hasAttribute("loading")) img.setAttribute("loading", i < 4 ? "eager" : "lazy");
      if (!img.hasAttribute("decoding")) img.setAttribute("decoding", "async");
    });
  }


  /* ---- share links and ?piece= deep links ---- */
  const css2 = document.createElement("style");
  css2.textContent = ".p07-share-btn{display:inline-block;margin-top:10px;font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;opacity:.7;cursor:pointer;text-decoration:underline;text-underline-offset:3px;color:inherit}.p07-share-btn:hover{opacity:1}.garment-card.p07-spot{box-shadow:0 0 0 2px currentColor,0 18px 40px rgba(0,0,0,.18)!important;transition:box-shadow .4s}#p07-toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:10060;padding:10px 18px;border-radius:999px;background:#321E14;color:#EFE8E0;font:700 11px system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase}";
  document.head.appendChild(css2);
  function pieceIdOf(card) {
    const b = $(".acquire-btn", card);
    const m = b && (b.getAttribute("onclick") || "").match(/openReserveModal\('([^']+)'\)/);
    return m ? m[1] : "";
  }
  function toast(msg) {
    const old = document.getElementById("p07-toast"); if (old) old.remove();
    const t = document.createElement("div"); t.id = "p07-toast"; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.remove(), 1800);
  }
  function shareLinks() {
    $$(".garment-card").forEach((card) => {
      if (card.dataset.p07Share) return;
      const id = pieceIdOf(card), body = $(".garment-body", card);
      if (!id || !body) return;
      card.dataset.p07Share = "1";
      const a = document.createElement("a");
      a.href = "#"; a.className = "p07-share-btn"; a.textContent = "Share";
      a.onclick = async (e) => {
        e.preventDefault(); e.stopPropagation();
        const url = location.origin + "/?piece=" + encodeURIComponent(id);
        const title = (($(".garment-title", card) || {}).textContent || "P07EN7IAL").trim();
        try { if (navigator.share) { await navigator.share({ title, url }); return; } } catch (err) { if (err && err.name === "AbortError") return; }
        try { await navigator.clipboard.writeText(url); toast("Link copied"); } catch (err) { window.prompt("Copy this link:", url); }
      };
      body.appendChild(a);
    });
  }
  let deepDone = false;
  setTimeout(() => { deepDone = true; }, 15000);
  function openDeepLink() {
    if (deepDone) return;
    const id = new URLSearchParams(location.search).get("piece");
    if (!id) { deepDone = true; return; }
    const card = $$(".garment-card").find((c) => pieceIdOf(c) === id);
    if (!card) return;
    deepDone = true;
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.classList.add("p07-spot");
    setTimeout(() => card.classList.remove("p07-spot"), 2600);
  }

  let q = false;
  const run = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; try { badges(); lazy(); shareLinks(); openDeepLink(); } catch (e) {} }); };
  const start = () => { run(); new MutationObserver(run).observe(document.body, { childList: true, subtree: true }); };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start) : start();
})();
