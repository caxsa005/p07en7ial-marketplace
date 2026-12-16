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

  let q = false;
  const run = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; try { badges(); lazy(); } catch (e) {} }); };
  const start = () => { run(); new MutationObserver(run).observe(document.body, { childList: true, subtree: true }); };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start) : start();
})();
