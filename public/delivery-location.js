(function () {
  let DELIVERY_ZONES = [
    { name: "Nairobi CBD", keywords: ["nairobi central", "cbd", "upper hill", "ngara"], fee: "KES 250", eta: "Same-Day (2–4 hrs)" },
    { name: "Westlands / Kilimani / Lavington", keywords: ["westlands", "kilimani", "kileleshwa", "lavington", "parklands"], fee: "KES 300", eta: "Same-Day (2–4 hrs)" },
    { name: "Nairobi Metro", keywords: ["nairobi"], fee: "KES 350", eta: "Same-Day Delivery" },
    { name: "Mombasa", keywords: ["mombasa"], fee: "KES 600", eta: "Next-Day Courier" }
  ];

  let lastDetectedGeo = null;

  window.P07Delivery = {
    deliverable: true,
    locationText: "Detecting...",
    zone: "",
    fee: "",
    eta: "",
  };

  function matchZone(locality = "", city = "", subdivision = "", countryCode = "") {
    if (countryCode && countryCode.toUpperCase() !== "KE") {
      return {
        deliverable: false,
        label: "Outside Kenya — Delivery unavailable here",
        zone: "",
        fee: "",
        eta: "",
      };
    }

    const haystack = `${locality} ${city} ${subdivision}`.toLowerCase();
    const matched = DELIVERY_ZONES.find((z) =>
      (z.keywords || []).some((kw) => kw && haystack.includes(kw.toLowerCase().trim()))
    );

    if (matched) {
      return {
        deliverable: true,
        label: `Delivery Available • ${matched.eta} (${matched.fee})`,
        zone: matched.name,
        fee: matched.fee,
        eta: matched.eta,
      };
    }

    return {
      deliverable: false,
      label: "We do not deliver to this location yet",
      zone: locality || city || "Unknown area",
      fee: "",
      eta: "",
    };
  }

  function initDeliveryBar() {
    const bar = document.createElement("div");
    bar.id = "p07-delivery-bar";
    bar.style.cssText = [
      "background:#0a0a0a",
      "border-bottom:1px solid #262626",
      "color:#f5f5f5",
      "padding:10px 18px",
      "display:flex",
      "flex-wrap:wrap",
      "align-items:center",
      "justify-content:space-between",
      "gap:10px",
      "font-family:system-ui,-apple-system,sans-serif",
      "font-size:13px",
      "letter-spacing:0.03em",
      "position:relative",
      "z-index:9999",
    ].join(";");

    bar.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <span style="color:#d4af37;font-weight:700;">📍 YOUR LOCATION:</span>
        <span id="p07-loc-text" style="color:#e5e5e5;">Detecting location...</span>
        <span id="p07-loc-badge" style="padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600;background:rgba(212,175,55,0.12);color:#d4af37;border:1px solid rgba(212,175,55,0.3);">
          Checking delivery zone...
        </span>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <select id="p07-zone-select" style="background:#141414;color:#f5f5f5;border:1px solid #333;border-radius:6px;padding:5px 10px;font-size:12px;cursor:pointer;"></select>
        <button id="p07-gps-btn" type="button" style="background:transparent;color:#d4af37;border:1px solid #d4af37;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:600;cursor:pointer;">
          Use GPS
        </button>
        <button id="p07-admin-btn" type="button" title="Admin: Edit Delivery Locations & Prices" style="background:#18181b;color:#a1a1aa;border:1px solid #333;border-radius:6px;padding:5px 9px;font-size:12px;cursor:pointer;">
          ⚙ Admin
        </button>
      </div>
    `;

    document.body.prepend(bar);

    const locTextEl = document.getElementById("p07-loc-text");
    const badgeEl = document.getElementById("p07-loc-badge");
    const selectEl = document.getElementById("p07-zone-select");
    const gpsBtn = document.getElementById("p07-gps-btn");
    const adminBtn = document.getElementById("p07-admin-btn");

    function renderZoneOptions() {
      selectEl.innerHTML =
        `<option value="">Switch delivery area...</option>` +
        DELIVERY_ZONES.map((z) => `<option value="${z.name.replace(/"/g, "&quot;")}">${z.name} (${z.fee})</option>`).join("") +
        `<option value="OUTSIDE">Other Location (Outside Zone)</option>`;
    }

    function updateUI(locationLabel, result) {
      locTextEl.textContent = locationLabel;
      window.P07Delivery = {
        deliverable: result.deliverable,
        locationText: locationLabel,
        zone: result.zone,
        fee: result.fee,
        eta: result.eta,
      };

      if (result.deliverable) {
        badgeEl.textContent = `✓ ${result.label}`;
        badgeEl.style.background = "rgba(34, 197, 94, 0.15)";
        badgeEl.style.color = "#4ade80";
        badgeEl.style.borderColor = "rgba(74, 222, 128, 0.35)";
      } else {
        badgeEl.textContent = `✕ ${result.label}`;
        badgeEl.style.background = "rgba(239, 68, 68, 0.15)";
        badgeEl.style.color = "#f87171";
        badgeEl.style.borderColor = "rgba(248, 113, 113, 0.35)";
      }

      window.dispatchEvent(new CustomEvent("p07:location-updated", { detail: window.P07Delivery }));
    }

    async function loadZonesFromServer() {
      try {
        const res = await fetch("/api/delivery-zones", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            DELIVERY_ZONES = data;
          }
        }
      } catch (e) {}
      renderZoneOptions();
      if (lastDetectedGeo) {
        const result = matchZone(
          lastDetectedGeo.locality,
          lastDetectedGeo.city,
          lastDetectedGeo.principalSubdivision,
          lastDetectedGeo.countryCode
        );
        updateUI(lastDetectedGeo.place || "Location detected", result);
      }
    }

    async function reverseGeocode(url) {
      try {
        const res = await fetch(url);
        const data = await res.json();
        const place = [data.locality, data.city, data.countryName].filter(Boolean).join(", ");
        lastDetectedGeo = { ...data, place };
        const result = matchZone(data.locality, data.city, data.principalSubdivision, data.countryCode);
        updateUI(place || "Location detected", result);
      } catch (err) {
        locTextEl.textContent = "Select your delivery area →";
        badgeEl.textContent = "Choose zone to verify delivery";
      }
    }

    function detectLocation() {
      locTextEl.textContent = "Detecting location...";
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            reverseGeocode(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
            );
          },
          () => {
            reverseGeocode("https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=en");
          },
          { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
        );
      } else {
        reverseGeocode("https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=en");
      }
    }

    selectEl.addEventListener("change", (e) => {
      const val = e.target.value;
      if (!val) return;
      if (val === "OUTSIDE") {
        updateUI("Outside Covered Delivery Zones", {
          deliverable: false,
          label: "We do not deliver to this location yet",
          zone: "Outside Zone",
          fee: "",
          eta: "",
        });
        return;
      }
      const found = DELIVERY_ZONES.find((z) => z.name === val);
      if (found) {
        updateUI(`${found.name}, Kenya`, {
          deliverable: true,
          label: `Delivery Available • ${found.eta} (${found.fee})`,
          zone: found.name,
          fee: found.fee,
          eta: found.eta,
        });
      }
    });

    gpsBtn.addEventListener("click", detectLocation);

    // --- Admin Delivery Locations & Pricing Modal ---
    function openAdminModal() {
      let pass = sessionStorage.getItem("p07_admin_pass");
      if (!pass) {
        pass = prompt("Enter Admin Password to manage delivery zones & prices:");
        if (!pass) return;
      }

      const existing = document.getElementById("p07-admin-modal");
      if (existing) existing.remove();

      const overlay = document.createElement("div");
      overlay.id = "p07-admin-modal";
      overlay.style.cssText =
        "position:fixed;inset:0;background:rgba(0,0,0,0.82);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;";

      const draft = JSON.parse(JSON.stringify(DELIVERY_ZONES));

      overlay.innerHTML = `
        <div style="background:#111;border:1px solid #d4af37;border-radius:12px;max-width:780px;width:100%;max-height:88vh;display:flex;flex-direction:column;color:#f5f5f5;overflow:hidden;">
          <div style="padding:16px 20px;border-bottom:1px solid #262626;display:flex;justify-content:space-between;align-items:center;">
            <div>
              <h3 style="margin:0;color:#d4af37;font-size:16px;">P07EN7IAL Delivery Locations & Pricing</h3>
              <p style="margin:4px 0 0;font-size:12px;color:#a1a1aa;">Edit areas, auto-detect keywords (comma-separated), fees, and delivery times.</p>
            </div>
            <button id="p07-close-modal" type="button" style="background:transparent;border:none;color:#a1a1aa;font-size:20px;cursor:pointer;">✕</button>
          </div>

          <div id="p07-zones-list" style="padding:16px 20px;overflow-y:auto;display:flex;flex-direction:column;gap:12px;"></div>

          <div style="padding:14px 20px;border-top:1px solid #262626;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;background:#0a0a0a;">
            <div style="display:flex;gap:8px;">
              <button id="p07-add-zone" type="button" style="background:#1f1f23;color:#f5f5f5;border:1px solid #444;border-radius:6px;padding:8px 12px;font-size:12px;cursor:pointer;">
                + Add Location
              </button>
              <button id="p07-copy-json" type="button" style="background:#1f1f23;color:#d4af37;border:1px solid #444;border-radius:6px;padding:8px 12px;font-size:12px;cursor:pointer;">
                Copy JSON Backup
              </button>
            </div>
            <div style="display:flex;align-items:center;gap:10px;">
              <span id="p07-save-status" style="font-size:12px;color:#a1a1aa;"></span>
              <button id="p07-save-zones" type="button" style="background:#d4af37;color:#0a0a0a;border:none;border-radius:6px;padding:8px 16px;font-size:13px;font-weight:700;cursor:pointer;">
                Save & Publish Live
              </button>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(overlay);
      const listEl = document.getElementById("p07-zones-list");
      const statusEl = document.getElementById("p07-save-status");

      function renderRows() {
        listEl.innerHTML = "";
        draft.forEach((zone, idx) => {
          const row = document.createElement("div");
          row.style.cssText =
            "background:#18181b;border:1px solid #2e2e32;border-radius:8px;padding:12px;display:grid;grid-template-columns:1.2fr 1.5fr 0.8fr 1fr auto;gap:8px;align-items:center;";

          const nameInp = document.createElement("input");
          nameInp.placeholder = "Location Name (e.g. Ruaka)";
          nameInp.value = zone.name || "";
          nameInp.style.cssText = "background:#0a0a0a;color:#fff;border:1px solid #333;border-radius:5px;padding:7px;font-size:12px;";
          nameInp.oninput = (e) => { draft[idx].name = e.target.value; };

          const kwInp = document.createElement("input");
          kwInp.placeholder = "Keywords (e.g. ruaka, two rivers)";
          kwInp.value = (zone.keywords || []).join(", ");
          kwInp.style.cssText = "background:#0a0a0a;color:#fff;border:1px solid #333;border-radius:5px;padding:7px;font-size:12px;";
          kwInp.oninput = (e) => {
            draft[idx].keywords = e.target.value.split(",").map((s) => s.trim()).filter(Boolean);
          };

          const feeInp = document.createElement("input");
          feeInp.placeholder = "Fee (KES 350)";
          feeInp.value = zone.fee || "";
          feeInp.style.cssText = "background:#0a0a0a;color:#d4af37;font-weight:600;border:1px solid #333;border-radius:5px;padding:7px;font-size:12px;";
          feeInp.oninput = (e) => { draft[idx].fee = e.target.value; };

          const etaInp = document.createElement("input");
          etaInp.placeholder = "ETA (Same-Day)";
          etaInp.value = zone.eta || "";
          etaInp.style.cssText = "background:#0a0a0a;color:#fff;border:1px solid #333;border-radius:5px;padding:7px;font-size:12px;";
          etaInp.oninput = (e) => { draft[idx].eta = e.target.value; };

          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.textContent = "✕";
          delBtn.title = "Remove location";
          delBtn.style.cssText = "background:rgba(239,68,68,0.15);color:#f87171;border:1px solid rgba(248,113,113,0.3);border-radius:5px;padding:6px 9px;cursor:pointer;font-size:12px;";
          delBtn.onclick = () => {
            draft.splice(idx, 1);
            renderRows();
          };

          row.append(nameInp, kwInp, feeInp, etaInp, delBtn);
          listEl.appendChild(row);
        });
      }

      renderRows();

      document.getElementById("p07-close-modal").onclick = () => overlay.remove();
      document.getElementById("p07-add-zone").onclick = () => {
        draft.push({ name: "", keywords: [], fee: "KES 350", eta: "Same-Day Delivery" });
        renderRows();
        listEl.scrollTop = listEl.scrollHeight;
      };

      document.getElementById("p07-copy-json").onclick = () => {
        navigator.clipboard?.writeText(JSON.stringify(draft, null, 2));
        statusEl.style.color = "#4ade80";
        statusEl.textContent = "Copied JSON to clipboard!";
      };

      document.getElementById("p07-save-zones").onclick = async () => {
        const cleaned = draft.filter((z) => z.name && z.name.trim());
        statusEl.style.color = "#d4af37";
        statusEl.textContent = "Saving...";

        try {
          const res = await fetch("/api/delivery-zones", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-admin-password": pass,
            },
            body: JSON.stringify({ zones: cleaned }),
          });

          if (res.status === 401) {
            sessionStorage.removeItem("p07_admin_pass");
            statusEl.style.color = "#f87171";
            statusEl.textContent = "Wrong admin password.";
            return;
          }

          if (!res.ok) throw new Error("Save failed");

          sessionStorage.setItem("p07_admin_pass", pass);
          DELIVERY_ZONES = cleaned;
          renderZoneOptions();
          if (lastDetectedGeo) {
            const result = matchZone(
              lastDetectedGeo.locality,
              lastDetectedGeo.city,
              lastDetectedGeo.principalSubdivision,
              lastDetectedGeo.countryCode
            );
            updateUI(lastDetectedGeo.place || "Location detected", result);
          }
          statusEl.style.color = "#4ade80";
          statusEl.textContent = "Saved live!";
        } catch (err) {
          statusEl.style.color = "#f87171";
          statusEl.textContent = "Error saving zones.";
        }
      };
    }

    adminBtn.addEventListener("click", openAdminModal);

    // Block checkout/order clicks when outside delivery zones
    document.addEventListener(
      "click",
      (e) => {
        const btn = e.target.closest("button, a");
        if (!btn) return;
        const label = (btn.textContent || "").toLowerCase();
        const isOrderAction =
          label.includes("checkout") ||
          label.includes("place order") ||
          label.includes("complete order") ||
          label.includes("order via whatsapp");

        if (isOrderAction && !window.P07Delivery.deliverable) {
          e.preventDefault();
          e.stopImmediatePropagation();
          alert(
            `Sorry, P07EN7IAL does not deliver to "${window.P07Delivery.locationText}" yet. Please switch to a supported delivery area at the top bar.`
          );
        }
      },
      true
    );

    renderZoneOptions();
    loadZonesFromServer();
    detectLocation();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initDeliveryBar);
  } else {
    initDeliveryBar();
  }
})();
