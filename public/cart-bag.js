(function () {
  let catalogProducts = [];
  let conciergePhone = "0798312736";
  let bag = JSON.parse(localStorage.getItem("p07_shopping_bag") || "[]");

  function saveBag() {
    localStorage.setItem("p07_shopping_bag", JSON.stringify(bag));
    updateBagBadge();
  }

  function totalCount() {
    return bag.reduce((sum, item) => sum + item.quantity, 0);
  }

  function totalPrice() {
    return bag.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  function parseFeeNumber(feeStr) {
    const m = String(feeStr || "").replace(/,/g, "").match(/(\d+)/);
    return m ? Number(m[1]) : 0;
  }

  function injectBagStyles() {
    if (document.getElementById("p07-bag-styles")) return;
    const style = document.createElement("style");
    style.id = "p07-bag-styles";
    style.textContent = `
      /* Bag button sits directly in front of the hidden Studio button */
      #p07-bag-fab {
        position: fixed;
        right: 18px;
        bottom: 18px;
        z-index: 9998;
        background: #321E14 !important;
        color: #EFE8E0 !important;
        border: 1.5px solid #C6B69E !important;
        border-radius: 999px !important;
        padding: 12px 20px;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        cursor: pointer;
        box-shadow: 0 10px 26px rgba(0, 0, 0, 0.25);
        user-select: none;
      }
      html.p07-dark #p07-bag-fab {
        background: #321E14 !important;
        color: #EFE8E0 !important;
        border-color: #6B4735 !important;
      }
      html.p07-m3 #p07-bag-fab {
        background: #1E1E1E !important;
        color: #F2EEE9 !important;
        border: 1px solid rgba(255, 255, 255, 0.35) !important;
      }
      #p07-bag-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.58);
        z-index: 9999;
        display: none;
      }
      #p07-bag-drawer {
        position: fixed;
        top: 0;
        right: 0;
        bottom: 0;
        width: min(410px, 100vw);
        z-index: 10000;
        background: #DDD1BE !important;
        color: #321E14 !important;
        border-left: 1px solid #C8B9A1;
        display: none;
        flex-direction: column;
        font-family: system-ui, -apple-system, sans-serif;
      }
      html.p07-dark #p07-bag-drawer {
        background: #24150E !important;
        color: #EFE8E0 !important;
        border-left: 1px solid #462D20 !important;
      }
      html.p07-m3 #p07-bag-drawer {
        background: #181818 !important;
        color: #E8E3DE !important;
        border-left: 1px solid rgba(255, 255, 255, 0.22) !important;
      }
      .p07-add-bag-btn {
        margin-top: 8px;
        width: 100%;
        background: #DDD1BE !important;
        color: #321E14 !important;
        border: 1px solid #321E14 !important;
        border-radius: 999px !important;
        padding: 9px 14px;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        cursor: pointer;
      }
      .p07-add-bag-btn:hover {
        background: #321E14 !important;
        color: #EFE8E0 !important;
      }
      html.p07-dark .p07-add-bag-btn {
        background: #2E1C13 !important;
        color: #EFE8E0 !important;
        border: 1px solid #6B4735 !important;
      }
      html.p07-m3 .p07-add-bag-btn {
        background: #1E1E1E !important;
        color: #F2EEE9 !important;
        border: 1px solid rgba(255, 255, 255, 0.32) !important;
      }
    `;
    document.head.appendChild(style);
  }

  function updateBagBadge() {
    const fab = document.getElementById("p07-bag-fab");
    if (fab) {
      fab.textContent = `🛍 BAG (${totalCount()})`;
    }
  }

  function addToBag(product, selectedSize = "", selectedColor = "") {
    const maxStock = Math.max(1, Number(product.piecesAvailable) || 1);
    const key = `${product.id}__${selectedSize}__${selectedColor}`;
    const existing = bag.find((i) => i.key === key);

    if (existing) {
      if (existing.quantity < maxStock) {
        existing.quantity += 1;
      } else {
        alert(`Only ${maxStock} available.`);
        return;
      }
    } else {
      bag.push({
        key,
        productId: product.id,
        title: product.title,
        price: Number(product.price) || 0,
        image: product.image || "manu.jpeg",
        size: selectedSize || (Array.isArray(product.sizes) && product.sizes[0]) || "",
        color: selectedColor || (Array.isArray(product.colors) && product.colors[0]?.name) || "",
        maxStock,
        quantity: 1
      });
    }

    saveBag();
    renderBagDrawer();
  }

  function attachAddToBagButtons() {
    if (!catalogProducts.length) return;

    const actionButtons = Array.from(document.querySelectorAll("button")).filter((b) => {
      if (b.dataset.p07BagBound || b.closest("#p07-bag-drawer") || b.closest("#p07-bulk-uploader-card")) return false;
      const t = (b.textContent || "").trim().toLowerCase();
      return t.includes("summon") || t.includes("reserve") || t.includes("inquire") || t.includes("acquire");
    });

    actionButtons.forEach((reserveBtn) => {
      reserveBtn.dataset.p07BagBound = "1";
      const card = reserveBtn.closest("article, [class*='card'], div");
      if (!card) return;

      const cardText = (card.textContent || "").toLowerCase();
      const matched = catalogProducts.find((p) => p.title && cardText.includes(p.title.toLowerCase()));
      if (!matched || matched.piecesAvailable <= 0) return;

      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "p07-add-bag-btn";
      addBtn.textContent = "+ Add to Bag";

      addBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();

        let pickedSize = "";
        const activePill = Array.from(card.querySelectorAll("button, span")).find((el) => {
          const txt = (el.textContent || "").trim();
          return (matched.sizes || []).includes(txt) && (el.className || "").match(/active|selected|bg-\[#321E14\]|border-black/i);
        });
        if (activePill) pickedSize = activePill.textContent.trim();

        addToBag(matched, pickedSize, "");
        addBtn.textContent = "✓ Added to Bag";
        setTimeout(() => { addBtn.textContent = "+ Add to Bag"; }, 1100);
      };

      reserveBtn.insertAdjacentElement("afterend", addBtn);
    });
  }

  function renderBagDrawer() {
    const drawer = document.getElementById("p07-bag-drawer");
    if (!drawer) return;

    const subtotal = totalPrice();
    const deliv = window.P07Delivery || {};
    const feeNum = deliv.deliverable ? parseFeeNumber(deliv.fee) : 0;
    const grandTotal = subtotal + feeNum;

    const itemsHTML = bag.length
      ? bag
          .map(
            (item, idx) => `
          <div style="display:grid;grid-template-columns:54px 1fr auto;gap:10px;align-items:center;padding:10px;border-radius:14px;border:1px solid rgba(128,128,128,0.28);">
            <img src="${item.image.startsWith("http") || item.image.startsWith("/") ? item.image : "/" + item.image}" alt="" style="width:52px;height:52px;object-fit:cover;border-radius:10px;" />
            <div>
              <div style="font-weight:700;font-size:13px;">${item.title}</div>
              <div style="font-size:11px;opacity:0.78;">${[item.size, item.color].filter(Boolean).join(" • ") || "Standard"}</div>
              <div style="font-size:12px;font-weight:600;margin-top:2px;">KES ${(item.price * item.quantity).toLocaleString()}</div>
            </div>
            <div style="display:flex;align-items:center;gap:5px;">
              <button type="button" data-bag-dec="${idx}" style="width:26px;height:26px;border-radius:999px;font-weight:700;cursor:pointer;">−</button>
              <span style="min-width:18px;text-align:center;font-size:12px;font-weight:700;">${item.quantity}</span>
              <button type="button" data-bag-inc="${idx}" style="width:26px;height:26px;border-radius:999px;font-weight:700;cursor:pointer;">+</button>
            </div>
          </div>`
          )
          .join("")
      : `<div style="padding:24px 12px;text-align:center;font-size:13px;opacity:0.75;">Your bag is empty. Click "+ Add to Bag" on any item.</div>`;

    drawer.innerHTML = `
      <div style="padding:16px 18px;border-bottom:1px solid rgba(128,128,128,0.28);display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:14px;letter-spacing:0.12em;text-transform:uppercase;">Shopping Bag (${totalCount()})</strong>
        <button id="p07-bag-close" type="button" style="background:transparent;border:none;font-size:18px;cursor:pointer;padding:2px 6px;">✕</button>
      </div>

      <div style="flex:1;overflow-y:auto;padding:14px 18px;display:flex;flex-direction:column;gap:10px;">
        ${itemsHTML}
      </div>

      ${
        bag.length
          ? `
      <form id="p07-bag-checkout-form" style="padding:14px 18px 20px;border-top:1px solid rgba(128,128,128,0.28);display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;justify-content:space-between;font-size:12px;">
          <span>Items Subtotal</span>
          <strong>KES ${subtotal.toLocaleString()}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:12px;">
          <span>Delivery (${deliv.zone || deliv.locationText || "Select area"})</span>
          <strong>${deliv.deliverable ? deliv.fee || "KES 0" : "Select covered area"}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:14px;font-weight:700;padding-top:4px;border-top:1px dashed rgba(128,128,128,0.3);">
          <span>Total</span>
          <span>KES ${grandTotal.toLocaleString()}</span>
        </div>

        <input id="p07-bag-name" type="text" required placeholder="Your Name" style="padding:9px 12px;border-radius:10px;font-size:12px;" />
        <input id="p07-bag-phone" type="tel" required placeholder="Phone / WhatsApp" style="padding:9px 12px;border-radius:10px;font-size:12px;" />
        <input id="p07-bag-notes" type="text" placeholder="Sizes / delivery landmark (optional)" style="padding:9px 12px;border-radius:10px;font-size:12px;" />

        <div id="p07-bag-status" style="font-size:12px;font-weight:600;min-height:16px;"></div>

        <button id="p07-bag-submit" type="submit" style="background:#321E14;color:#EFE8E0;border:none;border-radius:999px;padding:12px 18px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;cursor:pointer;">
          Place Multi-Item Order
        </button>
      </form>`
          : ""
      }
    `;

    document.getElementById("p07-bag-close").onclick = closeBagDrawer;

    drawer.querySelectorAll("[data-bag-dec]").forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.bagDec);
        if (bag[i].quantity > 1) {
          bag[i].quantity -= 1;
        } else {
          bag.splice(i, 1);
        }
        saveBag();
        renderBagDrawer();
      };
    });

    drawer.querySelectorAll("[data-bag-inc]").forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.bagInc);
        if (bag[i].quantity < bag[i].maxStock) {
          bag[i].quantity += 1;
          saveBag();
          renderBagDrawer();
        } else {
          alert(`Max stock (${bag[i].maxStock}) reached.`);
        }
      };
    });

    const form = document.getElementById("p07-bag-checkout-form");
    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        if (window.P07Delivery && !window.P07Delivery.deliverable) {
          alert(`Delivery unavailable for "${window.P07Delivery.locationText}". Select a covered area in the top bar.`);
          return;
        }

        const submitBtn = document.getElementById("p07-bag-submit");
        const statusEl = document.getElementById("p07-bag-status");
        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting...";

        const customerName = document.getElementById("p07-bag-name").value.trim();
        const customerPhone = document.getElementById("p07-bag-phone").value.trim();
        const notes = document.getElementById("p07-bag-notes").value.trim();

        try {
          const res = await fetch("/api/reservations/batch", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              customerName,
              customerPhone,
              deliveryZone: window.P07Delivery?.zone || window.P07Delivery?.locationText || "",
              deliveryFee: window.P07Delivery?.fee || "",
              notes,
              items: bag
            })
          });
          const data = await res.json();
          if (!res.ok || !data.ok) {
            statusEl.textContent = data.error || "Could not place order.";
            submitBtn.disabled = false;
            submitBtn.textContent = "Place Multi-Item Order";
            return;
          }

          const orderId = data.order.id;
          const lines = bag.map((it) => `• ${it.quantity}x ${it.title}${it.size ? " (" + it.size + ")" : ""} — KES ${(it.price * it.quantity).toLocaleString()}`).join("\n");
          const waText = encodeURIComponent(
            `Hello P07EN7IAL, Order ${orderId}:\n${lines}\nDelivery: ${window.P07Delivery?.zone || "Nairobi"} (${window.P07Delivery?.fee || "TBD"})\nTotal: KES ${grandTotal.toLocaleString()}\nName: ${customerName} (${customerPhone})`
          );

          bag = [];
          saveBag();
          statusEl.innerHTML = `✓ Order <strong>${orderId}</strong> placed! <a href="https://wa.me/254${conciergePhone.replace(/^0/, "")}?text=${waText}" target="_blank" rel="noopener">Confirm on WhatsApp →</a>`;
          setTimeout(() => renderBagDrawer(), 4500);
        } catch (err) {
          statusEl.textContent = "Network error. Try again.";
          submitBtn.disabled = false;
          submitBtn.textContent = "Place Multi-Item Order";
        }
      };
    }
  }

  function openBagDrawer() {
    renderBagDrawer();
    document.getElementById("p07-bag-backdrop").style.display = "block";
    document.getElementById("p07-bag-drawer").style.display = "flex";
  }

  function closeBagDrawer() {
    document.getElementById("p07-bag-backdrop").style.display = "none";
    document.getElementById("p07-bag-drawer").style.display = "none";
  }

  async function initBag() {
    injectBagStyles();

    const fab = document.createElement("button");
    fab.id = "p07-bag-fab";
    fab.type = "button";

    // Single tap opens Bag; triple-tap or 750ms hold reveals/triggers the hidden Studio button behind Bag
    let bagTapCount = 0;
    let bagTapTimer = null;
    let holdTimer = null;
    let holdTriggered = false;

    fab.addEventListener("pointerdown", () => {
      holdTriggered = false;
      holdTimer = setTimeout(() => {
        holdTriggered = true;
        closeBagDrawer();
        if (window.P07OpenHiddenStudio) window.P07OpenHiddenStudio();
      }, 750);
    });
    fab.addEventListener("pointerup", () => clearTimeout(holdTimer));
    fab.addEventListener("pointerleave", () => clearTimeout(holdTimer));

    fab.addEventListener("click", (e) => {
      if (holdTriggered) {
        e.preventDefault();
        return;
      }
      bagTapCount++;
      clearTimeout(bagTapTimer);
      bagTapTimer = setTimeout(() => { bagTapCount = 0; }, 900);

      if (bagTapCount >= 3) {
        bagTapCount = 0;
        closeBagDrawer();
        if (window.P07OpenHiddenStudio) window.P07OpenHiddenStudio();
        return;
      }
      openBagDrawer();
    });

    const backdrop = document.createElement("div");
    backdrop.id = "p07-bag-backdrop";
    backdrop.onclick = closeBagDrawer;

    const drawer = document.createElement("aside");
    drawer.id = "p07-bag-drawer";

    document.body.append(fab, backdrop, drawer);
    updateBagBadge();

    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (res.ok) {
        const state = await res.json();
        catalogProducts = state.products || [];
        if (state.settings?.conciergePhone) conciergePhone = state.settings.conciergePhone;
      }
    } catch (e) {}

    attachAddToBagButtons();
    new MutationObserver(attachAddToBagButtons).observe(document.body, { childList: true, subtree: true });
  }

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", initBag) : initBag();
})();
