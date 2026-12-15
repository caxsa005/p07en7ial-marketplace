(function () {
  const BTN_ID = "p07-single-ai-btn";
  const STATUS_ID = "p07-single-ai-status";
  const EXCLUDED = "#p07-bulk-uploader-card, #p07-studio-ai-panel, #p07-studio-delivery-panel";

  function findStudioControl(keywords, tagPref) {
    const labels = Array.from(document.querySelectorAll("label, div, span, p"));
    for (const kw of keywords) {
      const up = kw.toUpperCase();
      const matched = labels.find((el) => {
        if (el.closest(EXCLUDED) || el.children.length > 2) return false;
        const t = (el.textContent || "").trim().toUpperCase();
        return t === up || (t.startsWith(up) && t.length < up.length + 22);
      });
      if (matched) {
        let c = matched.parentElement;
        for (let d = 0; d < 3 && c; d++) {
          const ctrl = Array.from(c.querySelectorAll(tagPref || "input:not([type='file']), select, textarea")).find((x) => !x.closest(EXCLUDED));
          if (ctrl) return ctrl;
          c = c.parentElement;
        }
      }
    }
    return null;
  }

  function setNativeValue(el, value) {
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

  const findPhotoInput = () => Array.from(document.querySelectorAll("input[type='file']")).find((i) => !i.closest(EXCLUDED));

  const findPublishBtn = () => Array.from(document.querySelectorAll("button")).find((b) => {
    if (b.id === BTN_ID || b.closest(EXCLUDED) || !b.offsetParent) return false;
    const t = (b.textContent || "").toUpperCase();
    return t.includes("PUBLISH") && !t.includes("DELIVERY") && !t.includes("ALL");
  });

  const controls = () => ({
    title: findStudioControl(["PIECE TITLE", "TITLE"], "input"),
    category: findStudioControl(["CATEGORY"], "select, input"),
    price: findStudioControl(["PRICE"], "input"),
    stock: findStudioControl(["PIECES AVAILABLE", "STOCK", "QUANTITY"], "input"),
    colors: findStudioControl(["AVAILABLE COLORS", "COLORS"], "input, textarea"),
    desc: findStudioControl(["DESCRIPTION", "DETAILS"], "textarea, input")
  });

  async function run(btn, status) {
    const photo = findPhotoInput();
    const file = photo && photo.files && photo.files[0];
    if (!file) { status.textContent = "Choose the item photo first."; return; }
    const pin = sessionStorage.getItem("p07_admin_pass") || prompt("Atelier PIN:") || "";
    if (!pin) return;

    btn.disabled = true;
    status.textContent = "Writing description...";
    try {
      const c0 = controls();
      const img = await resizeToBase64(file, 512);
      const body = JSON.stringify({
        pin, imageBase64: img,
        title: c0.title ? c0.title.value : "",
        category: c0.category ? c0.category.value : "",
        colors: c0.colors ? c0.colors.value : ""
      });
      const headers = { "Content-Type": "application/json" };

      const res = await fetch("/api/ai/describe-garment", { method: "POST", headers, body });
      if (res.status === 401) { sessionStorage.removeItem("p07_admin_pass"); status.textContent = "Wrong PIN."; return; }
      const d = await res.json();
      if (!res.ok || !d.ok) throw new Error(d.error || "Description failed");
      sessionStorage.setItem("p07_admin_pass", pin);

      let c = controls();
      if (c.title && d.title) setNativeValue(c.title, d.title);
      if (c.desc && d.description) setNativeValue(c.desc, d.description);
      if (c.stock) setNativeValue(c.stock, "1");

      status.textContent = "Checking online price...";
      const pr = await fetch("/api/ai/price-garment", { method: "POST", headers, body });
      const pd = await pr.json();
      c = controls();
      if (pr.ok && pd.ok && pd.price) {
        if (c.price) setNativeValue(c.price, String(pd.price));
        status.textContent = "Online KES " + pd.basePrice + " + " + pd.markup + " = KES " + pd.price + (pd.source === "estimate" ? " (estimate)" : "");
      } else {
        status.textContent = "Described. No price: " + (pd.reason || pd.error || "unknown") + " - set it manually.";
      }
    } catch (e) {
      status.textContent = "AI failed: " + e.message;
    } finally {
      btn.disabled = false;
    }
  }

  function mount() {
    if (document.getElementById(BTN_ID)) return;
    const photo = findPhotoInput();
    const pub = findPublishBtn();
    if (!photo || !pub || !pub.parentElement) return;

    const btn = document.createElement("button");
    btn.id = BTN_ID;
    btn.type = "button";
    btn.textContent = "✨ AI Describe & Price";
    btn.style.cssText = "background:#321E14;color:#FAF6F0;border:none;border-radius:999px;padding:11px 18px;font-size:11px;font-weight:700;letter-spacing:.08em;cursor:pointer;margin-right:10px;";

    const status = document.createElement("span");
    status.id = STATUS_ID;
    status.style.cssText = "font-size:11px;font-weight:600;margin-right:10px;";

    btn.onclick = () => run(btn, status);
    pub.parentElement.insertBefore(btn, pub);
    pub.parentElement.insertBefore(status, pub);
  }

  let queued = false;
  const schedule = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; mount(); }); };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", schedule) : schedule();
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
})();
