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
      #p07-visitor-ai-launcher {
        position: fixed;
        right: 20px;
        bottom: 20px;
        z-index: 9998;
        background: #FFFFFF !important;
        color: #000000 !important;
        border: 1.5px solid #000000 !important;
        border-radius: 999px;
        padding: 12px 18px;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        cursor: pointer;
        box-shadow: 0 10px 26px rgba(0, 0, 0, 0.18);
      }
      #p07-visitor-ai-box,
      #p07-studio-ai-panel {
        background: #FFFFFF !important;
        color: #000000 !important;
        border: 1.5px solid #D4D4D8 !important;
      }
      #p07-visitor-ai-box {
        position: fixed;
        right: 20px;
        bottom: 74px;
        width: min(360px, calc(100vw - 32px));
        max-height: 480px;
        z-index: 9998;
        border-radius: 20px;
        box-shadow: 0 18px 45px rgba(0, 0, 0, 0.22);
        display: none;
        flex-direction: column;
        overflow: hidden;
        font-family: system-ui, -apple-system, sans-serif;
      }
      #p07-studio-ai-panel {
        border-radius: 24px;
        padding: 24px;
        margin-top: 20px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
        font-family: system-ui, -apple-system, sans-serif;
      }
      #p07-visitor-ai-box div,
      #p07-visitor-ai-box span,
      #p07-visitor-ai-box p,
      #p07-visitor-ai-box h3,
      #p07-visitor-ai-box em,
      #p07-studio-ai-panel div,
      #p07-studio-ai-panel span,
      #p07-studio-ai-panel p,
      #p07-studio-ai-panel h3,
      #p07-studio-ai-panel label,
      #p07-studio-ai-panel em {
        background-color: transparent !important;
        color: #000000 !important;
      }
      #p07-visitor-ai-box input,
      #p07-studio-ai-panel input {
        background: #FFFFFF !important;
        color: #000000 !important;
        border: 1.5px solid #000000 !important;
      }
      #p07-visitor-ai-box input::placeholder,
      #p07-studio-ai-panel input::placeholder {
        color: #52525B !important;
      }
      #p07-visitor-ai-box button,
      #p07-studio-ai-panel button {
        background: #FFFFFF !important;
        color: #000000 !important;
        border: 1.5px solid #000000 !important;
      }
      #p07-visitor-ai-box button:hover,
      #p07-studio-ai-panel button:hover {
        background: #F4F4F5 !important;
      }
      #p07-vis-ai-msgs > div,
      #p07-mgr-chat-logs > div,
      #p07-mgr-visitor-logs > div,
      #p07-mgr-garment-preview {
        background: #F4F4F5 !important;
        color: #000000 !important;
        border: 1px solid #D4D4D8 !important;
      }
`;
    document.head.appendChild(style);
  }

  // 1. Front-End Storefront Concierge Widget (Logs go privately to Manager AI History)
  function mountVisitorConcierge() {
    if (document.getElementById("p07-visitor-ai-launcher")) return;
    injectAiStyles();

    const launcher = document.createElement("button");
    launcher.id = "p07-visitor-ai-launcher";
    launcher.type = "button";
    launcher.textContent = "✦ P07EN7IAL AI CONCIERGE";

    const box = document.createElement("div");
    box.id = "p07-visitor-ai-box";
    box.innerHTML = `
      <div style="padding:15px 18px;border-bottom:1px solid #E2D6C3;display:flex;justify-content:space-between;align-items:center;">
        <div>
          <div style="font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;opacity:0.7;">ATELIER CLIENT STYLIST</div>
          <div style="font-family:Georgia,'Times New Roman',serif;font-size:17px;">P07EN7IAL Concierge</div>
        </div>
        <button id="p07-vis-ai-close" type="button" style="background:transparent;border:none;font-size:18px;cursor:pointer;padding:2px 6px;">✕</button>
      </div>
      <div id="p07-vis-ai-msgs" style="padding:14px;overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:10px;font-size:13px;min-height:220px;">
        <div style="padding:10px 13px;border-radius:14px;background:#EFE7DA;line-height:1.45;">
          Welcome to P07EN7IAL. Ask me about available pieces, sizing, styling, or delivery to your area.
        </div>
      </div>
      <form id="p07-vis-ai-form" style="padding:12px;border-top:1px solid #E2D6C3;display:flex;gap:8px;">
        <input id="p07-vis-ai-input" type="text" placeholder="Ask about outfits, sizes, delivery..." style="flex:1;background:#F2ECE1;border:1px solid #D8C3A5;border-radius:999px;padding:9px 14px;font-size:12px;outline:none;" />
        <button type="submit" style="background:#321E14;color:#FAF6F0;border:none;border-radius:999px;padding:9px 16px;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;cursor:pointer;">
          Send
        </button>
      </form>
    `;

    document.body.append(launcher, box);

    const msgsEl = document.getElementById("p07-vis-ai-msgs");
    const formEl = document.getElementById("p07-vis-ai-form");
    const inputEl = document.getElementById("p07-vis-ai-input");

    launcher.addEventListener("click", () => {
      box.style.display = box.style.display === "flex" ? "none" : "flex";
    });
    document.getElementById("p07-vis-ai-close").addEventListener("click", () => {
      box.style.display = "none";
    });

    function appendVisitorBubble(text, isUser) {
      const bubble = document.createElement("div");
      bubble.style.cssText = isUser
        ? "align-self:flex-end;max-width:84%;padding:10px 13px;border-radius:14px;background:#321E14;color:#FAF6F0;line-height:1.45;"
        : "align-self:flex-start;max-width:88%;padding:10px 13px;border-radius:14px;background:#EFE7DA;line-height:1.45;";
      bubble.textContent = text;
      msgsEl.appendChild(bubble);
      msgsEl.scrollTop = msgsEl.scrollHeight;
    }

    formEl.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = inputEl.value.trim();
      if (!text) return;
      inputEl.value = "";
      appendVisitorBubble(text, true);

      const typing = document.createElement("div");
      typing.style.cssText = "font-size:11px;opacity:0.65;padding:4px 8px;";
      typing.textContent = "Concierge is typing...";
      msgsEl.appendChild(typing);
      msgsEl.scrollTop = msgsEl.scrollHeight;

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "visitor",
            message: text,
            locationText: window.P07Delivery?.locationText || ""
          })
        });
        const data = await res.json();
        typing.remove();
        appendVisitorBubble(data.reply || data.error || "Please try again shortly.", false);
      } catch (err) {
        typing.remove();
        appendVisitorBubble("Connection interrupted. Please try again.", false);
      }
    });
  }

  // 2. Private Manager Gemini AI & Visitor History Tab in Studio
  function mountStudioAiTab() {
    if (document.getElementById("p07-studio-ai-tab")) return;

    const allButtons = Array.from(document.querySelectorAll("button"));
    const dzTabBtn = document.getElementById("p07-studio-dz-tab");
    const settingsBtn = allButtons.find((b) =>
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
    aiTabBtn.textContent = "6. GEMINI AI & INBOX";
    aiTabBtn.style.cssText =
      "background:#FAF6F0;color:#321E14;border:1px solid #E2D6C3;border-radius:999px;padding:12px 22px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;cursor:pointer;box-shadow:0 4px 12px rgba(50,30,20,0.05);";

    const viewStorefrontBtn = Array.from(tabBar.querySelectorAll("button")).find((b) =>
      (b.textContent || "").toUpperCase().includes("VIEW STOREFRONT")
    );
    if (viewStorefrontBtn) {
      tabBar.insertBefore(aiTabBtn, viewStorefrontBtn);
    } else {
      tabBar.appendChild(aiTabBtn);
    }

    const panel = document.createElement("div");
    panel.id = "p07-studio-ai-panel";
    panel.style.display = "none";
    studioHeaderCard.insertAdjacentElement("afterend", panel);

    let pendingImageBase64 = null;
    let lastSuggestedGarment = null;

    function getAdminPin() {
      let pin = sessionStorage.getItem("p07_admin_pass") || "";
      if (!pin) {
        pin = prompt("Enter Atelier PIN (0798) to access Private Manager Gemini AI & History:") || "";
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

      const res = await fetch("/api/ai/history", {
        headers: { "x-admin-pin": pin }
      });

      if (res.status === 401) {
        sessionStorage.removeItem("p07_admin_pass");
        visitorListEl.innerHTML = `<div style="font-size:12px;color:#8A2424;">Invalid Atelier PIN. Click Refresh to try again.</div>`;
        return;
      }

      const data = await res.json();
      const vLogs = data.visitorLogs || [];
      const mLogs = data.managerLogs || [];

      visitorListEl.innerHTML = vLogs.length
        ? vLogs
            .map(
              (v) => `
            <div style="padding:12px;border-radius:14px;background:#FAF6F0;border:1px solid #EAE0D0;font-size:12px;">
              <div style="display:flex;justify-content:space-between;opacity:0.7;font-size:10px;font-weight:700;margin-bottom:5px;">
                <span>📍 ${v.location || "Visitor"}</span>
                <span>${new Date(v.createdAt).toLocaleString()}</span>
              </div>
              <div style="font-weight:700;margin-bottom:4px;">Client: "${v.userMessage}"</div>
              <div style="opacity:0.85;">Concierge AI: ${v.aiReply}</div>
            </div>`
            )
            .join("")
        : `<div style="font-size:12px;opacity:0.7;">No storefront visitor AI messages recorded yet.</div>`;

      mgrListEl.innerHTML = mLogs.length
        ? mLogs
            .slice()
            .reverse()
            .map(
              (m) => `
            <div style="padding:11px 14px;border-radius:14px;background:#FAF6F0;border:1px solid #EAE0D0;font-size:12px;">
              <div style="font-weight:700;margin-bottom:4px;">You: ${m.userMessage}</div>
              <div style="white-space:pre-wrap;line-height:1.45;">Gemini: ${m.aiReply}</div>
            </div>`
            )
            .join("")
        : `<div style="padding:12px;border-radius:14px;background:#FAF6F0;border:1px solid #EAE0D0;font-size:12px;">
            Ask Gemini to draft or add new garments (e.g. <em>"Create a dark brown tailored trench coat at KES 22,000 with 3 pieces in M, L, XL"</em>) or attach a clothing photo below.
          </div>`;
      mgrListEl.scrollTop = mgrListEl.scrollHeight;
    }

    function renderStudioAiPanel() {
      panel.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:20px;">
          <div>
            <div style="font-size:11px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;opacity:0.75;margin-bottom:6px;">
              PRIVATE ATELIER INTELLIGENCE
            </div>
            <h3 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:26px;font-weight:500;">
              Gemini AI Merchandiser &amp; Client Inquiry History
            </h3>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="p07-ai-refresh-btn" type="button" style="background:#FAF6F0;color:#321E14;border:1px solid #D8C3A5;border-radius:999px;padding:10px 18px;font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;cursor:pointer;">
              Refresh History
            </button>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:20px;">
          <!-- Left: Manager AI Merchandiser (Add Clothes) -->
          <div style="border:1px solid #EAE0D0;border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:12px;">
            <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;">
              ✦ Manager AI — Add Clothes &amp; Catalog Assistant
            </div>
            <div id="p07-mgr-chat-logs" style="max-height:310px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;"></div>

            <div id="p07-mgr-garment-preview" style="display:none;padding:14px;border-radius:16px;background:#EFE7DA;border:1px solid #D8C3A5;font-size:12px;"></div>

            <div style="display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;align-items:center;gap:8px;">
                <label for="p07-mgr-ai-photo" style="background:#FAF6F0;color:#321E14;border:1px solid #D8C3A5;border-radius:999px;padding:7px 14px;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;cursor:pointer;">
                  + Attach Garment Photo
                </label>
                <input id="p07-mgr-ai-photo" type="file" accept="image/*" style="display:none;" />
                <span id="p07-mgr-photo-name" style="font-size:11px;opacity:0.75;">No photo attached</span>
              </div>
              <div style="display:flex;gap:8px;">
                <input id="p07-mgr-ai-input" type="text" placeholder="Describe a piece to add, or ask Gemini..." style="flex:1;background:#F2ECE1;color:#321E14;border:1px solid #E2D6C3;border-radius:999px;padding:10px 15px;font-size:12px;" />
                <button id="p07-mgr-ai-send" type="button" style="background:#321E14;color:#FAF6F0;border:none;border-radius:999px;padding:10px 20px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;cursor:pointer;">
                  Ask AI
                </button>
              </div>
            </div>
          </div>

          <!-- Right: Private Front-End Visitor AI History -->
          <div style="border:1px solid #EAE0D0;border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:12px;">
            <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;">
              🔒 Private Front-End Visitor AI Log (Hidden from Public)
            </div>
            <div id="p07-mgr-visitor-logs" style="max-height:420px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;">
              <div style="font-size:12px;opacity:0.7;">Loading private visitor inquiries...</div>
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
        sendBtn.textContent = "Thinking...";

        try {
          const res = await fetch("/api/ai/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mode: "manager",
              pin,
              message: msg,
              imageBase64: pendingImageBase64
            })
          });

          const data = await res.json();
          if (!res.ok) {
            alert(data.error || "Gemini AI request failed.");
            return;
          }

          promptInp.value = "";
          await loadPrivateHistory();

          if (data.suggestedGarment) {
            lastSuggestedGarment = {
              ...data.suggestedGarment,
              imageBase64: pendingImageBase64
            };
            previewBox.style.display = "block";
            previewBox.innerHTML = `
              <div style="font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;margin-bottom:6px;">
                ✦ AI GARMENT DRAFT READY
              </div>
              <div style="font-weight:700;font-size:14px;">${lastSuggestedGarment.title} — KES ${lastSuggestedGarment.price}</div>
              <div style="font-size:11px;opacity:0.8;margin:4px 0;">Category: ${lastSuggestedGarment.category} • Stock: ${lastSuggestedGarment.piecesAvailable}</div>
              <div style="margin:6px 0 10px;">${lastSuggestedGarment.description}</div>
              <button id="p07-publish-ai-garment" type="button" style="background:#321E14;color:#FAF6F0;border:none;border-radius:999px;padding:9px 18px;font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;cursor:pointer;">
                Publish Garment Directly to Storefront
              </button>
            `;

            document.getElementById("p07-publish-ai-garment").onclick = async () => {
              const btn = document.getElementById("p07-publish-ai-garment");
              btn.disabled = true;
              btn.textContent = "Publishing to Cloud...";

              let imageUrl = "manu.jpeg";
              if (lastSuggestedGarment.imageBase64) {
                const upRes = await fetch("/api/upload", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    imageData: lastSuggestedGarment.imageBase64,
                    filename: lastSuggestedGarment.title
                  })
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
                  colors: lastSuggestedGarment.colors || [{ name: "Sand Beige", hex: "#D8C3A5" }],
                  sizes: lastSuggestedGarment.sizes || ["S", "M", "L"],
                  description: lastSuggestedGarment.description || "",
                  image: imageUrl,
                  featured: false,
                  active: true
                })
              });

              btn.textContent = "✓ Published to Live Storefront!";
              pendingImageBase64 = null;
              photoNameEl.textContent = "No photo attached";
            };
          } else {
            pendingImageBase64 = null;
            photoNameEl.textContent = "No photo attached";
          }
        } finally {
          sendBtn.disabled = false;
          sendBtn.textContent = "Ask AI";
        }
      }

      sendBtn.onclick = sendManagerPrompt;
      promptInp.onkeydown = (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          sendManagerPrompt();
        }
      };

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
          b.style.background = "#FAF6F0";
          b.style.color = "#321E14";
        }
      });
      aiTabBtn.style.background = "#321E14";
      aiTabBtn.style.color = "#FAF6F0";
    });

    Array.from(tabBar.querySelectorAll("button")).forEach((b) => {
      if (b === aiTabBtn) return;
      b.addEventListener("click", () => {
        panel.style.display = "none";
        aiTabBtn.style.background = "#FAF6F0";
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

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      mountVisitorConcierge();
      mountStudioAiTab();
    });
  } else {
    mountVisitorConcierge();
    mountStudioAiTab();
  }

  const obs = new MutationObserver(() => mountStudioAiTab());
  obs.observe(document.body, { childList: true, subtree: true });
})();
