(function () {
  if (window.__p07StudioTools) return;
  window.__p07StudioTools = true;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const byId = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const adminPin = () => sessionStorage.getItem("p07_admin_pass") || "";
  const selected = new Set();

  /* ---------- helpers ---------- */
  async function authedFetch(url, opts) {
    opts = opts || {};
    const hdr = Object.assign({}, opts.headers || {});
    if (adminPin()) hdr["x-admin-pin"] = adminPin();
    let r = await fetch(url, Object.assign({}, opts, { headers: hdr }));
    if (r.status === 401) {
      const p = window.prompt("Studio PIN:");
      if (!p) return r;
      sessionStorage.setItem("p07_admin_pass", p.trim());
      hdr["x-admin-pin"] = p.trim();
      r = await fetch(url, Object.assign({}, opts, { headers: hdr }));
      if (r.status === 401) sessionStorage.removeItem("p07_admin_pass");
    }
    return r;
  }
  async function bulk(body) {
    const r = await authedFetch("/api/admin/products/bulk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.error || ("HTTP " + r.status));
    return j;
  }
  async function freshProducts() {
    const r = await fetch("/api/state", { cache: "no-store" });
    const j = await r.json();
    return j.products || [];
  }
  async function refreshStore() {
    try { if (typeof syncFromServer === "function") await syncFromServer(); } catch (e) {}
  }
  const setStatus = (t) => { const el = byId("p07-inv-status"); if (el) el.textContent = t; };

  /* ---------- undo for removed pieces ---------- */
  const undoKey = "p07_undo";
  const getUndo = () => { try { return JSON.parse(sessionStorage.getItem(undoKey) || "[]"); } catch (e) { return []; } };
  function pushUndo(items) {
    if (!items || !items.length) return;
    sessionStorage.setItem(undoKey, JSON.stringify(items));
    toast("Removed " + items.length + " piece" + (items.length > 1 ? "s" : ""), "Undo", undo);
    updateUndoBtn();
  }
  async function undo() {
    const items = getUndo();
    if (!items.length) return;
    try {
      await bulk({ restore: items });
      sessionStorage.removeItem(undoKey);
      await refreshStore();
      updateUndoBtn();
      toast("Restored " + items.length + " piece" + (items.length > 1 ? "s" : ""));
    } catch (e) { toast("Could not restore: " + e.message); }
  }
  function updateUndoBtn() {
    const b = byId("p07-undo-btn");
    if (!b) return;
    const n = getUndo().length;
    b.style.display = n ? "" : "none";
    b.textContent = "Undo remove (" + n + ")";
  }
  function toast(msg, actionLabel, action) {
    const old = byId("p07-st-toast"); if (old) old.remove();
    const t = document.createElement("div");
    t.id = "p07-st-toast";
    t.style.cssText = "position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:10060;display:flex;gap:12px;align-items:center;padding:11px 18px;border-radius:999px;background:#321E14;color:#EFE8E0;font:700 11px system-ui,sans-serif;letter-spacing:.08em;box-shadow:0 10px 26px rgba(0,0,0,.3);";
    t.appendChild(document.createTextNode(msg));
    if (actionLabel) {
      const a = document.createElement("a");
      a.href = "#"; a.textContent = actionLabel; a.style.cssText = "color:#EFE8E0;text-decoration:underline;";
      a.onclick = (e) => { e.preventDefault(); t.remove(); action(); };
      t.appendChild(a);
    }
    document.body.appendChild(t);
    setTimeout(() => { if (t.isConnected) t.remove(); }, actionLabel ? 12000 : 2800);
  }

  // wrap the Studio's own Remove button so every removal can be undone
  function wrapDelete() {
    if (typeof window.deleteProduct !== "function" || window.deleteProduct.__p07) return;
    const orig = window.deleteProduct;
    const wrapped = async function (id) {
      let snap = null;
      try {
        const list = (typeof appState !== "undefined" && appState.products) ? appState.products : await freshProducts();
        const p = list.find((x) => x.id === id);
        if (p) snap = JSON.parse(JSON.stringify(p));
      } catch (e) {}
      const out = await orig.apply(this, arguments);
      pushUndo(snap ? [snap] : []);
      return out;
    };
    wrapped.__p07 = true;
    window.deleteProduct = wrapped;
  }

  /* ---------- styles ---------- */
  const css = document.createElement("style");
  css.textContent = `
    #p07-inv-tools { display: flex; flex-direction: column; gap: 10px; margin: 0 0 16px; padding: 14px; border-radius: 16px; border: 1px solid rgba(128,128,128,0.3); }
    #p07-inv-tools .p07-line { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; font-size: 12px; }
    #p07-inv-tools .sand-input, #p07-inv-tools select { padding: 8px 10px; font-size: 12px; }
    .p07-row-tools { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 8px; font-size: 11px; }
    .p07-tag { padding: 2px 8px; border-radius: 999px; border: 1px solid currentColor; font-size: 10px; letter-spacing: .1em; text-transform: uppercase; opacity: .8; }
    #p07-ed { position: fixed; inset: 0; z-index: 10050; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0,0,0,0.58); }
    .p07-ed-card { width: min(520px, 100%); max-height: 92vh; overflow-y: auto; border-radius: 20px; padding: 22px; background: #E4DACA; color: #321E14; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 10px; }
    html.p07-dark .p07-ed-card { background: #24150E; color: #EFE8E0; }
    html.p07-m3 .p07-ed-card { background: #181818; color: #E8E3DE; }
    .p07-ed-card label { font-size: 10px; letter-spacing: .14em; text-transform: uppercase; opacity: .8; display: block; margin-bottom: 4px; }
    .p07-ed-card input[type=text], .p07-ed-card input[type=number], .p07-ed-card textarea { width: 100%; box-sizing: border-box; padding: 10px 12px; border-radius: 10px; border: 1px solid rgba(128,128,128,.45); background: transparent; color: inherit; font: 13px system-ui, sans-serif; }
    .p07-ed-two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }`;
  document.head.appendChild(css);

  /* ---------- editor ---------- */
  const colorsToText = (arr) => (arr || []).map((c) => c.name + ":" + c.hex).join(", ");
  const textToColors = (s) => String(s || "").split(",").map((part) => {
    const bits = part.split(":").map((x) => x.trim());
    return { name: bits[0] || "", hex: /^#[0-9a-f]{3,8}$/i.test(bits[1] || "") ? bits[1] : "#D8C3A5" };
  }).filter((c) => c.name);

  async function openEditor(id) {
    let prods;
    try { prods = await freshProducts(); } catch (e) { toast("Could not load the piece"); return; }
    const p = prods.find((x) => x.id === id);
    if (!p) { toast("Piece not found"); return; }
    const cats = Array.from(new Set(prods.map((x) => x.category).filter(Boolean)));
    const o = document.createElement("div");
    o.id = "p07-ed";
    o.innerHTML =
      '<div class="p07-ed-card" role="dialog" aria-modal="true">' +
        '<strong style="font-size:13px;letter-spacing:.14em;text-transform:uppercase;">Edit piece</strong>' +
        '<div><label>Title</label><input id="p07-ed-title" type="text" /></div>' +
        '<div class="p07-ed-two"><div><label>Category</label><input id="p07-ed-cat" type="text" list="p07-ed-cats" /><datalist id="p07-ed-cats">' + cats.map((c) => '<option value="' + esc(c) + '">').join("") + '</datalist></div>' +
        '<div><label>Price (KES)</label><input id="p07-ed-price" type="number" min="0" /></div></div>' +
        '<div class="p07-ed-two"><div><label>Pieces available</label><input id="p07-ed-stock" type="number" min="0" /></div>' +
        '<div><label>Sizes (comma separated)</label><input id="p07-ed-sizes" type="text" /></div></div>' +
        '<div><label>Colours (Name:#HEX, Name:#HEX)</label><input id="p07-ed-colors" type="text" /></div>' +
        '<div><label>Description</label><textarea id="p07-ed-desc" rows="4"></textarea></div>' +
        '<div style="display:flex;gap:18px;flex-wrap:wrap;font-size:12px"><label style="text-transform:none;letter-spacing:0;display:flex;gap:6px;align-items:center;margin:0"><input id="p07-ed-active" type="checkbox" /> Visible on storefront</label>' +
        '<label style="text-transform:none;letter-spacing:0;display:flex;gap:6px;align-items:center;margin:0"><input id="p07-ed-feat" type="checkbox" /> Featured</label></div>' +
        '<div id="p07-ed-msg" style="font-size:12px;font-weight:600;min-height:16px"></div>' +
        '<div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" id="p07-ed-cancel" class="btn-soft">Cancel</button><button type="button" id="p07-ed-save" class="btn-dark">Save changes</button></div>' +
      '</div>';
    document.body.appendChild(o);
    byId("p07-ed-title").value = p.title || "";
    byId("p07-ed-cat").value = p.category || "";
    byId("p07-ed-price").value = p.price == null ? "" : p.price;
    byId("p07-ed-stock").value = p.piecesAvailable == null ? "" : p.piecesAvailable;
    byId("p07-ed-sizes").value = (p.sizes || []).join(", ");
    byId("p07-ed-colors").value = colorsToText(p.colors);
    byId("p07-ed-desc").value = p.description || "";
    byId("p07-ed-active").checked = p.active !== false;
    byId("p07-ed-feat").checked = !!p.featured;
    const close = () => { o.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    o.addEventListener("click", (e) => { if (e.target === o) close(); });
    byId("p07-ed-cancel").onclick = close;
    byId("p07-ed-save").onclick = async () => {
      const msg = byId("p07-ed-msg");
      const title = byId("p07-ed-title").value.trim();
      if (!title) { msg.textContent = "Title is required."; return; }
      msg.textContent = "Saving...";
      try {
        await bulk({ updates: [{ id, fields: {
          title,
          category: byId("p07-ed-cat").value.trim(),
          price: Number(byId("p07-ed-price").value) || 0,
          piecesAvailable: Number(byId("p07-ed-stock").value) || 0,
          sizes: byId("p07-ed-sizes").value.split(",").map((x) => x.trim()).filter(Boolean),
          colors: textToColors(byId("p07-ed-colors").value),
          description: byId("p07-ed-desc").value,
          active: byId("p07-ed-active").checked,
          featured: byId("p07-ed-feat").checked
        } }] });
        close();
        await refreshStore();
        toast("Saved");
      } catch (e) { msg.textContent = "Could not save: " + e.message; }
    };
  }

  async function duplicate(id) {
    try {
      const prods = await freshProducts();
      const p = prods.find((x) => x.id === id);
      if (!p) return;
      const copy = JSON.parse(JSON.stringify(p));
      delete copy.id;
      copy.title = (p.title || "Piece") + " (copy)";
      copy.featured = false;
      const r = await authedFetch("/api/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(copy) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      await refreshStore();
      toast("Duplicated");
    } catch (e) { toast("Could not duplicate: " + e.message); }
  }

  /* ---------- tab 2 toolbar and row buttons ---------- */
  function mountToolbar() {
    const list = byId("admin-inventory-list");
    if (!list || byId("p07-inv-tools")) return;
    const bar = document.createElement("div");
    bar.id = "p07-inv-tools";
    bar.innerHTML =
      '<div class="p07-line"><input id="p07-inv-filter" class="sand-input" placeholder="Filter pieces..." style="min-width:180px" />' +
        '<label style="display:flex;gap:6px;align-items:center"><input id="p07-inv-all" type="checkbox" /> Select all shown</label><span id="p07-inv-count"></span></div>' +
      '<div class="p07-line"><strong>Price</strong>' +
        '<select id="p07-bp-mode" class="sand-input"><option value="pct+">Raise by %</option><option value="pct-">Lower by %</option><option value="kes+">Raise by KES</option><option value="kes-">Lower by KES</option><option value="set">Set to KES</option></select>' +
        '<input id="p07-bp-val" type="number" class="sand-input" style="width:90px" placeholder="Amount" />' +
        '<label style="display:flex;gap:6px;align-items:center"><input id="p07-bp-r" type="checkbox" checked /> round to nearest 50</label>' +
        '<button type="button" id="p07-bp-go" class="btn-soft">Apply to selected</button></div>' +
      '<div class="p07-line"><strong>Pieces</strong> set to <input id="p07-bs-val" type="number" min="0" class="sand-input" style="width:80px" />' +
        '<button type="button" id="p07-bs-go" class="btn-soft">Apply to selected</button>' +
        '<strong style="margin-left:10px">Visibility</strong><button type="button" id="p07-bh-hide" class="btn-soft">Hide selected</button><button type="button" id="p07-bh-show" class="btn-soft">Show selected</button></div>' +
      '<div class="p07-line"><button type="button" id="p07-br-go" class="btn-soft">Remove selected</button>' +
        '<button type="button" id="p07-undo-btn" class="btn-soft" style="display:none">Undo remove</button>' +
        '<button type="button" id="p07-compress-go" class="btn-soft">Compress existing photos</button></div>' +
      '<div id="p07-inv-status" style="font-size:12px;font-weight:600;min-height:16px"></div>';
    list.parentElement.insertBefore(bar, list);

    byId("p07-inv-filter").addEventListener("input", applyFilter);
    byId("p07-inv-all").addEventListener("change", (e) => {
      $$("#admin-inventory-list .inventory-row").forEach((row) => {
        if (row.style.display === "none") return;
        const cb = $(".p07-sel", row);
        if (!cb) return;
        cb.checked = e.target.checked;
        e.target.checked ? selected.add(cb.dataset.id) : selected.delete(cb.dataset.id);
      });
      updateCount();
    });
    byId("p07-undo-btn").onclick = undo;
    byId("p07-bp-go").onclick = bulkPrice;
    byId("p07-bs-go").onclick = bulkStock;
    byId("p07-bh-hide").onclick = () => bulkVisible(false);
    byId("p07-bh-show").onclick = () => bulkVisible(true);
    byId("p07-br-go").onclick = bulkRemove;
    byId("p07-compress-go").onclick = compressExisting;
    updateUndoBtn();
  }

  function applyFilter() {
    const q = (byId("p07-inv-filter") ? byId("p07-inv-filter").value : "").trim().toLowerCase();
    $$("#admin-inventory-list .inventory-row").forEach((row) => {
      const hit = !q || (row.textContent || "").toLowerCase().includes(q);
      row.style.display = hit ? "" : "none";
    });
    updateCount();
  }
  function updateCount() {
    const rows = $$("#admin-inventory-list .inventory-row");
    const shown = rows.filter((r) => r.style.display !== "none").length;
    const el = byId("p07-inv-count");
    if (el) el.textContent = selected.size + " selected, " + shown + " of " + rows.length + " shown";
  }

  function decorateRows() {
    $$("#admin-inventory-list .inventory-row").forEach((row) => {
      if (row.dataset.p07Tools) return;
      const rm = $("button[onclick*='deleteProduct']", row);
      const m = rm && (rm.getAttribute("onclick") || "").match(/deleteProduct\('([^']+)'\)/);
      const info = row.children[1];
      if (!m || !info) return;
      const id = m[1];
      row.dataset.p07Tools = "1";
      const tools = document.createElement("div");
      tools.className = "p07-row-tools";
      const lab = document.createElement("label");
      lab.style.cssText = "display:flex;gap:6px;align-items:center;";
      const cb = document.createElement("input");
      cb.type = "checkbox"; cb.className = "p07-sel"; cb.dataset.id = id; cb.checked = selected.has(id);
      cb.onchange = () => { cb.checked ? selected.add(id) : selected.delete(id); updateCount(); };
      lab.appendChild(cb); lab.appendChild(document.createTextNode("Select"));
      const edit = document.createElement("button"); edit.type = "button"; edit.className = "btn-soft"; edit.textContent = "Edit"; edit.onclick = () => openEditor(id);
      const dup = document.createElement("button"); dup.type = "button"; dup.className = "btn-soft"; dup.textContent = "Duplicate"; dup.onclick = () => duplicate(id);
      tools.append(lab, edit, dup);
      try {
        const p = (typeof appState !== "undefined" ? appState.products : []).find((x) => x.id === id);
        if (p && p.active === false) { const t = document.createElement("span"); t.className = "p07-tag"; t.textContent = "Hidden"; tools.appendChild(t); }
        if (p && Number(p.piecesAvailable) <= 0) { const t = document.createElement("span"); t.className = "p07-tag"; t.textContent = "Sold"; tools.appendChild(t); }
      } catch (e) {}
      info.appendChild(tools);
    });
    applyFilter();
  }

  const chosen = () => Array.from(selected);

  async function bulkPrice() {
    const ids = chosen();
    if (!ids.length) { setStatus("Select some pieces first."); return; }
    const mode = byId("p07-bp-mode").value, val = Number(byId("p07-bp-val").value), r50 = byId("p07-bp-r").checked;
    if (!isFinite(val) || val < 0 || byId("p07-bp-val").value === "") { setStatus("Enter an amount."); return; }
    try {
      const prods = (await freshProducts()).filter((p) => ids.includes(p.id));
      const calc = (p) => {
        const cur = Number(p.price) || 0; let n = cur;
        if (mode === "pct+") n = cur * (1 + val / 100);
        else if (mode === "pct-") n = cur * (1 - val / 100);
        else if (mode === "kes+") n = cur + val;
        else if (mode === "kes-") n = cur - val;
        else n = val;
        n = r50 && mode !== "set" ? Math.round(n / 50) * 50 : Math.round(n);
        return Math.max(0, n);
      };
      if (!prods.length) { setStatus("None of the selected pieces exist any more."); return; }
      const ex = prods[0];
      if (!window.confirm("Change the price of " + prods.length + " piece(s)?\nExample: " + ex.title + " KES " + Number(ex.price).toLocaleString() + " -> KES " + calc(ex).toLocaleString())) return;
      setStatus("Saving...");
      await bulk({ updates: prods.map((p) => ({ id: p.id, fields: { price: calc(p) } })) });
      await refreshStore();
      setStatus("Updated " + prods.length + " price(s).");
    } catch (e) { setStatus("Could not update: " + e.message); }
  }
  async function bulkStock() {
    const ids = chosen();
    const raw = byId("p07-bs-val").value;
    if (!ids.length) { setStatus("Select some pieces first."); return; }
    if (raw === "" || Number(raw) < 0) { setStatus("Enter the number of pieces."); return; }
    try {
      setStatus("Saving...");
      await bulk({ updates: ids.map((id) => ({ id, fields: { piecesAvailable: Number(raw) } })) });
      await refreshStore();
      setStatus("Updated " + ids.length + " piece(s).");
    } catch (e) { setStatus("Could not update: " + e.message); }
  }
  async function bulkVisible(on) {
    const ids = chosen();
    if (!ids.length) { setStatus("Select some pieces first."); return; }
    try {
      setStatus("Saving...");
      await bulk({ updates: ids.map((id) => ({ id, fields: { active: on } })) });
      await refreshStore();
      setStatus((on ? "Shown: " : "Hidden: ") + ids.length + " piece(s).");
    } catch (e) { setStatus("Could not update: " + e.message); }
  }
  async function bulkRemove() {
    const ids = chosen();
    if (!ids.length) { setStatus("Select some pieces first."); return; }
    if (!window.confirm("Remove " + ids.length + " piece(s) from the store? You can undo right after.")) return;
    try {
      const snap = (await freshProducts()).filter((p) => ids.includes(p.id));
      await bulk({ remove: ids });
      ids.forEach((id) => selected.delete(id));
      pushUndo(snap);
      await refreshStore();
      setStatus("Removed " + snap.length + " piece(s).");
    } catch (e) { setStatus("Could not remove: " + e.message); }
  }

  /* ---------- compress photos that are already uploaded ---------- */
  async function compressExisting() {
    if (!window.confirm("Re-upload large photos at a smaller size (max 1600px)? Originals stay in storage. This can take a few minutes: keep this tab open.")) return;
    const btn = byId("p07-compress-go");
    btn.disabled = true;
    try {
      const prods = (await freshProducts()).filter((p) => p.image);
      let done = 0, skipped = 0, failed = 0, savedBytes = 0;
      const updates = [];
      const queue = prods.slice();
      const abs = (u) => (/^https?:\/\//i.test(u) ? u : "/" + String(u).replace(/^\/+/, ""));
      async function worker() {
        while (queue.length) {
          const p = queue.shift();
          try {
            const r = await fetch(abs(p.image), { cache: "no-store" });
            if (!r.ok) throw new Error("fetch");
            const blob = await r.blob();
            if (blob.size < 380000) { skipped++; continue; }
            const url = URL.createObjectURL(blob);
            const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
            URL.revokeObjectURL(url);
            const s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
            const c = document.createElement("canvas");
            c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
            c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
            const dataUrl = c.toDataURL("image/jpeg", 0.84);
            const newSize = Math.round(dataUrl.length * 0.75);
            if (newSize >= blob.size * 0.9) { skipped++; continue; }
            const up = await authedFetch("/api/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ imageData: dataUrl, filename: p.title || "piece" }) });
            const uj = await up.json();
            if (!up.ok || !uj.url) throw new Error("upload");
            updates.push({ id: p.id, fields: { image: uj.url } });
            savedBytes += blob.size - newSize;
          } catch (e) { failed++; }
          done++;
          setStatus("Compressing photos... " + done + " of " + prods.length);
        }
      }
      await Promise.all([worker(), worker()]);
      if (updates.length) { await bulk({ updates }); await refreshStore(); }
      setStatus("Done. Compressed " + updates.length + " photo(s), saved " + (savedBytes / 1048576).toFixed(1) + " MB. Skipped " + skipped + " small, " + failed + " failed.");
    } catch (e) { setStatus("Stopped: " + e.message); }
    btn.disabled = false;
  }

  /* ---------- tab 4: export reservations ---------- */
  const decode = (s) => String(s == null ? "" : s).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#96;/g, "`").replace(/&amp;/g, "&");
  const csvCell = (v) => {
    let s = decode(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;           // stop spreadsheet formulas typed by customers
    return '"' + s.replace(/"/g, '""') + '"';
  };
  function mountOrdersBar() {
    const list = byId("admin-orders-list");
    if (!list || byId("p07-ord-tools")) return;
    const bar = document.createElement("div");
    bar.id = "p07-ord-tools";
    bar.style.cssText = "display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 14px;";
    bar.innerHTML = '<button type="button" id="p07-ord-csv" class="btn-soft">Export to spreadsheet (CSV)</button><span id="p07-ord-msg" style="font-size:12px;font-weight:600"></span>';
    list.parentElement.insertBefore(bar, list);
    byId("p07-ord-csv").onclick = async () => {
      const msg = byId("p07-ord-msg");
      msg.textContent = "Preparing...";
      try {
        const r = await authedFetch("/api/state", { cache: "no-store" });
        const j = await r.json();
        const res = j.reservations || [];
        if (!res.length) { msg.textContent = "No reservations to export (or not signed in)."; return; }
        const head = ["Order ID", "Date", "Status", "Name", "Phone", "Delivery zone", "Delivery fee", "Items", "Items total (KES)", "Notes"];
        const rows = res.map((o) => {
          const items = Array.isArray(o.items) && o.items.length
            ? o.items.map((it) => it.quantity + "x " + it.title + (it.size ? " (" + it.size + ")" : "") + (it.color ? " / " + it.color : "")).join("; ")
            : [o.productTitle, o.color].filter(Boolean).join(" / ");
          const total = o.totalAmount != null ? o.totalAmount : (Array.isArray(o.items) ? o.items.reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0) : "");
          return [o.id, o.createdAt ? new Date(o.createdAt).toLocaleString() : "", o.status, o.customerName || o.clientName, o.customerPhone || o.clientPhone, o.deliveryZone, o.deliveryFee, items, total, o.notes];
        });
        const csv = "\uFEFF" + [head].concat(rows).map((r) => r.map(csvCell).join(",")).join("\r\n");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        a.download = "p07-reservations-" + new Date().toISOString().slice(0, 10) + ".csv";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        msg.textContent = "Exported " + res.length + " reservation(s). They contain client details: store the file safely.";
      } catch (e) { msg.textContent = "Export failed: " + e.message; }
    };
  }

  /* ---------- run ---------- */
  function run() {
    try { wrapDelete(); mountToolbar(); decorateRows(); mountOrdersBar(); } catch (e) { console.warn("[p07-tools]", e); }
  }
  let q = false;
  const schedule = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; run(); }); };
  const start = () => { run(); new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true }); setInterval(run, 1500); };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start) : start();
})();
