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

  window.fetch = async function (input, init) {
    const path = pathOf(input);
    if (!path.startsWith("/api/")) return origFetch(input, init);
    const method = String((init && init.method) || (typeof input !== "string" && input.method) || "GET").toUpperCase();
    const pin = sessionStorage.getItem(KEY) || "";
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
    return res;
  };
})();
