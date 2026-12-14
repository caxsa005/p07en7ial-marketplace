(function () {
  function fileToBase64(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }

  function injectAiStyles() {
    if (document.getElementById("p07-ai-styles")) return;
    const style = document.createElement("style");
    style.id = "p07-ai-styles";
    style.textContent = `
      /* Merged 7I Button — Low-glare matte warm taupe in Sand mode */
      #p07-visitor-ai-launcher {
        position: fixed;
        left: 18px;
        bottom: 18px;
        z-index: 9998;
        background: #C7B69E !important;
        color: #24150E !important;
        border: 1.5px solid #5C4332 !important;
        border-radius: 999px !important;
        padding: 11px 18px;
        font-family: Georgia, 'Times New Roman', serif;
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        cursor: pointer;
        box-shadow: 0 8px 22px rgba(0, 0, 0, 0.22);
      }
      #p07-visitor-ai-box,
      #p07-studio-ai-panel {
        background: #C4B39B !important;
        color: #24150E !important;
        border: 1.5px solid #5C4332 !important;
      }
      #p07-visitor-ai-box {
        position: fixed;
        left: 18px;
        bottom: 70px;
        width: min(350px, calc(100vw - 32px));
        max-height: 460px;
        z-index: 9998;
        border-radius: 18px !important;
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.28);
        display: none;
        flex-direction: column;
        overflow: hidden;
        font-family: system-ui, -apple-system, sans-serif;
      }
      #p07-studio-ai-panel {
        border-radius: 20px !important;
        padding: 22px;
        margin-top: 18px;
        font-family: system-ui, -apple-system, sans-serif;
      }
      #p07-visitor-ai-box div,
      #p07-visitor-ai-box span,
      #p07-visitor-ai-box p,
      #p07-visitor-ai-box h3,
      #p07-visitor-ai-box strong,
      #p07-visitor-ai-box em,
      #p07-studio-ai-panel div,
      #p07-studio-ai-panel span,
      #p07-studio-ai-panel p,
      #p07-studio-ai-panel h3,
      #p07-studio-ai-panel strong,
      #p07-studio-ai-panel label,
      #p07-studio-ai-panel em {
        background-color: transparent !important;
        color: #24150E !important;
      }
      #p07-visitor-ai-box input,
      #p07-studio-ai-panel input {
        background: #CFC0AA !important;
        color: #24150E !important;
        border: 1.5px solid #5C4332 !important;
        border-radius: 999px !important;
      }
      #p07-visitor-ai-box input::placeholder,
      #p07-studio-ai-panel input::placeholder {
        color: #4E392B !important;
      }
      #p07-visitor-ai-box button,
      #p07-studio-ai-panel button {
        background: #CFC0AA !important;
        color: #24150E !important;
        border: 1.5px solid #5C4332 !important;
        border-radius: 999px !important;
      }
      #p07-visitor-ai-box button:hover,
      #p07-studio-ai-panel button:hover {
        background: #B5A288 !important;
      }
      #p07-vis-ai-msgs > div,
      #p07-mgr-chat-logs > div,
      #p07-mgr-visitor-logs > div,
      #p07-mgr-garment-preview {
        background: #B5A288 !important;
        color: #24150E !important;
        border: 1px solid #8E785E !important;
      }

      /* ESPRESSO THEME OVERRIDES FOR 7I */
      html.p07-dark #p07-visitor-ai-launcher {
        background: #2A180F !important;
        color: #EFE8E0 !important;
        border: 1.5px solid #6B4735 !important;
      }
      html.p07-dark #p07-visitor-ai-box,
      html.p07-dark #p07-studio-ai-panel {
        background: #1E120C !important;
        color: #EFE8E0 !important;
        border: 1.5px solid #593A2A !important;
      }
      html.p07-dark #p07-visitor-ai-box div,
      html.p07-dark #p07-visitor-ai-box span,
      html.p07-dark #p07-visitor-ai-box p,
      html.p07-dark #p07-visitor-ai-box h3,
      html.p07-dark #p07-visitor-ai-box strong,
      html.p07-dark #p07-studio-ai-panel div,
      html.p07-dark #p07-studio-ai-panel span,
      html.p07-dark #p07-studio-ai-panel p,
      html.p07-dark #p07-studio-ai-panel h3,
      html.p07-dark #p07-studio-ai-panel strong,
      html.p07-dark #p07-studio-ai-panel label {
        color: #EFE8E0 !important;
      }
      html.p07-dark #p07-visitor-ai-box input,
      html.p07-dark #p07-studio-ai-panel input {
        background: #2F1C12 !important;
        color: #EFE8E0 !important;
        border: 1px solid #6B4735 !important;
      }
      html.p07-dark #p07-visitor-ai-box input::placeholder,
      html.p07-dark #p07-studio-ai-panel input::placeholder {
        color: #B6A496 !important;
      }
      html.p07-dark #p07-visitor-ai-box button,
      html.p07-dark #p07-studio-ai-panel button {
        background: #321E14 !important;
        color: #EFE8E0 !important;
        border: 1px solid #6B4735 !important;
      }
      html.p07-dark #p07-vis-ai-msgs > div,
      html.p07-dark #p07-mgr-chat-logs > div,
      html.p07-dark #p07-mgr-visitor-logs > div,
      html.p07-dark #p07-mgr-garment-preview {
        background: #2A1910 !important;
        color: #EFE8E0 !important;
        border: 1px solid #4A2F21 !important;
      }

      /* MINIMAL DARK (MATERIAL 3) OVERRIDES FOR 7I */
      html.p07-m3 #p07-visitor-ai-launcher {
        background: #1E1E1E !important;
        color: #E8E3DE !important;
        border: 1px solid rgba(255, 255, 255, 0.28) !important;
      }
      html.p07-m3 #p07-visitor-ai-box,
      html.p07-m3 #p07-studio-ai-panel {
        background: #181818 !important;
        color: #E8E3DE !important;
        border: 1px solid rgba(255, 255, 255, 0.22) !important;
      }
      html.p07-m3 #p07-visitor-ai-box div,
      html.p07-m3 #p07-visitor-ai-box span,
      html.p07-m3 #p07-visitor-ai-box p,
      html.p07-m3 #p07-visitor-ai-box h3,
      html.p07-m3 #p07-visitor-ai-box strong,
      html.p07-m3 #p07-studio-ai-panel div,
      html.p07-m3 #p07-studio-ai-panel span,
      html.p07-m3 #p07-studio-ai-panel p,
      html.p07-m3 #p07-studio-ai-panel h3,
      html.p07-m3 #p07-studio-ai-panel strong,
      html.p07-m3 #p07-studio-ai-panel label {
        color: #E8E3DE !important;
      }
      html.p07-m3 #p07-visitor-ai-box input,
      html.p07-m3 #p07-studio-ai-panel input {
        background: #242424 !important;
        color: #F2EEE9 !important;
        border: 1px solid rgba(255, 255, 255, 0.28) !important;
      }
      html.p07-m3 #p07-visitor-ai-box input::placeholder,
      html.p07-m3 #p07-studio-ai-panel input::placeholder {
        color: #A5A09B !important;
      }
      html.p07-m3 #p07-visitor-ai-box button,
      html.p07-m3 #p07-studio-ai-panel button {
        background: #222222 !important;
        color: #F2EEE9 !important;
        border: 1px solid rgba(255, 255, 255, 0.28) !important;
      }
      html.p07-m3 #p07-vis-ai-msgs > div,
      html.p07-m3 #p07-mgr-chat-logs > div,
      html.p07-m3 #p07-mgr-visitor-logs > div,
      html.p07-m3 #p07-mgr-garment-preview {
        background: #222222 !important;
        color: #E8E3DE !important;
        border: 1px solid rgba(255, 255, 255, 0.16) !important;
      }
    `;
    document.head.appendChild(style);
  }

  function mountVisitorConcierge() {
    if (document.getElementById("p07-visitor-ai-launcher")) return;
    injectAiStyles();

    const launcher = document.createElement("button");
    launcher.id = "p07-visitor-ai-launcher";
    launcher.type = "button";
    launcher.textContent = "7I";
    launcher.title = "7I";

    const box = document.createElement("div");
    box.id = "p07-visitor-ai-box";
    box.innerHTML = `
      <div style="padding:12px 16px;border-bottom:1px solid rgba(128,128,128,0.28);display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-family:Georgia,serif;font-size:15px;letter-spacing:0.14em;text-transform:uppercase;">7I</strong>
        <button id="p07-vis-ai-close" type="button" style="border:none !important;background:transparent !important;font-size:16px;cursor:pointer;padding:2px 6px;">✕</button>
      </div>
      <div id="p07-vis-ai-msgs" style="padding:12px;overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:8px;font-size:13px;min-height:200px;">
        <div style="padding:9px 12px;border-radius:12px;">Ask about pieces, sizes, or delivery.</div>
      </div>
      <form id="p07-vis-ai-form" style="padding:10px;border-top:1px solid rgba(128,128,128,0.28);display:flex;gap:6px;">
        <input id="p07-vis-ai-input" type="text" placeholder="Message..." style="flex:1;padding:8px 13px;font-size:12px;outline:none;" />
        <button type="submit" style="padding:8px 14px;font-size:11px;font-weight:700;text-transform:uppercase;cursor:pointer;">Send</button>
      </form>
    `;

    document.body.append(launcher, box);

    const msgsEl = document.getElementById("p07-vis-ai-msgs");
    const formEl = document.getElementById("p07-vis-ai-form");
    const inputEl = document.getElementById("p07-vis-ai-input");

    function toggle7IBox() {
      box.style.display = box.style.display === "flex" ? "none" : "flex";
    }

    launcher.onclick = toggle7IBox;
    document.getElementById("p07-vis-ai-close").onclick = () => { box.style.display = "none"; };

    document.querySelectorAll("button, span").forEach((el) => {
      if (el.id === "p07-visitor-ai-launcher" || el.closest("#p07-visitor-ai-box")) return;
      if ((el.textContent || "").trim() === "7I") {
        el.style.cursor = "pointer";
        el.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          toggle7IBox();
        };
      }
    });

    function appendVisitorBubble(text, isUser) {
      const bubble = document.createElement("div");
      bubble.style.cssText = isUser
        ? "align-self:flex-end;max-width:84%;padding:8px 12px;border-radius:12px;font-weight:600;"
        : "align-self:flex-start;max-width:88%;padding:8px 12px;border-radius:12px;";
      bubble.textContent = text;
      msgsEl.appendChild(bubble);
      msgsEl.scrollTop = msgsEl.scrollHeight;
    }

    formEl.onsubmit = async (e) => {
      e.preventDefault();
      const text = inputEl.value.trim();
      if (!text) return;
      inputEl.value = "";
      appendVisitorBubble(text, true);

      const typing = document.createElement("div");
      typing.style.cssText = "font-size:11px;padding:4px 8px;";
      typing.textContent = "...";
      msgsEl.appendChild(typing);

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "visitor", message: text, locationText: window.P07Delivery?.locationText || "" })
        });
        const data = await res.json();
        typing.remove();
        appendVisitorBubble(data.reply || data.error || "Try again.", false);
      } catch (err) {
        typing.remove();
        appendVisitorBubble("Offline.", false);
      }
    };
  }

  function mountStudioAiTab() {
    if (document.getElementById("p07-studio-ai-tab")) return;
    const dzTabBtn = document.getElementById("p07-studio-dz-tab");
    const settingsBtn = Array.from(document.querySelectorAll("button")).find((b) =>
      (b.textContent || "").toUpperCase().includes("MARKETPLACE SETTINGS")
    );
    const anchorBtn = dzTabBtn || settingsBtn;
    if (!anchorBtn || !anchorBtn.parentElement) return;

    const tabBar = anchorBtn.parentElement;
    const studioHeaderCard = tabBar.parentElement;
    if (!studioHeaderCard || !studioHeaderCard.parentElement) return;

    const aiTabBtn = document.createElement("button");
    aiTabBtn.id = "p07-studio-ai-tab";
    aiTabBtn.type = "button";
    aiTabBtn.className = anchorBtn.className;
    aiTabBtn.textContent = "6. 7I AI & INBOX";
    aiTabBtn.style.cssText =
      "background:#E7DDD0;color:#321E14;border:1px solid #C6B69E;border-radius:999px;padding:12px 20px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;cursor:pointer;";

    const viewBtn = Array.from(tabBar.querySelectorAll("button")).find((b) =>
      (b.textContent || "").toUpperCase().includes("VIEW STOREFRONT")
    );
    viewBtn ? tabBar.insertBefore(aiTabBtn, viewBtn) : tabBar.appendChild(aiTabBtn);

    const panel = document.createElement("div");
    panel.id = "p07-studio-ai-panel";
    panel.style.display = "none";
    studioHeaderCard.insertAdjacentElement("afterend", panel);

    let pendingImageBase64 = null;
    let lastSuggestedGarment = null;

    function getAdminPin() {
      let pin = sessionStorage.getItem("p07_admin_pass") || "";
      if (!pin) {
        pin = prompt("Atelier PIN:") || "";
        if (pin) sessionStorage.setItem("p07_admin_pass", pin);
      }
      return pin;
    }

    async function loadPrivateHistory() {
      const pin = getAdminPin();
      if (!pin) return;
      const visitorListEl = document.getElementById("p07-mgr-visitor-logs");
      const mgrListEl = document.getElementById("p07-mgr-chat-logs");
      if (!visitorListEl || !mgrListEl) return;

      const res = await fetch("/api/ai/history", { headers: { "x-admin-pin": pin } });
      if (res.status === 401) {
        sessionStorage.removeItem("p07_admin_pass");
        visitorListEl.innerHTML = `<div style="font-size:12px;">Invalid PIN.</div>`;
        return;
      }

      const data = await res.json();
      const vLogs = data.visitorLogs || [];
      const mLogs = data.managerLogs || [];

      visitorListEl.innerHTML = vLogs.length
        ? vLogs
            .map(
              (v) => `
            <div style="padding:10px;border-radius:12px;font-size:12px;">
              <div style="font-size:10px;font-weight:700;margin-bottom:3px;">${v.location || "Visitor"} • ${new Date(v.createdAt).toLocaleTimeString()}</div>
              <div style="font-weight:700;">Q: ${v.userMessage}</div>
              <div>A: ${v.aiReply}</div>
            </div>`
            )
            .join("")
        : `<div style="font-size:12px;">No visitor logs yet.</div>`;

      mgrListEl.innerHTML = mLogs.length
        ? mLogs
            .slice()
            .reverse()
            .map(
              (m) => `
            <div style="padding:10px;border-radius:12px;font-size:12px;">
              <div style="font-weight:700;">You: ${m.userMessage}</div>
              <div style="white-space:pre-wrap;">7I: ${m.aiReply}</div>
            </div>`
            )
            .join("")
        : `<div style="padding:10px;border-radius:12px;font-size:12px;">Describe a garment or attach a photo to draft an item.</div>`;
      mgrListEl.scrollTop = mgrListEl.scrollHeight;
    }

    function renderStudioAiPanel() {
      panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:16px;">
          <h3 style="margin:0;font-size:20px;font-weight:700;">7I AI &amp; Visitor Log</h3>
          <button id="p07-ai-refresh-btn" type="button" style="padding:8px 14px;font-size:10px;font-weight:700;text-transform:uppercase;cursor:pointer;">Refresh</button>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:16px;">
          <div style="border:1px solid rgba(128,128,128,0.3);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:10px;">
            <strong style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;">Add Clothes via 7I</strong>
            <div id="p07-mgr-chat-logs" style="max-height:280px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;"></div>
            <div id="p07-mgr-garment-preview" style="display:none;padding:12px;border-radius:12px;font-size:12px;"></div>
            <div style="display:flex;align-items:center;gap:8px;">
              <label for="p07-mgr-ai-photo" style="border:1px solid rgba(128,128,128,0.45);border-radius:999px;padding:6px 12px;font-size:10px;font-weight:700;text-transform:uppercase;cursor:pointer;">+ Photo</label>
              <input id="p07-mgr-ai-photo" type="file" accept="image/*" style="display:none;" />
              <span id="p07-mgr-photo-name" style="font-size:11px;">No photo</span>
            </div>
            <div style="display:flex;gap:6px;">
              <input id="p07-mgr-ai-input" type="text" placeholder="Item details..." style="flex:1;padding:9px 13px;font-size:12px;" />
              <button id="p07-mgr-ai-send" type="button" style="padding:9px 16px;font-size:11px;font-weight:700;text-transform:uppercase;cursor:pointer;">Send</button>
            </div>
          </div>

          <div style="border:1px solid rgba(128,128,128,0.3);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:10px;">
            <strong style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;">Private Visitor 7I History</strong>
            <div id="p07-mgr-visitor-logs" style="max-height:380px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
              <div style="font-size:12px;">Loading...</div>
            </div>
          </div>
        </div>
      `;

      document.getElementById("p07-ai-refresh-btn").onclick = loadPrivateHistory;

      const photoInp = document.getElementById("p07-mgr-ai-photo");
      const photoNameEl = document.getElementById("p07-mgr-photo-name");
      photoInp.onchange = async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        photoNameEl.textContent = f.name;
        pendingImageBase64 = await fileToBase64(f);
      };

      const sendBtn = document.getElementById("p07-mgr-ai-send");
      const promptInp = document.getElementById("p07-mgr-ai-input");
      const previewBox = document.getElementById("p07-mgr-garment-preview");

      async function sendManagerPrompt() {
        const msg = promptInp.value.trim();
        if (!msg && !pendingImageBase64) return;
        const pin = getAdminPin();
        if (!pin) return;

        sendBtn.disabled = true;
        sendBtn.textContent = "...";

        try {
          const res = await fetch("/api/ai/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mode: "manager", pin, message: msg, imageBase64: pendingImageBase64 })
          });
          const data = await res.json();
          if (!res.ok) { alert(data.error || "Failed."); return; }

          promptInp.value = "";
          await loadPrivateHistory();

          if (data.suggestedGarment) {
            lastSuggestedGarment = { ...data.suggestedGarment, imageBase64: pendingImageBase64 };
            previewBox.style.display = "block";
            previewBox.innerHTML = `
              <div style="font-weight:700;">${lastSuggestedGarment.title} • KES ${lastSuggestedGarment.price}</div>
              <div style="font-size:11px;margin:4px 0 8px;">${lastSuggestedGarment.description}</div>
              <button id="p07-publish-ai-garment" type="button" style="padding:7px 14px;font-size:10px;font-weight:700;text-transform:uppercase;cursor:pointer;">Publish Item</button>
            `;

            document.getElementById("p07-publish-ai-garment").onclick = async () => {
              const btn = document.getElementById("p07-publish-ai-garment");
              btn.disabled = true;
              btn.textContent = "Saving...";

              let imageUrl = "manu.jpeg";
              if (lastSuggestedGarment.imageBase64) {
                const upRes = await fetch("/api/upload", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ imageData: lastSuggestedGarment.imageBase64, filename: lastSuggestedGarment.title })
                });
                const upData = await upRes.json();
                if (upData.url) imageUrl = upData.url;
              }

              await fetch("/api/products", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  title: lastSuggestedGarment.title,
                  category: lastSuggestedGarment.category || "Knitwear",
                  price: Number(lastSuggestedGarment.price) || 15000,
                  piecesAvailable: Number(lastSuggestedGarment.piecesAvailable) || 3,
                  colors: lastSuggestedGarment.colors || [{ name: "Sand", hex: "#D8C3A5" }],
                  sizes: lastSuggestedGarment.sizes || ["S", "M", "L"],
                  description: lastSuggestedGarment.description || "",
                  image: imageUrl,
                  featured: false,
                  active: true
                })
              });

              btn.textContent = "✓ Published";
              pendingImageBase64 = null;
              photoNameEl.textContent = "No photo";
            };
          } else {
            pendingImageBase64 = null;
            photoNameEl.textContent = "No photo";
          }
        } finally {
          sendBtn.disabled = false;
          sendBtn.textContent = "Send";
        }
      }

      sendBtn.onclick = sendManagerPrompt;
      promptInp.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); sendManagerPrompt(); } };
      loadPrivateHistory();
    }

    aiTabBtn.addEventListener("click", () => {
      renderStudioAiPanel();
      const dzPanel = document.getElementById("p07-studio-delivery-panel");
      if (dzPanel) dzPanel.style.display = "none";
      let sibling = panel.nextElementSibling;
      while (sibling) {
        if (sibling.id !== "p07-studio-delivery-panel") {
          sibling.dataset.p07PrevDisplay = sibling.style.display || "";
          sibling.style.display = "none";
        }
        sibling = sibling.nextElementSibling;
      }
      panel.style.display = "block";
      Array.from(tabBar.querySelectorAll("button")).forEach((b) => {
        if (b !== aiTabBtn && !(b.textContent || "").toUpperCase().includes("VIEW STOREFRONT")) {
          b.style.background = "#E7DDD0";
          b.style.color = "#321E14";
        }
      });
      aiTabBtn.style.background = "#321E14";
      aiTabBtn.style.color = "#EFE8E0";
    });

    Array.from(tabBar.querySelectorAll("button")).forEach((b) => {
      if (b === aiTabBtn) return;
      b.addEventListener("click", () => {
        panel.style.display = "none";
        aiTabBtn.style.background = "#E7DDD0";
        aiTabBtn.style.color = "#321E14";
        if (b.id !== "p07-studio-dz-tab") {
          let sibling = panel.nextElementSibling;
          while (sibling) {
            if (sibling.id !== "p07-studio-delivery-panel" && "p07PrevDisplay" in sibling.dataset) {
              sibling.style.display = sibling.dataset.p07PrevDisplay;
            }
            sibling = sibling.nextElementSibling;
          }
        }
      });
    });
  }

  document.readyState === "loading"
    ? document.addEventListener("DOMContentLoaded", () => { mountVisitorConcierge(); mountStudioAiTab(); })
    : (mountVisitorConcierge(), mountStudioAiTab());

  new MutationObserver(mountStudioAiTab).observe(document.body, { childList: true, subtree: true });
})();
