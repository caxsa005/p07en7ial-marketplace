(function () {
  if (window.__p07SingleAI) return;
  window.__p07SingleAI = true;

  const BTN_ID = "p07-single-ai-btn";
  const EXCLUDED = "#p07-bulk-uploader-card, #p07-studio-ai-panel, #p07-studio-delivery-panel";
  const byId = (id) => document.getElementById(id);

  function findByLabel(keywords, tagPref) {
    const labels = Array.from(document.querySelectorAll("label, div, span, p"));
    for (const kw of keywords) {
      const up = kw.toUpperCase();
      const m = labels.find((el) => {
        if (el.closest(EXCLUDED) || el.children.length > 2) return false;
        const t = (el.textContent || "").trim().toUpperCase();
        return t === up || (t.startsWith(up) && t.length < up.length + 22);
      });
      if (m) {
        let c = m.parentElement;
        for (let d = 0; d < 3 && c; d++) {
          const ctrl = Array.from(c.querySelectorAll(tagPref)).find((x) => !x.closest(EXCLUDED));
          if (ctrl) return ctrl;
          c = c.parentElement;
        }
      }
    }
    return null;
  }

  function controls() {
    return {
      photo: byId("raw-photo-input") || Array.from(document.querySelectorAll("input[type='file']")).find((i) => !i.closest(EXCLUDED)),
      title: byId("prod-title") || findByLabel(["PIECE TITLE", "TITLE"], "input"),
      category: byId("prod-category") || findByLabel(["CATEGORY"], "select, input"),
      price: byId("prod-price") || findByLabel(["PRICE"], "input"),
      stock: byId("prod-stock") || findByLabel(["PIECES AVAILABLE", "STOCK", "QUANTITY"], "input"),
      colors: byId("prod-colors") || findByLabel(["AVAILABLE COLORS", "COLORS"], "input, textarea"),
      desc: byId("prod-desc") || findByLabel(["EDITORIAL DESCRIPTION", "DESCRIPTION", "DETAILS"], "textarea, input")
    };
  }

  function setValue(el, value) {
    if (!el) return;
    const proto = el.tagName === "SELECT" ? HTMLSelectElement.prototype : el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function resizeToBase64(file, maxSide) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * s);
        c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }

  async function run(btn, status) {
    let c = controls();
    const file = c.photo && c.photo.files && c.photo.files[0];
    if (!file) { status.textContent = "Choose the item photo first."; return; }
    const pin = sessionStorage.getItem("p07_admin_pass") || prompt("Atelier PIN:") || "";
    if (!pin) return;

    btn.disabled = true;
    status.textContent = "Writing description...";
    try {
      const img = await resizeToBase64(file, 512);
      const body = JSON.stringify({
        pin, imageBase64: img,
        title: c.title ? c.title.value : "",
        category: c.category ? c.category.value : "",
        colors: c.colors ? c.colors.value : ""
      });
      const headers = { "Content-Type": "application/json" };

      const res = await fetch("/api/ai/describe-garment", { method: "POST", headers, body });
      if (res.status === 401) { sessionStorage.removeItem("p07_admin_pass"); status.textContent = "Wrong PIN."; return; }
      const d = await res.json();
      if (!res.ok || !d.ok) throw new Error(d.error || "Description failed");
      sessionStorage.setItem("p07_admin_pass", pin);

      c = controls();
      setValue(c.title, d.title);
      setValue(c.desc, d.description);
      setValue(c.stock, "1");

      status.textContent = "Checking online price...";
      const pr = await fetch("/api/ai/price-garment", { method: "POST", headers, body });
      const pd = await pr.json().catch(() => ({}));
      c = controls();
      if (pr.ok && pd.ok && pd.price) {
        setValue(c.price, String(pd.price));
        status.textContent = "Online KES " + pd.basePrice + " + " + pd.markup + " = KES " + pd.price + (pd.source === "estimate" ? " (estimate)" : "");
      } else {
        status.textContent = "Described. No price: " + (pd.reason || pd.error || ("server returned " + pr.status)) + " - set it manually.";
      }
    } catch (e) {
      status.textContent = "AI failed: " + e.message;
    } finally {
      btn.disabled = false;
    }
  }

  function mount() {
    if (byId(BTN_ID)) return;
    const c = controls();
    if (!c.photo) return;
    const form = byId("new-product-form") || c.photo.closest("form");
    if (!form) return;

    const btn = document.createElement("button");
    btn.id = BTN_ID;
    btn.type = "button";
    btn.textContent = "✨ AI Describe & Price";
    btn.style.cssText = "background:#321E14;color:#FAF6F0;border:none;border-radius:999px;padding:11px 18px;font-size:11px;font-weight:700;letter-spacing:.08em;cursor:pointer;";
    const status = document.createElement("span");
    status.style.cssText = "font-size:12px;font-weight:600;";
    btn.onclick = () => run(btn, status);

    const wrap = document.createElement("div");
    wrap.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:4px 0 14px;";
    wrap.appendChild(btn);
    wrap.appendChild(status);

    const submit = form.querySelector("button[type='submit']");
    if (submit && submit.parentElement) submit.parentElement.insertBefore(wrap, submit);
    else form.appendChild(wrap);

    // starting quantity is 1 (also after the form resets)
    if (c.stock) { c.stock.defaultValue = "1"; if (c.stock.value === "3") c.stock.value = "1"; }
  }

  let queued = false;
  const schedule = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; mount(); }); };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", schedule) : schedule();
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
})();
