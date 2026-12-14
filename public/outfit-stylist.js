(function () {
  function hexToHsl(hex) {
    if (!hex) return { h: 35, s: 25, l: 75, neutral: true };
    let clean = hex.replace('#', '').trim();
    if (clean.length === 3) clean = clean.split('').map(c => c + c).join('');
    const num = parseInt(clean, 16);
    if (isNaN(num)) return { h: 35, s: 25, l: 75, neutral: true };

    const r = ((num >> 16) & 255) / 255;
    const g = ((num >> 8) & 255) / 255;
    const b = (num & 255) / 255;

    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h *= 60;
    }
    const neutral = s < 0.18 || l < 0.15 || l > 0.90;
    return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100), neutral };
  }

  function scoreColorHarmony(colorsA = [], colorsB = []) {
    if (!colorsA.length || !colorsB.length) return { score: 88, bestPair: ['Signature', 'Signature'] };
    let best = { score: 75, bestPair: [colorsA[0].name, colorsB[0].name] };

    for (const c1 of colorsA) {
      for (const c2 of colorsB) {
        const hsl1 = hexToHsl(c1.hex);
        const hsl2 = hexToHsl(c2.hex);
        const diff = Math.abs(hsl1.h - hsl2.h);
        const hueDist = Math.min(diff, 360 - diff);

        let score = 76;
        if (hsl1.neutral || hsl2.neutral) score = 95;
        else if (hueDist <= 18) score = 97;
        else if (hueDist <= 45) score = 93;
        else if (hueDist >= 150 && hueDist <= 210) score = 91;

        if (score > best.score) best = { score, bestPair: [c1.name, c2.name] };
      }
    }
    return best;
  }

  async function getLiveCatalog() {
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.products)) return data;
      }
    } catch (e) {}
    try {
      const local = JSON.parse(localStorage.getItem('p07_marketplace_state'));
      if (local && Array.isArray(local.products)) return local;
    } catch (e) {}
    return {
      settings: { currency: 'KES', conciergeName: 'PETER PASCAL', conciergePhone: '0798312736' },
      products: []
    };
  }

  function parseFeeNumber(feeStr) {
    if (!feeStr) return 0;
    const digits = String(feeStr).replace(/[^\d]/g, '');
    return digits ? Number(digits) : 0;
  }

  function injectStylistStyles() {
    if (document.getElementById('p07-stylist-styles')) return;
    const style = document.createElement('style');
    style.id = 'p07-stylist-styles';
    style.textContent = `
      #p07-stylist-fab {
        position: fixed;
        bottom: 22px;
        left: 22px;
        z-index: 80;
        width: 52px;
        height: 52px;
        border-radius: 999px;
        background: #3B2314;
        color: #FCFBF8;
        font-family: 'Cormorant Garamond', Georgia, serif;
        font-size: 18px;
        font-weight: 700;
        letter-spacing: 0.04em;
        cursor: pointer;
        box-shadow: 0 12px 28px rgba(59, 35, 20, 0.28);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
      }
      #p07-stylist-fab:hover {
        transform: scale(1.08);
      }
      #p07-stylist-drawer {
        position: fixed;
        inset: 0;
        z-index: 95;
        background: rgba(28, 17, 11, 0.5);
        backdrop-filter: blur(14px);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 16px;
        overflow-y: auto;
      }
      #p07-stylist-drawer.open {
        display: flex;
      }
      .p07-stylist-box {
        width: 100%;
        max-width: 820px;
        max-height: 90vh;
        overflow-y: auto;
        background: #FAF6F0;
        color: #3B2314;
        border-radius: 28px;
        padding: 24px;
        box-shadow: 0 30px 75px rgba(28, 17, 11, 0.3);
      }
      .p07-stylist-controls {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
        gap: 10px;
        margin: 14px 0 18px;
      }
      .p07-st-input {
        width: 100%;
        padding: 10px 14px;
        border-radius: 14px;
        background: #EFE7DA;
        color: #3B2314;
        font-size: 12px;
        font-weight: 600;
      }
      .p07-look-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
        gap: 14px;
        margin-bottom: 18px;
      }
      .p07-look-item {
        background: #FFFFFF;
        border-radius: 20px;
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        box-shadow: 0 10px 24px rgba(59, 35, 20, 0.06);
      }
      .p07-look-item img {
        width: 100%;
        aspect-ratio: 4 / 4;
        object-fit: cover;
        border-radius: 14px;
        background: #EDE1CC;
      }
      .p07-sum-bar {
        background: #EFE7DA;
        border-radius: 20px;
        padding: 16px 20px;
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
      }
      .p07-st-btn {
        padding: 11px 20px;
        border-radius: 999px;
        background: #3B2314;
        color: #FCFBF8;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        cursor: pointer;
      }
      .p07-st-btn-soft {
        padding: 11px 18px;
        border-radius: 999px;
        background: #E2D6C3;
        color: #3B2314;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        cursor: pointer;
      }

      /* Dimmed Dark Brown Theme Overrides */
      html.p07-dark #p07-stylist-fab {
        background: #362318 !important;
        color: #DFD3C3 !important;
      }
      html.p07-dark .p07-stylist-box {
        background: #1C120C !important;
        color: #DFD3C3 !important;
      }
      html.p07-dark .p07-look-item {
        background: #241710 !important;
        color: #DFD3C3 !important;
      }
      html.p07-dark .p07-sum-bar {
        background: #281911 !important;
        color: #DFD3C3 !important;
      }
      html.p07-dark .p07-st-input {
        background: #2E1E15 !important;
        color: #DFD3C3 !important;
      }
      html.p07-dark .p07-st-btn {
        background: #3B2418 !important;
        color: #E6DACB !important;
      }
      html.p07-dark .p07-st-btn-soft {
        background: #2E1E15 !important;
        color: #DFD3C3 !important;
      }
    `;
    document.head.appendChild(style);
  }

  function initOutfitStylist() {
    injectStylistStyles();
    if (document.getElementById('p07-stylist-fab')) return;

    const fab = document.createElement('button');
    fab.id = 'p07-stylist-fab';
    fab.type = 'button';
    fab.textContent = '7i';
    document.body.appendChild(fab);

    const drawer = document.createElement('div');
    drawer.id = 'p07-stylist-drawer';
    drawer.innerHTML = `
      <div class="p07-stylist-box">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-family:'Cormorant Garamond', Georgia, serif; font-size:28px; font-weight:700; letter-spacing:0.06em;">7i</span>
          <div style="display:flex; gap:8px;">
            <button type="button" id="p07-st-shuffle" class="p07-st-btn-soft">↻ Shuffle</button>
            <button type="button" id="p07-st-close" class="p07-st-btn-soft">✕</button>
          </div>
        </div>

        <div class="p07-stylist-controls">
          <select id="p07-st-anchor" class="p07-st-input">
            <option value="AUTO">All Pieces</option>
          </select>
          <select id="p07-st-size" class="p07-st-input">
            <option value="">Any Size</option>
            <option value="S">S</option>
            <option value="M">M</option>
            <option value="L">L</option>
            <option value="XL">XL</option>
            <option value="40">40</option>
            <option value="41">41</option>
            <option value="42">42</option>
            <option value="43">43</option>
          </select>
          <input type="number" id="p07-st-budget" class="p07-st-input" placeholder="Max Budget" />
        </div>

        <div id="p07-st-cards" class="p07-look-grid"></div>

        <div class="p07-sum-bar">
          <div>
            <div id="p07-st-breakdown" style="font-size:12px; opacity:0.8;"></div>
            <div id="p07-st-total" style="font-family:'Cormorant Garamond', Georgia, serif; font-size:26px; font-weight:700;"></div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" id="p07-st-whatsapp" class="p07-st-btn-soft">WhatsApp</button>
            <button type="button" id="p07-st-reserve-all" class="p07-st-btn">Reserve Look</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(drawer);

    let catalogCache = [];
    let settingsCache = { currency: 'KES', conciergeName: 'PETER PASCAL', conciergePhone: '0798312736' };
    let currentOutfit = [];
    let shuffleOffset = 0;

    function buildCuratedLook() {
      const anchorId = document.getElementById('p07-st-anchor').value;
      const sizeFilter = document.getElementById('p07-st-size').value.trim().toUpperCase();
      const maxBudget = Number(document.getElementById('p07-st-budget').value) || Infinity;

      const inStock = catalogCache.filter(p => p.active !== false && Number(p.piecesAvailable) > 0);
      if (!inStock.length) {
        currentOutfit = [];
        renderOutfit(null);
        return;
      }

      const matchesSize = (p) => {
        if (!sizeFilter) return true;
        const sizes = (p.sizes || []).map(s => String(s).toUpperCase());
        return !sizes.length || sizes.includes(sizeFilter) || sizes.includes('ONE SIZE');
      };

      let pool = inStock.filter(matchesSize);
      if (!pool.length) pool = inStock;

      let anchor = pool.find(p => p.id === anchorId) || pool[shuffleOffset % pool.length];

      const candidates = pool
        .filter(p => p.id !== anchor.id)
        .map(item => {
          const harmony = scoreColorHarmony(anchor.colors, item.colors);
          const diffCatBonus = item.category !== anchor.category ? 12 : -15;
          return {
            item,
            harmony,
            rank: harmony.score + diffCatBonus + ((shuffleOffset * 7) % 9)
          };
        })
        .sort((a, b) => b.rank - a.rank);

      const chosen = [{ item: anchor, harmony: { score: 98, bestPair: [anchor.colors?.[0]?.name || 'Signature'] } }];
      const usedCategories = new Set([anchor.category]);
      let runningSum = Number(anchor.price) || 0;

      for (const cand of candidates) {
        if (chosen.length >= 3) break;
        const price = Number(cand.item.price) || 0;
        if (runningSum + price > maxBudget) continue;
        if (!usedCategories.has(cand.item.category) || candidates.length < 3) {
          chosen.push(cand);
          usedCategories.add(cand.item.category);
          runningSum += price;
        }
      }

      currentOutfit = chosen;
      renderOutfit(chosen);
    }

    function renderOutfit(chosen) {
      const cardsEl = document.getElementById('p07-st-cards');
      const breakdownEl = document.getElementById('p07-st-breakdown');
      const totalEl = document.getElementById('p07-st-total');
      const currency = settingsCache.currency || 'KES';

      if (!chosen || !chosen.length) {
        cardsEl.innerHTML = `<p style="opacity:0.75; font-size:13px;">No matching pieces in stock.</p>`;
        breakdownEl.textContent = '';
        totalEl.textContent = `${currency} 0`;
        return;
      }

      cardsEl.innerHTML = chosen.map((entry) => {
        const p = entry.item;
        const colorPair = entry.harmony.bestPair?.[1] || entry.harmony.bestPair?.[0] || (p.colors?.[0]?.name || '');
        return `
          <div class="p07-look-item">
            <img src="${p.image}" alt="${p.title}" />
            <div style="font-family:'Cormorant Garamond', Georgia, serif; font-size:19px; font-weight:600; line-height:1.15;">
              ${p.title}
            </div>
            <div style="font-size:11px; opacity:0.75;">
              ${colorPair ? colorPair + ' • ' : ''}${p.piecesAvailable} left
            </div>
            <div style="font-family:'Cormorant Garamond', Georgia, serif; font-size:18px; font-weight:700; margin-top:auto;">
              ${currency} ${Number(p.price).toLocaleString()}
            </div>
          </div>
        `;
      }).join('');

      const itemsSubtotal = chosen.reduce((sum, c) => sum + (Number(c.item.price) || 0), 0);
      const deliveryInfo = window.P07Delivery || {};
      const deliveryFee = deliveryInfo.deliverable ? parseFeeNumber(deliveryInfo.fee) : 0;
      const grandTotal = itemsSubtotal + deliveryFee;

      breakdownEl.textContent = `${currency} ${itemsSubtotal.toLocaleString()} + ${currency} ${deliveryFee.toLocaleString()} delivery`;
      totalEl.textContent = `${currency} ${grandTotal.toLocaleString()}`;
    }

    async function openStylist() {
      const state = await getLiveCatalog();
      catalogCache = state.products || [];
      settingsCache = state.settings || settingsCache;

      const anchorSel = document.getElementById('p07-st-anchor');
      const prevVal = anchorSel.value;
      anchorSel.innerHTML = `<option value="AUTO">All Pieces</option>` +
        catalogCache
          .filter(p => p.active !== false && Number(p.piecesAvailable) > 0)
          .map(p => `<option value="${p.id}">${p.title}</option>`)
          .join('');
      if ([...anchorSel.options].some(o => o.value === prevVal)) anchorSel.value = prevVal;

      buildCuratedLook();
      drawer.classList.add('open');
    }

    fab.addEventListener('click', openStylist);
    document.getElementById('p07-st-close').addEventListener('click', () => drawer.classList.remove('open'));
    document.getElementById('p07-st-shuffle').addEventListener('click', () => {
      shuffleOffset += 1;
      buildCuratedLook();
    });
    ['p07-st-anchor', 'p07-st-size', 'p07-st-budget'].forEach(id => {
      document.getElementById(id).addEventListener('change', buildCuratedLook);
    });

    document.getElementById('p07-st-reserve-all').addEventListener('click', async () => {
      if (!currentOutfit.length) return;
      if (window.P07Delivery && window.P07Delivery.deliverable === false) {
        alert(`Delivery unavailable for "${window.P07Delivery.locationText}".`);
        return;
      }

      const clientName = prompt('Full Name:');
      if (!clientName) return;
      const clientPhone = prompt('Phone / WhatsApp:');
      if (!clientPhone) return;

      const sizePref = document.getElementById('p07-st-size').value || 'Standard';

      for (const entry of currentOutfit) {
        const p = entry.item;
        const colorName = entry.harmony.bestPair?.[1] || entry.harmony.bestPair?.[0] || (p.colors?.[0]?.name || 'Signature');
        try {
          await fetch('/api/reservations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              productId: p.id,
              productTitle: `[7i] ${p.title}`,
              color: colorName,
              size: sizePref,
              clientName,
              clientPhone
            })
          });
        } catch (e) {}
      }

      drawer.classList.remove('open');
      alert(`Reserved for ${clientName}.`);
    });

    document.getElementById('p07-st-whatsapp').addEventListener('click', () => {
      if (!currentOutfit.length) return;
      const currency = settingsCache.currency || 'KES';
      const itemsSubtotal = currentOutfit.reduce((sum, c) => sum + (Number(c.item.price) || 0), 0);
      const deliveryInfo = window.P07Delivery || {};
      const deliveryFee = deliveryInfo.deliverable ? parseFeeNumber(deliveryInfo.fee) : 0;
      const grandTotal = itemsSubtotal + deliveryFee;

      const lines = currentOutfit.map((c, i) => `${i + 1}. ${c.item.title} — ${currency} ${Number(c.item.price).toLocaleString()}`);
      const msg = [
        `P07EN7IAL 7i Look:`,
        ...lines,
        `Delivery: ${currency} ${deliveryFee.toLocaleString()}`,
        `Total: ${currency} ${grandTotal.toLocaleString()}`
      ].join('\n');

      let phone = String(settingsCache.conciergePhone || '0798312736').replace(/[^\d]/g, '');
      if (phone.startsWith('0')) phone = '254' + phone.slice(1);
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initOutfitStylist);
  } else {
    initOutfitStylist();
  }
})();
