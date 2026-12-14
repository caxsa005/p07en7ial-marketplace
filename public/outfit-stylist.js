(function () {
  // 1. Color Theory & HSL Harmony Engine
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
    if (!colorsA.length || !colorsB.length) return { score: 85, label: 'Signature Neutral Balance', bestPair: ['Signature', 'Signature'] };
    let best = { score: 70, label: 'Editorial Contrast', bestPair: [colorsA[0].name, colorsB[0].name] };

    for (const c1 of colorsA) {
      for (const c2 of colorsB) {
        const hsl1 = hexToHsl(c1.hex);
        const hsl2 = hexToHsl(c2.hex);
        const diff = Math.abs(hsl1.h - hsl2.h);
        const hueDist = Math.min(diff, 360 - diff);

        let score = 74;
        let label = 'Curated Tonal Pairing';

        if (hsl1.neutral || hsl2.neutral) {
          score = 95;
          label = 'Neutral Anchor Harmony';
        } else if (hueDist <= 18) {
          score = 97;
          label = 'Monochromatic Luxury';
        } else if (hueDist <= 45) {
          score = 93;
          label = 'Warm Analogous Blend';
        } else if (hueDist >= 150 && hueDist <= 210) {
          score = 91;
          label = 'Complementary Statement';
        } else if (hueDist >= 110 && hueDist <= 135) {
          score = 88;
          label = 'Triadic Atelier Balance';
        }

        if (score > best.score) {
          best = { score, label, bestPair: [c1.name, c2.name] };
        }
      }
    }
    return best;
  }

  // 2. Live Database Reader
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

  // 3. Inject Styles (Supports Light Sand & Dimmed Dark Brown Themes)
  function injectStylistStyles() {
    if (document.getElementById('p07-stylist-styles')) return;
    const style = document.createElement('style');
    style.id = 'p07-stylist-styles';
    style.textContent = `
      #p07-stylist-fab {
        position: fixed;
        bottom: 24px;
        left: 24px;
        z-index: 65;
        padding: 13px 22px;
        border-radius: 999px;
        background: #3B2314;
        color: #FCFBF8;
        font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.18em;
        text-transform: uppercase;
        cursor: pointer;
        box-shadow: 0 14px 34px rgba(59, 35, 20, 0.28);
        display: inline-flex;
        align-items: center;
        gap: 9px;
        transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
      }
      #p07-stylist-fab:hover {
        transform: translateY(-2px) scale(1.04);
      }
      #p07-stylist-drawer {
        position: fixed;
        inset: 0;
        z-index: 95;
        background: rgba(28, 17, 11, 0.55);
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
        max-width: 960px;
        max-height: 92vh;
        overflow-y: auto;
        background: #FAF6F0;
        color: #3B2314;
        border-radius: 30px;
        padding: 28px;
        box-shadow: 0 35px 85px rgba(28, 17, 11, 0.35);
      }
      .p07-stylist-controls {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 12px;
        margin: 18px 0 22px;
      }
      .p07-st-field label {
        display: block;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        opacity: 0.75;
        margin-bottom: 6px;
      }
      .p07-st-input {
        width: 100%;
        padding: 11px 14px;
        border-radius: 14px;
        background: #EFE7DA;
        color: #3B2314;
        font-size: 13px;
        font-weight: 600;
      }
      .p07-look-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
        gap: 16px;
        margin-bottom: 20px;
      }
      .p07-look-item {
        background: #FFFFFF;
        border-radius: 22px;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        box-shadow: 0 12px 28px rgba(59, 35, 20, 0.07);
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
        border-radius: 22px;
        padding: 20px 24px;
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
      }
      .p07-st-btn {
        padding: 12px 22px;
        border-radius: 999px;
        background: #3B2314;
        color: #FCFBF8;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        cursor: pointer;
      }
      .p07-st-btn-soft {
        padding: 12px 20px;
        border-radius: 999px;
        background: #E2D6C3;
        color: #3B2314;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.14em;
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

  // 4. Build UI & Matching Engine
  function initOutfitStylist() {
    injectStylistStyles();
    if (document.getElementById('p07-stylist-fab')) return;

    const fab = document.createElement('button');
    fab.id = 'p07-stylist-fab';
    fab.type = 'button';
    fab.innerHTML = `<span>✦ 7i Outfit Matcher</span>`;
    document.body.appendChild(fab);

    const drawer = document.createElement('div');
    drawer.id = 'p07-stylist-drawer';
    drawer.innerHTML = `
      <div class="p07-stylist-box">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap;">
          <div>
            <div style="font-size:10px; font-weight:700; letter-spacing:0.24em; text-transform:uppercase; opacity:0.75;">
              P07EN7IAL • 7i PRIVATE ATELIER INTELLIGENCE
            </div>
            <h2 style="font-family:'Cormorant Garamond', Georgia, serif; font-size:32px; font-weight:600; margin:4px 0;">
              7i — Bespoke Outfit Matcher &amp; Look Calculator
            </h2>
          </div>
          <button type="button" id="p07-st-close" class="p07-st-btn-soft">Close</button>
        </div>

        <div class="p07-stylist-controls">
          <div class="p07-st-field">
            <label>Start With Anchor Piece</label>
            <select id="p07-st-anchor" class="p07-st-input">
              <option value="AUTO">Auto-Curate Best Ensemble</option>
            </select>
          </div>
          <div class="p07-st-field">
            <label>Style Vibe / Occasion</label>
            <select id="p07-st-vibe" class="p07-st-input">
              <option value="ALL">Signature All-Round Luxury</option>
              <option value="EXECUTIVE">Executive &amp; Evening Tailoring</option>
              <option value="CASUAL">Elevated Everyday &amp; Knitwear</option>
              <option value="COMPLETE">Full Head-to-Toe Capsule</option>
            </select>
          </div>
          <div class="p07-st-field">
            <label>Your Size (Optional)</label>
            <select id="p07-st-size" class="p07-st-input">
              <option value="">All Available Sizes</option>
              <option value="S">Size S</option>
              <option value="M">Size M</option>
              <option value="L">Size L</option>
              <option value="XL">Size XL</option>
              <option value="40">Shoe 40</option>
              <option value="41">Shoe 41</option>
              <option value="42">Shoe 42</option>
              <option value="43">Shoe 43</option>
            </select>
          </div>
          <div class="p07-st-field">
            <label>Max Look Budget (Optional)</label>
            <input type="number" id="p07-st-budget" class="p07-st-input" placeholder="e.g. 35000" />
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:16px;">
          <div id="p07-st-verdict" style="font-size:13px; font-weight:600;"></div>
          <button type="button" id="p07-st-shuffle" class="p07-st-btn-soft">↻ Match Another Look</button>
        </div>

        <div id="p07-st-cards" class="p07-look-grid"></div>

        <div class="p07-sum-bar">
          <div>
            <div style="font-size:11px; font-weight:700; letter-spacing:0.16em; text-transform:uppercase; opacity:0.75;">
              CURATED ENSEMBLE TOTAL
            </div>
            <div id="p07-st-breakdown" style="font-size:13px; margin-top:4px; opacity:0.85;"></div>
            <div id="p07-st-total" style="font-family:'Cormorant Garamond', Georgia, serif; font-size:30px; font-weight:700; margin-top:2px;"></div>
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="button" id="p07-st-whatsapp" class="p07-st-btn-soft">Order Look on WhatsApp</button>
            <button type="button" id="p07-st-reserve-all" class="p07-st-btn">Reserve Complete Look</button>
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
      const vibe = document.getElementById('p07-st-vibe').value;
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

      let anchor = pool.find(p => p.id === anchorId);
      if (!anchor) {
        let vibePool = pool;
        if (vibe === 'EXECUTIVE') {
          const filtered = pool.filter(p => /tailor|suit|crimson|halter|formal/i.test(`${p.category} ${p.title}`));
          if (filtered.length) vibePool = filtered;
        } else if (vibe === 'CASUAL') {
          const filtered = pool.filter(p => /knit|wear|denim|casual/i.test(`${p.category} ${p.title}`));
          if (filtered.length) vibePool = filtered;
        }
        anchor = vibePool[shuffleOffset % vibePool.length];
      }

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

      const chosen = [{ item: anchor, harmony: { score: 98, label: 'Anchor Piece', bestPair: [anchor.colors?.[0]?.name || 'Signature'] } }];
      const usedCategories = new Set([anchor.category]);
      let runningSum = Number(anchor.price) || 0;
      const targetCount = vibe === 'COMPLETE' ? 3 : 2;

      for (const cand of candidates) {
        if (chosen.length >= targetCount) break;
        const price = Number(cand.item.price) || 0;
        if (runningSum + price > maxBudget) continue;
        if (!usedCategories.has(cand.item.category) || candidates.length < targetCount) {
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
      const verdictEl = document.getElementById('p07-st-verdict');
      const breakdownEl = document.getElementById('p07-st-breakdown');
      const totalEl = document.getElementById('p07-st-total');
      const currency = settingsCache.currency || 'KES';

      if (!chosen || !chosen.length) {
        cardsEl.innerHTML = `<p style="opacity:0.75;">No in-stock pieces match those filters yet. Try clearing size or budget filters.</p>`;
        verdictEl.textContent = '';
        breakdownEl.textContent = '';
        totalEl.textContent = `${currency} 0`;
        return;
      }

      const avgScore = Math.round(chosen.reduce((acc, c) => acc + c.harmony.score, 0) / chosen.length);
      const primaryHarmony = chosen[1]?.harmony?.label || 'Signature Monochromatic Ensemble';
      verdictEl.innerHTML = `✦ <strong>${avgScore}% 7i Match</strong> — ${primaryHarmony} (${chosen.length} Pieces)`;

      cardsEl.innerHTML = chosen.map((entry, idx) => {
        const p = entry.item;
        const colorPair = entry.harmony.bestPair?.[1] || entry.harmony.bestPair?.[0] || (p.colors?.[0]?.name || 'Signature');
        const sizes = (p.sizes || ['Standard']).join(', ');
        return `
          <div class="p07-look-item">
            <img src="${p.image}" alt="${p.title}" />
            <div style="display:flex; justify-content:space-between; align-items:center; font-size:11px; opacity:0.75; font-weight:700; letter-spacing:0.12em; text-transform:uppercase;">
              <span>${idx === 0 ? '★ Anchor' : '+ Matched'} • ${p.category}</span>
              <span>${p.piecesAvailable} left</span>
            </div>
            <div style="font-family:'Cormorant Garamond', Georgia, serif; font-size:21px; font-weight:600; line-height:1.15;">
              ${p.title}
            </div>
            <div style="font-size:12px; opacity:0.8;">
              Recommended Color: <strong>${colorPair}</strong> • Sizes: ${sizes}
            </div>
            <div style="font-family:'Cormorant Garamond', Georgia, serif; font-size:20px; font-weight:700; margin-top:auto;">
              ${currency} ${Number(p.price).toLocaleString()}
            </div>
          </div>
        `;
      }).join('');

      const itemsSubtotal = chosen.reduce((sum, c) => sum + (Number(c.item.price) || 0), 0);
      const deliveryInfo = window.P07Delivery || {};
      const deliveryFee = deliveryInfo.deliverable ? parseFeeNumber(deliveryInfo.fee) : 0;
      const grandTotal = itemsSubtotal + deliveryFee;

      const zoneLabel = deliveryInfo.zone
        ? `${deliveryInfo.zone} (${deliveryFee ? currency + ' ' + deliveryFee.toLocaleString() : 'Calculated at dispatch'})`
        : 'Standard Dispatch';

      breakdownEl.textContent = `Pieces (${chosen.length}): ${currency} ${itemsSubtotal.toLocaleString()}  +  Delivery [${zoneLabel}]: ${currency} ${deliveryFee.toLocaleString()}`;
      totalEl.textContent = `${currency} ${grandTotal.toLocaleString()}`;
    }

    async function openStylist() {
      const state = await getLiveCatalog();
      catalogCache = state.products || [];
      settingsCache = state.settings || settingsCache;

      const anchorSel = document.getElementById('p07-st-anchor');
      const prevVal = anchorSel.value;
      anchorSel.innerHTML = `<option value="AUTO">Auto-Curate Best Ensemble</option>` +
        catalogCache
          .filter(p => p.active !== false && Number(p.piecesAvailable) > 0)
          .map(p => `<option value="${p.id}">${p.title} (${settingsCache.currency || 'KES'} ${Number(p.price).toLocaleString()})</option>`)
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
    ['p07-st-anchor', 'p07-st-vibe', 'p07-st-size', 'p07-st-budget'].forEach(id => {
      document.getElementById(id).addEventListener('change', buildCuratedLook);
    });

    // Reserve all pieces in the matched outfit at once
    document.getElementById('p07-st-reserve-all').addEventListener('click', async () => {
      if (!currentOutfit.length) return;
      if (window.P07Delivery && window.P07Delivery.deliverable === false) {
        alert(`Sorry, P07EN7IAL does not deliver to "${window.P07Delivery.locationText}" yet. Please switch your delivery zone at the top bar first.`);
        return;
      }

      const clientName = prompt('Enter your Full Name to reserve this complete outfit:');
      if (!clientName) return;
      const clientPhone = prompt('Enter your Phone / WhatsApp number (e.g. 07...):');
      if (!clientPhone) return;

      const sizePref = document.getElementById('p07-st-size').value || 'Standard';

      for (const entry of currentOutfit) {
        const p = entry.item;
        const colorName = entry.harmony.bestPair?.[1] || entry.harmony.bestPair?.[0] || (p.colors?.[0]?.name || 'Signature');
        const payload = {
          productId: p.id,
          productTitle: `[7i Look] ${p.title}`,
          color: colorName,
          size: sizePref,
          clientName,
          clientPhone
        };
        try {
          await fetch('/api/reservations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
        } catch (e) {}
      }

      drawer.classList.remove('open');
      alert(`Complete ${currentOutfit.length}-piece outfit reserved for ${clientName}. ${settingsCache.conciergeName || 'PETER PASCAL'} (${settingsCache.conciergePhone || '0798312736'}) will confirm shortly.`);
    });

    // Send full itemized outfit + total directly to WhatsApp
    document.getElementById('p07-st-whatsapp').addEventListener('click', () => {
      if (!currentOutfit.length) return;
      const currency = settingsCache.currency || 'KES';
      const itemsSubtotal = currentOutfit.reduce((sum, c) => sum + (Number(c.item.price) || 0), 0);
      const deliveryInfo = window.P07Delivery || {};
      const deliveryFee = deliveryInfo.deliverable ? parseFeeNumber(deliveryInfo.fee) : 0;
      const grandTotal = itemsSubtotal + deliveryFee;

      const lines = currentOutfit.map((c, i) => {
        const col = c.harmony.bestPair?.[1] || c.harmony.bestPair?.[0] || (c.item.colors?.[0]?.name || 'Signature');
        return `${i + 1}. ${c.item.title} (${col}) — ${currency} ${Number(c.item.price).toLocaleString()}`;
      });

      const msg = [
        `Hello ${settingsCache.conciergeName || 'PETER PASCAL'}, I matched this P07EN7IAL 7i outfit:`,
        ...lines,
        `Delivery (${deliveryInfo.zone || 'Standard'}): ${currency} ${deliveryFee.toLocaleString()}`,
        `Grand Total: ${currency} ${grandTotal.toLocaleString()}`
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
