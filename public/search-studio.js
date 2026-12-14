(function () {
  const SECRET_CODES = new Set(["p07studio", "/studio", "studio07"]);
  let catalogProducts = [];

  function injectSearchStyles() {
    if (document.getElementById("p07-search-styles")) return;
    const style = document.createElement("style");
    style.id = "p07-search-styles";
    style.textContent = `
      #p07-search-bar-wrap {
        padding: 10px 18px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        background: #E2D7C5 !important;
        border-bottom: 1px solid #C6B69E !important;
        font-family: system-ui, -apple-system, sans-serif;
        position: relative;
        z-index: 998;
      }
      #p07-search-box {
        display: flex;
        align-items: center;
        gap: 8px;
        width: min(620px, 100%);
        padding: 7px 14px;
        border-radius: 999px;
        background: #D7C9B3 !important;
        border: 1px solid #B7A489 !important;
        color: #321E14 !important;
      }
      #p07-search-input {
        flex: 1;
        background: transparent !important;
        border: none !important;
        outline: none !important;
        font-size: 13px;
        color: #321E14 !important;
      }
      #p07-search-input::placeholder {
        color: #6B5344 !important;
      }
      #p07-search-count {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        opacity: 0.78;
        white-space: nowrap;
      }
      #p07-search-clear {
        display: none;
        background: #321E14 !important;
        color: #EFE8E0 !important;
        border: none !important;
        border-radius: 999px !important;
        width: 22px;
        height: 22px;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        align-items: center;
        justify-content: center;
        padding: 0;
      }
      #p07-search-empty {
        display: none;
        text-align: center;
        padding: 36px 16px;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 14px;
      }

      html.p07-dark #p07-search-bar-wrap {
        background: #1A0F0A !important;
        border-bottom: 1px solid #3D271C !important;
      }
      html.p07-dark #p07-search-box {
        background: #28170F !important;
        border: 1px solid #593A2A !important;
        color: #EFE8E0 !important;
      }
      html.p07-dark #p07-search-input {
        color: #EFE8E0 !important;
      }
      html.p07-dark #p07-search-input::placeholder {
        color: #A89486 !important;
      }
      html.p07-dark #p07-search-clear {
        background: #593A2A !important;
        color: #EFE8E0 !important;
      }

      html.p07-m3 #p07-search-bar-wrap {
        background: #141414 !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.16) !important;
      }
      html.p07-m3 #p07-search-box {
        background: #1F1F1F !important;
        border: 1px solid rgba(255, 255, 255, 0.26) !important;
        color: #E8E3DE !important;
      }
      html.p07-m3 #p07-search-input {
        color: #F2EEE9 !important;
      }
      html.p07-m3 #p07-search-input::placeholder {
        color: #9E9994 !important;
      }
      html.p07-m3 #p07-search-clear {
        background: #333333 !important;
        color: #F2EEE9 !important;
      }
    `;
    document.head.appendChild(style);
  }

  function findProductCards() {
    const cards = new Set();
    const buttons = document.querySelectorAll("button");
    for (let i = 0; i < buttons.length; i++) {
      const btn = buttons[i];
      if (
        btn.closest("#p07-bag-drawer") ||
        btn.closest("#p07-visitor-ai-box") ||
        btn.closest("#p07-search-bar-wrap") ||
        btn.closest("#p07-delivery-bar")
      ) {
        continue;
      }
      const t = (btn.textContent || "").trim().toLowerCase();
      if (t.includes("summon") || t.includes("reserve") || t.includes("inquire") || t.includes("acquire")) {
        let card = btn.parentElement;
        while (card && card !== document.body) {
          const hasImg = card.querySelector("img");
          const siblingCards = card.parentElement ? card.parentElement.children.length : 0;
          if (hasImg && siblingCards >= 1 && card.tagName !== "SECTION" && card.tagName !== "MAIN") {
            cards.add(card);
            break;
          }
          card = card.parentElement;
        }
      }
    }
    return Array.from(cards);
  }

  function buildSearchIndexForCard(card) {
    const domText = (card.textContent || "").toLowerCase();
    const matchedProduct = catalogProducts.find(
      (p) => p.title && domText.includes(p.title.toLowerCase())
    );
    if (!matchedProduct) return domText;

    const colorsText = (matchedProduct.colors || []).map((c) => c.name || "").join(" ");
    const sizesText = (matchedProduct.sizes || []).join(" ");
    return `${domText} ${matchedProduct.title} ${matchedProduct.category || ""} ${matchedProduct.description || ""} ${colorsText} ${sizesText} ${matchedProduct.price || ""}`.toLowerCase();
  }

  function setCountLabel(text) {
    const countEl = document.getElementById("p07-search-count");
    if (countEl && countEl.textContent !== text) {
      countEl.textContent = text;
    }
  }

  function filterCatalog(rawQuery) {
    const query = rawQuery.trim().toLowerCase();
    const clearBtn = document.getElementById("p07-search-clear");
    const emptyEl = document.getElementById("p07-search-empty");

    const nextClearDisplay = query ? "inline-flex" : "none";
    if (clearBtn && clearBtn.style.display !== nextClearDisplay) {
      clearBtn.style.display = nextClearDisplay;
    }

    const cards = findProductCards();
    if (!cards.length) {
      setCountLabel("");
      return;
    }

    if (!query) {
      cards.forEach((c) => {
        const targetDisplay = "p07OrigDisplay" in c.dataset ? c.dataset.p07OrigDisplay : "";
        if (c.style.display !== targetDisplay) {
          c.style.display = targetDisplay;
        }
      });
      setCountLabel(`${cards.length} ${cards.length === 1 ? "piece" : "pieces"}`);
      if (emptyEl && emptyEl.style.display !== "none") emptyEl.style.display = "none";
      return;
    }

    const terms = query.split(/\s+/).filter(Boolean);
    let visibleCount = 0;

    cards.forEach((card) => {
      if (!("p07OrigDisplay" in card.dataset)) {
        card.dataset.p07OrigDisplay = card.style.display || "";
      }
      const haystack = buildSearchIndexForCard(card);
      const isMatch = terms.every((term) => haystack.includes(term));
      const nextDisplay = isMatch ? card.dataset.p07OrigDisplay : "none";
      if (card.style.display !== nextDisplay) {
        card.style.display = nextDisplay;
      }
      if (isMatch) visibleCount++;
    });

    setCountLabel(`${visibleCount} ${visibleCount === 1 ? "piece" : "pieces"}`);

    if (emptyEl) {
      if (visibleCount === 0) {
        const gridParent = cards[0].parentElement;
        if (gridParent && emptyEl.parentElement !== gridParent.parentElement) {
          gridParent.insertAdjacentElement("afterend", emptyEl);
        }
        emptyEl.style.display = "block";
        emptyEl.innerHTML = `No pieces match "<strong>${rawQuery.replace(/</g, "&lt;")}</strong>". <button id="p07-search-reset-link" type="button" style="margin-left:8px;padding:5px 12px;border-radius:999px;font-size:11px;font-weight:700;text-transform:uppercase;cursor:pointer;">Show All</button>`;
        const resetBtn = document.getElementById("p07-search-reset-link");
        if (resetBtn) {
          resetBtn.onclick = () => {
            const inp = document.getElementById("p07-search-input");
            if (inp) inp.value = "";
            filterCatalog("");
          };
        }
      } else if (emptyEl.style.display !== "none") {
        emptyEl.style.display = "none";
      }
    }
  }

  function ensureSearchBarMounted() {
    let wrap = document.getElementById("p07-search-bar-wrap");
    if (!wrap) return;
    if (!document.body.contains(wrap)) {
      const deliveryBar = document.getElementById("p07-delivery-bar");
      deliveryBar ? deliveryBar.insertAdjacentElement("afterend", wrap) : document.body.prepend(wrap);
    }
    const studioOpen = window.P07IsStudioUnlocked ? window.P07IsStudioUnlocked() : false;
    wrap.style.setProperty("display", studioOpen ? "none" : "flex", "important");
  }

  async function initSearchTab() {
    if (document.getElementById("p07-search-bar-wrap")) return;
    injectSearchStyles();

    const wrap = document.createElement("div");
    wrap.id = "p07-search-bar-wrap";
    wrap.style.setProperty("display", "flex", "important");
    wrap.innerHTML = `
      <div id="p07-search-box" role="search">
        <span style="font-size:13px;opacity:0.75;">🔍</span>
        <input id="p07-search-input" type="search" autocomplete="off" spellcheck="false" placeholder="Search pieces, categories, colors..." aria-label="Search pieces" />
        <span id="p07-search-count"></span>
        <button id="p07-search-clear" type="button" title="Clear search">✕</button>
      </div>
    `;

    const emptyNotice = document.createElement("div");
    emptyNotice.id = "p07-search-empty";
    document.body.appendChild(emptyNotice);

    const deliveryBar = document.getElementById("p07-delivery-bar");
    if (deliveryBar) {
      deliveryBar.insertAdjacentElement("afterend", wrap);
    } else {
      document.body.prepend(wrap);
    }

    const inputEl = document.getElementById("p07-search-input");
    const clearBtn = document.getElementById("p07-search-clear");

    function triggerStudioIfSecret(val) {
      const normalized = val.trim().toLowerCase();
      if (SECRET_CODES.has(normalized)) {
        inputEl.value = "";
        filterCatalog("");
        if (window.P07OpenHiddenStudio) {
          window.P07OpenHiddenStudio();
        }
        return true;
      }
      return false;
    }

    inputEl.addEventListener("input", () => {
      if (triggerStudioIfSecret(inputEl.value)) return;
      filterCatalog(inputEl.value);
    });

    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (triggerStudioIfSecret(inputEl.value)) return;
        filterCatalog(inputEl.value);
      } else if (e.key === "Escape") {
        inputEl.value = "";
        filterCatalog("");
      }
    });

    clearBtn.addEventListener("click", () => {
      inputEl.value = "";
      filterCatalog("");
      inputEl.focus();
    });

    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (res.ok) {
        const state = await res.json();
        catalogProducts = state.products || [];
      }
    } catch (e) {}

    filterCatalog("");
    ensureSearchBarMounted();

    let scheduled = false;
    new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        ensureSearchBarMounted();
        if (!inputEl.value.trim()) {
          const cards = findProductCards();
          if (cards.length) {
            setCountLabel(`${cards.length} ${cards.length === 1 ? "piece" : "pieces"}`);
          }
        }
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  document.readyState === "loading"
    ? document.addEventListener("DOMContentLoaded", initSearchTab)
    : initSearchTab();
})();
