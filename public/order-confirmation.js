(function () {
  if (window.__p07Confirm) return;
  window.__p07Confirm = true;

  const byId = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const feeNum = (f) => { const m = String(f || "").replace(/,/g, "").match(/(\d+)/); return m ? Number(m[1]) : 0; };
  const cleanHandle = (h) => String(h || "").trim().replace(/^https?:\/\/(www\.)?(instagram\.com|x\.com|twitter\.com)\//i, "").replace(/^@/, "").replace(/[/?#].*$/, "");
  const waNumber = (p) => { const d = String(p || "").replace(/\D/g, ""); return d.startsWith("254") ? d : d.startsWith("0") ? "254" + d.slice(1) : d; };

  let contact = { phone: "0798312736", ig: "", x: "" };
  fetch("/api/state", { cache: "no-store" }).then((r) => r.json()).then((j) => {
    const s = (j && j.settings) || {};
    contact = { phone: s.conciergePhone || contact.phone, ig: cleanHandle(s.instagramHandle), x: cleanHandle(s.xHandle) };
  }).catch(() => {});

  const st = document.createElement("style");
  st.textContent = `
    #p07-oc { position: fixed; inset: 0; z-index: 10050; display: flex; align-items: center; justify-content: center; padding: 18px;
      background: rgba(0,0,0,0.58); backdrop-filter: blur(4px); animation: p07-oc-fade 0.35s ease both; }
    .p07-oc-card { width: min(440px, 100%); max-height: 92vh; overflow-y: auto; border-radius: 22px; padding: 26px 24px 22px;
      background: #E4DACA; color: #321E14; box-shadow: 0 30px 80px rgba(0,0,0,0.4);
      font-family: system-ui, -apple-system, sans-serif; animation: p07-oc-pop 0.55s cubic-bezier(0.16, 1, 0.3, 1) both; }
    html.p07-dark .p07-oc-card { background: #24150E; color: #EFE8E0; }
    html.p07-m3 .p07-oc-card { background: #181818; color: #E8E3DE; }
    .p07-oc-check { width: 64px; height: 64px; display: block; margin: 0 auto 8px; }
    .p07-oc-check circle { fill: none; stroke: currentColor; stroke-width: 2.5; stroke-dasharray: 176; stroke-dashoffset: 176; animation: p07-oc-draw 0.8s 0.1s ease forwards; }
    .p07-oc-check path { fill: none; stroke: currentColor; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 40; stroke-dashoffset: 40; animation: p07-oc-draw 0.5s 0.7s ease forwards; }
    .p07-oc-kick { text-align: center; font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; opacity: 0.75; }
    .p07-oc-id { text-align: center; font-family: Georgia, serif; font-size: 30px; letter-spacing: 0.12em; margin: 4px 0 2px; }
    .p07-oc-row { display: grid; grid-template-columns: 44px 1fr auto; gap: 10px; align-items: center; padding: 8px 0; border-bottom: 1px solid rgba(128,128,128,0.25); font-size: 13px; }
    .p07-oc-row img { width: 44px; height: 54px; object-fit: cover; border-radius: 8px; }
    .p07-oc-sum { display: flex; justify-content: space-between; font-size: 13px; padding-top: 6px; }
    .p07-oc-total { font-size: 16px; font-weight: 700; padding-top: 8px; margin-top: 6px; border-top: 1px solid rgba(128,128,128,0.35); }
    .p07-oc-next { font-size: 12px; line-height: 1.55; opacity: 0.85; margin: 14px 0; text-align: center; }
    .p07-oc-actions { display: flex; flex-direction: column; gap: 8px; }
    .p07-oc-actions a, .p07-oc-actions button { display: block; text-align: center; padding: 12px 16px; border-radius: 999px; border: 1px solid currentColor;
      font-size: 11px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; cursor: pointer; text-decoration: none; color: inherit; background: transparent; }
    .p07-oc-actions a.p07-oc-primary { background: #321E14; color: #EFE8E0; border-color: #321E14; }
    html.p07-dark .p07-oc-actions a.p07-oc-primary, html.p07-m3 .p07-oc-actions a.p07-oc-primary { background: #EFE8E0; color: #24150E; border-color: #EFE8E0; }
    .p07-oc-small { display: flex; gap: 8px; } .p07-oc-small > * { flex: 1; }
    @keyframes p07-oc-fade { from { opacity: 0; } to { opacity: 1; } }
    @keyframes p07-oc-pop { from { opacity: 0; transform: translateY(24px) scale(0.95); } to { opacity: 1; transform: none; } }
    @keyframes p07-oc-draw { to { stroke-dashoffset: 0; } }
    @media (prefers-reduced-motion: reduce) { #p07-oc, .p07-oc-card, .p07-oc-check circle, .p07-oc-check path { animation: none; stroke-dashoffset: 0; } }`;
  document.head.appendChild(st);

  function close() {
    const o = byId("p07-oc");
    if (o) o.remove();
    document.removeEventListener("keydown", onKey);
    const bd = byId("p07-bag-backdrop");
    if (bd) bd.click();
  }
  function onKey(e) { if (e.key === "Escape") close(); }

  function show(d) {
    const order = (d && d.order) || {};
    const req = (d && d.request) || {};
    const items = Array.isArray(order.items) && order.items.length ? order.items : (req.items || []);
    const img = {};
    (req.items || []).forEach((it) => { img[it.productId] = it.image; });
    const subtotal = items.reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0);
    const fee = feeNum(order.deliveryFee || req.deliveryFee);
    const total = subtotal + fee;
    const zone = (window.P07Delivery && (window.P07Delivery.zone || window.P07Delivery.locationText)) || req.deliveryZone || order.deliveryZone || "";
    const eta = (window.P07Delivery && window.P07Delivery.eta) || "";
    const name = req.customerName || order.customerName || "";
    const phone = req.customerPhone || order.customerPhone || "";

    const lines = items.map((it) => "- " + it.quantity + "x " + it.title + (it.size ? " (" + it.size + ")" : "") + " - KES " + ((Number(it.price) || 0) * (Number(it.quantity) || 1)).toLocaleString()).join("\n");
    const text = "Hello, order " + order.id + ":\n" + lines + "\nDelivery: " + (zone || "-") + (fee ? " (KES " + fee.toLocaleString() + ")" : "") + "\nTotal: KES " + total.toLocaleString() + "\nName: " + name + "\nPhone: " + phone;

    const rows = items.map((it) => {
      const src = img[it.productId] || "";
      const url = src ? (/^(https?:)?\//.test(src) ? src : "/" + src) : "";
      return '<div class="p07-oc-row">' + (url ? '<img src="' + esc(url) + '" alt="" />' : "<span></span>") +
        "<div><div style=\"font-weight:700\">" + esc(it.title) + "</div><div style=\"opacity:.75;font-size:11px\">" + esc([it.size, it.color].filter(Boolean).join(" \u2022 ")) + " x" + esc(it.quantity) + "</div></div>" +
        "<div style=\"font-weight:600\">KES " + ((Number(it.price) || 0) * (Number(it.quantity) || 1)).toLocaleString() + "</div></div>";
    }).join("");

    let html = '<div class="p07-oc-card" tabindex="-1" role="dialog" aria-modal="true" aria-label="Order confirmation">' +
      '<svg class="p07-oc-check" viewBox="0 0 64 64"><circle cx="32" cy="32" r="28"></circle><path d="M20 33 l8 8 l16 -18"></path></svg>' +
      '<div class="p07-oc-kick">Order received</div>' +
      '<div class="p07-oc-id">' + esc(order.id || "") + "</div>" +
      '<div style="margin-top:10px">' + rows + "</div>" +
      '<div class="p07-oc-sum"><span>Items</span><span>KES ' + subtotal.toLocaleString() + "</span></div>" +
      '<div class="p07-oc-sum"><span>Delivery' + (zone ? " (" + esc(zone) + ")" : "") + "</span><span>" + (fee ? "KES " + fee.toLocaleString() : "-") + "</span></div>" +
      '<div class="p07-oc-sum p07-oc-total"><span>Total</span><span>KES ' + total.toLocaleString() + "</span></div>" +
      '<div class="p07-oc-next">We will contact you on <strong>' + esc(phone) + "</strong> to confirm availability, payment and delivery" + (eta ? " (" + esc(eta) + ")" : "") + ". Keep your order number.</div>" +
      '<div class="p07-oc-actions">' +
        '<a class="p07-oc-primary" id="p07-oc-wa" href="https://wa.me/' + waNumber(contact.phone) + "?text=" + encodeURIComponent(text) + '" target="_blank" rel="noopener">Send details on WhatsApp</a>' +
        '<div class="p07-oc-small">' +
          (contact.ig ? '<button type="button" id="p07-oc-ig">Instagram</button>' : "") +
          (contact.x ? '<button type="button" id="p07-oc-x">X</button>' : "") +
          '<button type="button" id="p07-oc-copy">Copy order no.</button>' +
        "</div>" +
        '<button type="button" id="p07-oc-close">Keep browsing</button>' +
      "</div></div>";

    const old = byId("p07-oc"); if (old) old.remove();
    const o = document.createElement("div");
    o.id = "p07-oc";
    o.innerHTML = html;
    document.body.appendChild(o);
    o.addEventListener("click", (e) => { if (e.target === o) close(); });
    document.addEventListener("keydown", onKey);
    const card = o.querySelector(".p07-oc-card"); if (card) card.focus();

    const note = (btn, msg) => { const t = btn.textContent; btn.textContent = msg; setTimeout(() => { btn.textContent = t; }, 1800); };
    const copyText = async () => { try { await navigator.clipboard.writeText(text); } catch (e) {} };
    byId("p07-oc-close").onclick = close;
    byId("p07-oc-copy").onclick = async function () { try { await navigator.clipboard.writeText(String(order.id || "")); note(this, "Copied"); } catch (e) { note(this, order.id || ""); } };
    const ig = byId("p07-oc-ig"); if (ig) ig.onclick = async function () { window.open("https://ig.me/m/" + contact.ig, "_blank", "noopener"); await copyText(); note(this, "Details copied"); };
    const xb = byId("p07-oc-x"); if (xb) xb.onclick = async function () { window.open("https://x.com/" + contact.x, "_blank", "noopener"); await copyText(); note(this, "Details copied"); };
  }

  window.addEventListener("p07-order-placed", (e) => { try { show(e.detail); } catch (err) { console.warn("[p07-confirm]", err); } });
})();
