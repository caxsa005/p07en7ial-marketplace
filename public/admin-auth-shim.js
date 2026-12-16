(function () {
  if (window.__p07AuthShim) return;
  window.__p07AuthShim = true;
  const origFetch = window.fetch.bind(window);
  const KEY = "p07_admin_pass";
  const RETRY = /^\/api\/(upload|products(\/[^/]+)?|settings|reservations\/[^/]+\/confirm)$/;

  function pathOf(input) {
    try {
      const u = new URL(typeof input === "string" ? input : input.url, location.href);
      return u.origin === location.origin ? u.pathname : "";
    } catch (e) { return ""; }
  }
  function withAuth(input, init, pin) {
    const headers = new Headers((init && init.headers) || (typeof input !== "string" && input.headers) || {});
    if (!headers.has("x-admin-pin")) headers.set("x-admin-pin", pin);
    if (!headers.has("x-admin-password")) headers.set("x-admin-password", pin);
    return Object.assign({}, init || {}, { headers });
  }

    // shrink big photos before upload (max 1600px, JPEG 84%)
  function loadImage(src) {
    return new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = src; });
  }
  async function shrinkUpload(init) {
    try {
      const b = JSON.parse(init.body);
      if (!b || typeof b.imageData !== "string" || b.imageData.length < 600000) return init;
      const img = await loadImage(b.imageData);
      const s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * s);
      c.height = Math.round(img.naturalHeight * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const out = c.toDataURL("image/jpeg", 0.84);
      if (out.length < b.imageData.length) { b.imageData = out; return Object.assign({}, init, { body: JSON.stringify(b) }); }
    } catch (e) {}
    return init;
  }

  window.fetch = async function (input, init) {
    const path = pathOf(input);
    if (!path.startsWith("/api/")) return origFetch(input, init);
    const method = String((init && init.method) || (typeof input !== "string" && input.method) || "GET").toUpperCase();
    const pin = sessionStorage.getItem(KEY) || "";
    if (path === "/api/upload" && method === "POST" && init && typeof init.body === "string") init = await shrinkUpload(init);
    let res = await origFetch(input, pin ? withAuth(input, init, pin) : init);

    // remember the PIN after a successful Studio login
    if (path === "/api/auth" && method === "POST" && res.ok) {
      try {
        const b = JSON.parse((init && init.body) || "{}");
        if (b && b.pin) {
          sessionStorage.setItem(KEY, String(b.pin).trim());
          setTimeout(() => { if (typeof window.syncFromServer === "function") window.syncFromServer(); }, 80);
        }
      } catch (e) {}
    }

    // saving needs the PIN: ask once if this session does not have it yet
    if (res.status === 401 && typeof input === "string" && method !== "GET" && RETRY.test(path)) {
      const p = window.prompt("Studio PIN needed to save changes:");
      if (p && p.trim()) {
        sessionStorage.setItem(KEY, p.trim());
        res = await origFetch(input, withAuth(input, init, p.trim()));
        if (res.status === 401) sessionStorage.removeItem(KEY);
      }
    }
    if (path === "/api/reservations/batch" && method === "POST" && res.ok) {
      res.clone().json().then((data) => {
        let rq = {}; try { rq = JSON.parse(init.body); } catch (e) {}
        window.dispatchEvent(new CustomEvent("p07-order-placed", { detail: { order: data.order, request: rq } }));
      }).catch(() => {});
    }
    return res;
  };
})();
