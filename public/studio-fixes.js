(function () {
  if (window.__p07StudioFixes) return;
  window.__p07StudioFixes = true;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const byId = (id) => document.getElementById(id);
  const adminPin = () => sessionStorage.getItem("p07_admin_pass") || "";

  /* ============ 1. Pill-shaped location bar ============ */
  function injectPillCss() {
    let st = byId("p07-pill-css");
    if (st) { if (st.nextElementSibling) document.head.appendChild(st); return; }
    st = document.createElement("style");
    st.id = "p07-pill-css";
    st.textContent = `
      html #p07-delivery-bar, html.p07-dark #p07-delivery-bar, html.p07-m3 #p07-delivery-bar {
        width: fit-content !important;
        max-width: calc(100% - 20px) !important;
        margin: 12px auto 8px !important;
        padding: 7px 8px 7px 18px !important;
        border: 1px solid rgba(128,128,128,0.35) !important;
        border-radius: 999px !important;
        box-shadow: 0 6px 20px rgba(0,0,0,0.16) !important;
        justify-content: center !important;
        gap: 8px 12px !important;
        position: relative;
        z-index: 999;
      }
      @media (max-width: 640px) {
        html #p07-delivery-bar, html.p07-dark #p07-delivery-bar, html.p07-m3 #p07-delivery-bar {
          border-radius: 26px !important;
          padding: 8px 12px !important;
        }
      }`;
    document.head.appendChild(st);
  }

  /* ============ 2. Search bar that never disappears ============ */
  let searchRef = null;
  function studioOpen() {
    const ws = byId("admin-workspace");
    if (ws) return ws.classList.contains("open");
    return $$("button").some((b) => (b.textContent || "").toUpperCase().includes("VIEW STOREFRONT") && b.offsetParent !== null);
  }
  function keepSearch() {
    window.P07IsStudioUnlocked = studioOpen;
    const el = byId("p07-search-bar-wrap");
    if (el) searchRef = el;
    else if (searchRef) {
      const bar = byId("p07-delivery-bar");
      bar ? bar.insertAdjacentElement("afterend", searchRef) : document.body.prepend(searchRef);
    }
    if (searchRef) {
      const want = studioOpen() ? "none" : "flex";
      if (searchRef.style.display !== want) searchRef.style.setProperty("display", want, "important");
    }
  }

  /* ============ 3. Studio tabs: one source of truth ============ */
  function applyTab(mode, nativeId) {
    const dz = byId("p07-studio-delivery-panel");
    const ai = byId("p07-studio-ai-panel");
    const dzBtn = byId("p07-studio-dz-tab");
    const aiBtn = byId("p07-studio-ai-tab");
    const natives = $$(".admin-tab-content");
    const pills = $$(".admin-tabs .sand-pill[data-tab]");

    // the old scripts' saved "previous display" values are the bug; reset them
    $$("[data-p07-prev-display]").forEach((el) => {
      if (mode === "native" && !el.classList.contains("admin-tab-content") && el !== dz && el !== ai) el.style.display = "";
      delete el.dataset.p07PrevDisplay;
    });

    const extras = [];
    const first = dz && ai ? (dz.compareDocumentPosition(ai) & Node.DOCUMENT_POSITION_FOLLOWING ? dz : ai) : (dz || ai);
    if (first) {
      let sib = first.nextElementSibling;
      while (sib) {
        if (sib !== dz && sib !== ai && !sib.classList.contains("admin-tab-content")) extras.push(sib);
        sib = sib.nextElementSibling;
      }
    }
    const look = (btn, on) => { if (!btn) return; btn.classList.toggle("active", on); btn.style.background = ""; btn.style.color = ""; };

    if (mode === "dz" || mode === "ai") {
      natives.forEach((n) => (n.style.display = "none"));
      if (dz) dz.style.display = mode === "dz" ? "block" : "none";
      if (ai) ai.style.display = mode === "ai" ? "block" : "none";
      extras.forEach((x) => { x.style.display = "none"; x.dataset.p07Hid = "1"; });
      pills.forEach((p) => look(p, false));
      look(dzBtn, mode === "dz");
      look(aiBtn, mode === "ai");
    } else {
      if (dz) dz.style.display = "none";
      if (ai) ai.style.display = "none";
      $$("[data-p07-hid]").forEach((x) => { x.style.display = ""; delete x.dataset.p07Hid; });
      const activePill = pills.find((p) => p.classList.contains("active"));
      const id = nativeId || (activePill && activePill.dataset.tab) || (pills[0] && pills[0].dataset.tab) || "tab-upload";
      natives.forEach((n) => (n.style.display = n.id === id ? "block" : "none"));
      pills.forEach((p) => look(p, p.dataset.tab === id));
      look(dzBtn, false);
      look(aiBtn, false);
    }
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest && e.target.closest(".admin-tabs button");
    if (!btn) return;
    let mode = "native", id;
    if (btn.id === "p07-studio-dz-tab") mode = "dz";
    else if (btn.id === "p07-studio-ai-tab") mode = "ai";
    else if (btn.dataset.tab) id = btn.dataset.tab;
    // run after every other click handler (including the old ones) has finished
    setTimeout(() => applyTab(mode, id), 0);
    setTimeout(() => applyTab(mode, id), 160);
  });

  function watchWorkspace() {
    const ws = byId("admin-workspace");
    if (!ws || ws.__p07Watched) return;
    ws.__p07Watched = true;
    let wasOpen = ws.classList.contains("open");
    new MutationObserver(() => {
      const open = ws.classList.contains("open");
      if (open && !wasOpen) applyTab("native");
      wasOpen = open;
    }).observe(ws, { attributes: true, attributeFilter: ["class"] });
  }

  /* ============ 4. Contact channels: WhatsApp + Instagram + X ============ */
  let contact = null;
  const cleanHandle = (h) => String(h || "").trim().replace(/^https?:\/\/(www\.)?(instagram\.com|x\.com|twitter\.com)\//i, "").replace(/^@/, "").replace(/[/?#].*$/, "");
  function waNumber(phone) {
    const d = String(phone || "").replace(/\D/g, "");
    if (d.startsWith("254")) return d;
    if (d.startsWith("0")) return "254" + d.slice(1);
    return d;
  }
  async function loadContact() {
    try {
      const r = await fetch("/api/state", { cache: "no-store" });
      const s = (await r.json()).settings || {};
      contact = { phone: s.conciergePhone || "0798312736", ig: cleanHandle(s.instagramHandle), x: cleanHandle(s.xHandle) };
    } catch (e) {
      contact = contact || { phone: "0798312736", ig: "", x: "" };
    }
  }
  const PILL = "display:inline-block;padding:9px 16px;border-radius:999px;border:1px solid currentColor;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;text-decoration:none;color:inherit;";

  function mountConcierge() {
    if (!contact || byId("p07-contact-channels")) return;
    const phoneEl = byId("ui-concierge-phone") || $(".concierge-phone, .concierge-number");
    if (!phoneEl) return;
    const row = document.createElement("div");
    row.id = "p07-contact-channels";
    row.style.cssText = "display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:14px;";
    const add = (label, href) => {
      const a = document.createElement("a");
      a.textContent = label; a.href = href; a.target = "_blank"; a.rel = "noopener";
      a.style.cssText = PILL;
      row.appendChild(a);
    };
    add("WhatsApp", "https://wa.me/" + waNumber(contact.phone));
    if (contact.ig) add("Instagram", "https://ig.me/m/" + contact.ig);
    if (contact.x) add("X", "https://x.com/" + contact.x);
    phoneEl.insertAdjacentElement("afterend", row);
  }

  function mountSettingsBlock() {
    if (byId("p07-social-settings")) return;
    const tab = byId("tab-settings");
    if (!tab) return;
    const box = document.createElement("div");
    box.id = "p07-social-settings";
    box.style.cssText = "margin:18px 0;padding-top:14px;border-top:1px solid rgba(128,128,128,0.3);display:flex;flex-direction:column;gap:10px;max-width:560px;";
    box.innerHTML =
      '<strong style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;">Contact channels shown to visitors</strong>' +
      '<div><label class="field-label">Instagram handle</label><input id="p07-set-ig" class="sand-input" placeholder="@yourhandle" /></div>' +
      '<div><label class="field-label">X (Twitter) handle</label><input id="p07-set-x" class="sand-input" placeholder="@yourhandle" /></div>' +
      '<div style="display:flex;align-items:center;gap:10px;"><button id="p07-social-save" type="button" class="btn-dark">Save channels</button><span id="p07-social-status" style="font-size:12px;font-weight:600;"></span></div>';
    tab.appendChild(box);
    if (contact) { byId("p07-set-ig").value = contact.ig; byId("p07-set-x").value = contact.x; }
    byId("p07-social-save").onclick = async () => {
      const st = byId("p07-social-status");
      const ig = cleanHandle(byId("p07-set-ig").value);
      const x = cleanHandle(byId("p07-set-x").value);
      st.textContent = "Saving...";
      try {
        const r = await fetch("/api/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-admin-pin": adminPin() },
          body: JSON.stringify({ instagramHandle: ig, xHandle: x })
        });
        if (!r.ok) throw new Error("HTTP " + r.status);
        contact = Object.assign(contact || { phone: "0798312736" }, { ig, x });
        const old = byId("p07-contact-channels"); if (old) old.remove();
        st.textContent = "✓ Saved";
        schedule();
      } catch (err) { st.textContent = "Could not save: " + err.message; }
    };
  }

  // add Instagram / X next to the WhatsApp link shown after an order is placed
  function enhanceOrderLinks() {
    if (!contact || (!contact.ig && !contact.x)) return;
    $$('a[href^="https://wa.me/"]').forEach((a) => {
      if (a.dataset.p07Chan || a.closest("#p07-contact-channels") || !a.closest("#p07-bag-drawer")) return;
      a.dataset.p07Chan = "1";
      let orderText = "";
      try { orderText = new URL(a.href).searchParams.get("text") || ""; } catch (e) {}
      const mk = (label, url) => {
        const b = document.createElement("a");
        b.href = url; b.textContent = label; b.style.cssText = a.style.cssText + ";margin-left:8px;"; b.className = a.className;
        b.onclick = (ev) => {
          ev.preventDefault();
          window.open(url, "_blank", "noopener");
          try { navigator.clipboard.writeText(orderText); } catch (e) {}
          if (!b.nextElementSibling || !b.nextElementSibling.dataset.p07Note) {
            const n = document.createElement("span"); n.dataset.p07Note = "1"; n.style.cssText = "display:block;font-size:11px;margin-top:6px;";
            n.textContent = "Order details copied. Paste them into the chat.";
            b.insertAdjacentElement("afterend", n);
          }
        };
        return b;
      };
      if (contact.x) a.insertAdjacentElement("afterend", mk("X", "https://x.com/" + contact.x));
      if (contact.ig) a.insertAdjacentElement("afterend", mk("Instagram", "https://ig.me/m/" + contact.ig));
    });
  }

    /* ============ 6. Security and backup (Settings tab) ============ */
  function mountSecurityBlock() {
    if (byId("p07-security-box")) return;
    const tab = byId("tab-settings");
    if (!tab) return;
    const box = document.createElement("div");
    box.id = "p07-security-box";
    box.style.cssText = "margin:18px 0;padding-top:14px;border-top:1px solid rgba(128,128,128,0.3);display:flex;flex-direction:column;gap:10px;max-width:560px;";
    box.innerHTML =
      '<strong style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;">Security and backup</strong>' +
      '<div><label class="field-label">Current PIN or password</label><input id="p07-sec-cur" class="sand-input" type="password" autocomplete="off" /></div>' +
      '<div><label class="field-label">New PIN (at least 6 characters)</label><input id="p07-sec-new" class="sand-input" type="password" autocomplete="off" /></div>' +
      '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;"><button id="p07-sec-save" type="button" class="btn-dark">Change PIN</button><button id="p07-backup-btn" type="button" class="btn-dark">Download backup</button><span id="p07-sec-status" style="font-size:12px;font-weight:600;"></span></div>';
    tab.appendChild(box);

    byId("p07-sec-save").onclick = async () => {
      const st = byId("p07-sec-status");
      const cur = byId("p07-sec-cur").value.trim();
      const nw = byId("p07-sec-new").value.trim();
      if (nw.length < 6) { st.textContent = "New PIN must be at least 6 characters."; return; }
      st.textContent = "Saving...";
      try {
        const r = await fetch("/api/admin/change-pin", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-admin-pin": cur },
          body: JSON.stringify({ current: cur, newPin: nw })
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || ("HTTP " + r.status));
        sessionStorage.setItem("p07_admin_pass", nw);
        byId("p07-sec-cur").value = ""; byId("p07-sec-new").value = "";
        st.textContent = "✓ PIN changed. The old PIN no longer works.";
      } catch (e) { st.textContent = "Could not change: " + e.message; }
    };

    byId("p07-backup-btn").onclick = async () => {
      const st = byId("p07-sec-status");
      const pin = adminPin() || prompt("Studio PIN:") || "";
      if (!pin) return;
      st.textContent = "Preparing backup...";
      try {
        const r = await fetch("/api/admin/backup", { headers: { "x-admin-pin": pin } });
        if (!r.ok) throw new Error("HTTP " + r.status);
        const blob = await r.blob();
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "p07-backup-" + new Date().toISOString().slice(0, 10) + ".json";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        st.textContent = "✓ Backup downloaded. It contains client details, so store it safely.";
      } catch (e) { st.textContent = "Backup failed: " + e.message; }
    };
  }

  /* ============ 5. Deletable AI history ============ */
  const refreshAi = () => { const b = byId("p07-ai-refresh-btn"); if (b) b.click(); };
  async function deleteHistory(kind, id, pinIn) {
    const pin = pinIn || adminPin() || prompt("Atelier PIN:") || "";
    if (!pin) return false;
    try {
      const r = await fetch("/api/ai/history/" + kind + "/" + encodeURIComponent(id), { method: "DELETE", headers: { "x-admin-pin": pin } });
      if (r.status === 401) { sessionStorage.removeItem("p07_admin_pass"); alert("Wrong PIN."); return false; }
      if (!r.ok) { alert("Could not delete (HTTP " + r.status + ")."); return false; }
      sessionStorage.setItem("p07_admin_pass", pin);
      return true;
    } catch (e) { alert("Network error."); return false; }
  }

  function decorateAI() {
    const panel = byId("p07-studio-ai-panel");
    if (!panel) return;
    const setups = [
      { list: byId("p07-mgr-visitor-logs"), kind: "visitor", prefix: "Q:", title: "private visitor", clear: "Clear visitor log", what: "visitor log" },
      { list: byId("p07-mgr-chat-logs"), kind: "manager", prefix: "You:", title: "add clothes via 7i", clear: "Clear 7I chat", what: "7I chat history" }
    ];
    setups.forEach((s) => {
      const strong = $$("strong", panel).find((el) => (el.textContent || "").trim().toLowerCase().startsWith(s.title));
      if (strong && !strong.dataset.p07Clr) {
        strong.dataset.p07Clr = "1";
        const b = document.createElement("button");
        b.type = "button"; b.textContent = s.clear;
        b.style.cssText = "align-self:flex-start;background:transparent;color:inherit;border:1px solid currentColor;border-radius:999px;padding:5px 12px;font-size:10px;font-weight:700;letter-spacing:.08em;cursor:pointer;opacity:.85;";
        b.onclick = async () => {
          if (!confirm("Delete the whole " + s.what + "? This cannot be undone.")) return;
          if (await deleteHistory(s.kind, "all")) refreshAi();
        };
        strong.insertAdjacentElement("afterend", b);
      }
      if (!s.list) return;
      const entriesNow = () => Array.from(s.list.children).filter((c) => (c.textContent || "").includes(s.prefix));
      entriesNow().forEach((el) => {
        if (el.dataset.p07Del) return;
        el.dataset.p07Del = "1";
        el.style.position = "relative";
        el.style.paddingRight = "36px";
        const x = document.createElement("button");
        x.type = "button"; x.textContent = "✕"; x.title = "Delete this entry";
        x.style.cssText = "position:absolute;top:6px;right:6px;width:22px;height:22px;border-radius:50%;border:1px solid currentColor;background:transparent;color:inherit;font-size:10px;cursor:pointer;line-height:1;padding:0;opacity:.8;";
        x.onclick = async (ev) => {
          ev.stopPropagation();
          const pin = adminPin() || prompt("Atelier PIN:") || "";
          if (!pin) return;
          try {
            const now = entriesNow();
            const pos = now.indexOf(el);
            const r = await fetch("/api/ai/history", { headers: { "x-admin-pin": pin } });
            if (r.status === 401) { sessionStorage.removeItem("p07_admin_pass"); alert("Wrong PIN."); return; }
            const h = await r.json();
            const serverList = s.kind === "visitor" ? (h.visitorLogs || []) : (h.managerLogs || []).slice().reverse();
            if (serverList.length !== now.length || !serverList[pos]) { refreshAi(); alert("The list was out of date and has been refreshed. Try again."); return; }
            if (!confirm("Delete this entry?")) return;
            if (await deleteHistory(s.kind, serverList[pos].id, pin)) refreshAi();
          } catch (err) { alert("Could not delete: " + err.message); }
        };
        el.appendChild(x);
      });
    });
  }

  /* ============ run everything ============ */
  function runAll() {
    try {
      injectPillCss();
      keepSearch();
      watchWorkspace();
      mountConcierge();
      mountSettingsBlock();
      mountSecurityBlock();
      decorateAI();
      enhanceOrderLinks();
    } catch (e) { console.warn("[p07-fixes]", e); }
  }
  let queued = false;
  function schedule() { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; runAll(); }); }

  function start() {
    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
    setInterval(runAll, 1000);
    loadContact().then(schedule);
    schedule();
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start) : start();
})();
