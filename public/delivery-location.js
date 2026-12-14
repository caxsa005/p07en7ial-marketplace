(function () {
  let DELIVERY_ZONES = [
    { name: "Nairobi CBD", keywords: ["nairobi central", "cbd", "upper hill", "ngara"], fee: "KES 250", eta: "Same-Day (2–4 hrs)" },
    { name: "Westlands / Kilimani / Lavington", keywords: ["westlands", "kilimani", "kileleshwa", "lavington", "parklands", "hurlingham"], fee: "KES 300", eta: "Same-Day (2–4 hrs)" },
    { name: "Kasarani / Roysambu / Thika Rd", keywords: ["kasarani", "roysambu", "kahawa", "zimmerman", "garden estate", "muthaiga", "thika road"], fee: "KES 350", eta: "Same-Day (3–5 hrs)" },
    { name: "Eastlands / Kariobangi / Embakasi", keywords: ["kariobangi", "buruburu", "donholm", "umoja", "embakasi", "komarock", "kayole"], fee: "KES 350", eta: "Same-Day (3–5 hrs)" },
    { name: "South B / South C / Mombasa Rd", keywords: ["south b", "south c", "langata", "lang'ata", "syokimau", "mlolongo", "imara daima"], fee: "KES 350", eta: "Same-Day (3–5 hrs)" },
    { name: "Karen / Runda / Gigiri", keywords: ["karen", "runda", "gigiri", "rosslyn", "kiserian"], fee: "KES 450", eta: "Same-Day (3–5 hrs)" },
    { name: "Nairobi Metro (General)", keywords: ["nairobi"], fee: "KES 350", eta: "Same-Day Delivery" },
    { name: "Kiambu / Thika / Ruiru", keywords: ["kiambu", "thika", "ruiru", "juja", "kikuyu", "limuru"], fee: "KES 450", eta: "Same-Day / Next-Day" },
    { name: "Mombasa", keywords: ["mombasa", "nyali", "bamburi", "likoni", "changamwe"], fee: "KES 600", eta: "Next-Day Courier" },
    { name: "Kisumu", keywords: ["kisumu"], fee: "KES 600", eta: "Next-Day Courier" },
    { name: "Nakuru / Naivasha", keywords: ["nakuru", "naivasha"], fee: "KES 500", eta: "Next-Day Courier" },
    { name: "Eldoret", keywords: ["eldoret", "uasin gishu"], fee: "KES 600", eta: "Next-Day Courier" }
  ];

  let lastDetectedGeo = null;
  let currentTheme = localStorage.getItem("p07_theme") || "light";

  window.P07Delivery = {
    deliverable: true,
    locationText: "Detecting...",
    zone: "",
    fee: "",
    eta: "",
  };

  // 1. Inject Theme Stylesheet (Light stays identical; Dark switches to Dark Brown & White)
  function injectThemeStyles() {
    if (document.getElementById("p07-theme-styles")) return;
    const style = document.createElement("style");
    style.id = "p07-theme-styles";
    style.textContent = `
      html.p07-dark,
      html.p07-dark body {
        background-color: #1C110B !important;
        color: #FFFFFF !important;
      }

      html.p07-dark main,
      html.p07-dark section,
      html.p07-dark header,
      html.p07-dark nav,
      html.p07-dark footer,
      html.p07-dark article,
      html.p07-dark aside,
      html.p07-dark [class*="bg-"],
      html.p07-dark [class*="card"],
      html.p07-dark [class*="modal"],
      html.p07-dark [class*="drawer"],
      html.p07-dark [class*="panel"],
      html.p07-dark [class*="studio"],
      html.p07-dark [class*="container"] {
        background-color: #261710 !important;
        color: #FFFFFF !important;
        border-color: #462D20 !important;
      }

      html.p07-dark body > div:not(#p07-delivery-bar):not(#p07-theme-footer) {
        background-color: #1C110B !important;
        color: #FFFFFF !important;
      }

      html.p07-dark h1,
      html.p07-dark h2,
      html.p07-dark h3,
      html.p07-dark h4,
      html.p07-dark h5,
      html.p07-dark h6,
      html.p07-dark p,
      html.p07-dark span,
      html.p07-dark label,
      html.p07-dark a,
      html.p07-dark li,
      html.p07-dark td,
      html.p07-dark th,
      html.p07-dark strong,
      html.p07-dark small,
      html.p07-dark div {
        color: #FFFFFF !important;
      }

      html.p07-dark input,
      html.p07-dark select,
      html.p07-dark textarea {
        background-color: #362218 !important;
        color: #FFFFFF !important;
        border: 1px solid #593A2A !important;
      }

      html.p07-dark input::placeholder,
      html.p07-dark textarea::placeholder {
        color: rgba(255, 255, 255, 0.62) !important;
      }

      html.p07-dark button {
        background-color: #3B2418 !important;
        color: #FFFFFF !important;
        border: 1px solid #6B4735 !important;
      }

      html.p07-dark button:hover {
        background-color: #4D3021 !important;
      }

      html.p07-dark img,
      html.p07-dark canvas,
      html.p07-dark svg {
        filter: none !important;
      }

      
/* === SYSTEM-WIDE DIMMED WHITE SURFACES FOR DARK BROWN THEME === */
html.p07-dark,
html.p07-dark body {
  background: #160E09 !important;
  background-color: #160E09 !important;
  color: #DFD3C3 !important;
}

/* Override pure white cards, modals, badges & studio surfaces */
html.p07-dark .garment-card,
html.p07-dark .concierge-card,
html.p07-dark .modal-sheet,
html.p07-dark .admin-panel,
html.p07-dark .admin-topbar,
html.p07-dark .drop-pill-emboss,
html.p07-dark .scarcity-badge,
html.p07-dark .sand-pill,
html.p07-dark .acquire-btn,
html.p07-dark .dune-summon-btn,
html.p07-dark .inventory-row,
html.p07-dark .brand-preview-box,
html.p07-dark #p07-studio-delivery-panel,
html.p07-dark [style*="#FFFFFF"],
html.p07-dark [style*="#ffffff"],
html.p07-dark [style*="rgb(255, 255, 255)"],
html.p07-dark [style*="#FAF6F0"],
html.p07-dark [style*="#FCFBF8"] {
  background: #241710 !important;
  background-color: #241710 !important;
  color: #DFD3C3 !important;
  box-shadow: 0 18px 42px rgba(0, 0, 0, 0.55) !important;
}

/* Soften pure white text & inline white colors into warm muted ivory */
html.p07-dark h1, html.p07-dark h2, html.p07-dark h3, html.p07-dark h4,
html.p07-dark p, html.p07-dark span, html.p07-dark label, html.p07-dark a,
html.p07-dark div, html.p07-dark strong, html.p07-dark small,
html.p07-dark .hero-wordmark,
html.p07-dark .section-heading,
html.p07-dark .garment-title,
html.p07-dark .garment-price,
html.p07-dark .concierge-person {
  color: #DFD3C3 !important;
  text-shadow: none !important;
}

/* Dimmed form inputs, selects & textareas */
html.p07-dark input,
html.p07-dark select,
html.p07-dark textarea,
html.p07-dark .sand-input,
html.p07-dark .sand-select,
html.p07-dark .sand-textarea,
html.p07-dark .mini-input,
html.p07-dark .p07-dz-input {
  background: #2E1E15 !important;
  background-color: #2E1E15 !important;
  color: #DFD3C3 !important;
}

/* Dimmed buttons & active pills */
html.p07-dark button,
html.p07-dark .btn-dark,
html.p07-dark .btn-soft,
html.p07-dark .sand-pill.active,
html.p07-dark .concierge-number,
html.p07-dark #p07-theme-toggle-btn {
  background: #362318 !important;
  background-color: #362318 !important;
  color: #E6DACB !important;
}

html.p07-dark button:hover,
html.p07-dark .acquire-btn:hover:not(:disabled),
html.p07-dark .dune-summon-btn:hover {
  background: #472F21 !important;
  background-color: #472F21 !important;
  color: #EFE6DA !important;
}

/* Dimmed top location bar & bottom theme toggle bar */
html.p07-dark #p07-delivery-bar,
html.p07-dark #p07-theme-footer {
  background: #120B07 !important;
  background-color: #120B07 !important;
  color: #DFD3C3 !important;
}

/* Top Delivery Bar Theme Tokens */
      #p07-delivery-bar {
        background: #EFE7DA !important;
        border-bottom: 1px solid #D8C3A5 !important;
        color: #321E14 !important;
      }
      #p07-delivery-bar #p07-loc-label {
        color: #6E5644 !important;
      }
      #p07-delivery-bar #p07-loc-text {
        color: #321E14 !important;
      }
      #p07-delivery-bar #p07-zone-select {
        background: #FAF6F0 !important;
        color: #321E14 !important;
        border: 1px solid #D8C3A5 !important;
      }
      #p07-delivery-bar #p07-gps-btn {
        background: #321E14 !important;
        color: #FAF6F0 !important;
        border: 1px solid #321E14 !important;
      }

      html.p07-dark #p07-delivery-bar {
        background: #160D08 !important;
        border-bottom: 1px solid #3D271C !important;
        color: #FFFFFF !important;
      }
      html.p07-dark #p07-delivery-bar #p07-loc-label,
      html.p07-dark #p07-delivery-bar #p07-loc-text {
        color: #FFFFFF !important;
      }
      html.p07-dark #p07-delivery-bar #p07-zone-select {
        background: #2E1C13 !important;
        color: #FFFFFF !important;
        border: 1px solid #593A2A !important;
      }
      html.p07-dark #p07-delivery-bar #p07-gps-btn {
        background: #3B2418 !important;
        color: #FFFFFF !important;
        border: 1px solid #754E3A !important;
      }

      /* Studio Delivery Panel Styling */
      #p07-studio-delivery-panel {
        background: #FFFFFF;
        border-radius: 24px;
        padding: 28px;
        margin-top: 20px;
        box-shadow: 0 10px 30px rgba(50, 30, 20, 0.06);
        border: 1px solid #EAE0D0;
        color: #321E14;
      }
      #p07-studio-delivery-panel .p07-dz-input {
        background: #F2ECE1;
        color: #321E14;
        border: 1px solid #E2D6C3;
        border-radius: 14px;
        padding: 11px 14px;
        font-size: 13px;
        width: 100%;
        box-sizing: border-box;
      }
      #p07-studio-delivery-panel .p07-dz-btn-primary {
        background: #321E14;
        color: #FAF6F0;
        border: none;
        border-radius: 999px;
        padding: 11px 22px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        cursor: pointer;
      }
      #p07-studio-delivery-panel .p07-dz-btn-secondary {
        background: #FAF6F0;
        color: #321E14;
        border: 1px solid #D8C3A5;
        border-radius: 999px;
        padding: 11px 20px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        cursor: pointer;
      }
      html.p07-dark #p07-studio-delivery-panel {
        background: #261710 !important;
        border-color: #462D20 !important;
        color: #FFFFFF !important;
      }
      html.p07-dark #p07-studio-delivery-panel .p07-dz-input {
        background: #362218 !important;
        color: #FFFFFF !important;
        border-color: #593A2A !important;
      }

      /* Bottom Theme Toggle Footer */
      #p07-theme-footer {
        background: #EFE7DA;
        border-top: 1px solid #D8C3A5;
        padding: 26px 20px 34px;
        text-align: center;
        font-family: system-ui, -apple-system, sans-serif;
      }
      #p07-theme-toggle-btn {
        background: #321E14;
        color: #FAF6F0;
        border: 1px solid #321E14;
        border-radius: 999px;
        padding: 12px 24px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        cursor: pointer;
        box-shadow: 0 6px 18px rgba(50, 30, 20, 0.14);
        transition: transform 0.15s ease;
      }
      #p07-theme-toggle-btn:hover {
        transform: translateY(-1px);
      }
      html.p07-dark #p07-theme-footer {
        background: #160D08 !important;
        border-top: 1px solid #3D271C !important;
      }
      html.p07-dark #p07-theme-toggle-btn {
        background: #3B2418 !important;
        color: #FFFFFF !important;
        border: 1px solid #754E3A !important;
      }
    `;
    document.head.appendChild(style);
  }

  function applyTheme(theme) {
    currentTheme = theme === "dark" ? "dark" : "light";
    localStorage.setItem("p07_theme", currentTheme);
    document.documentElement.classList.toggle("p07-dark", currentTheme === "dark");
    const btn = document.getElementById("p07-theme-toggle-btn");
    if (btn) {
      btn.textContent =
        currentTheme === "dark"
          ? "☀ SWITCH TO LIGHT SAND THEME"
          : "☾ SWITCH TO DARK BROWN THEME";
    }
  }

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

  function initStorefrontEnhancements() {
    injectThemeStyles();
    applyTheme(currentTheme);

    // 2. Build Brand-Matched Top Delivery Location Bar (without standalone Admin button)
    const bar = document.createElement("div");
    bar.id = "p07-delivery-bar";
    bar.style.cssText = [
      "padding:10px 20px",
      "display:flex",
      "flex-wrap:wrap",
      "align-items:center",
      "justify-content:space-between",
      "gap:10px",
      "font-family:system-ui,-apple-system,sans-serif",
      "font-size:12px",
      "letter-spacing:0.04em",
      "position:relative",
      "z-index:999",
    ].join(";");

    bar.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <span id="p07-loc-label" style="font-weight:700;letter-spacing:0.12em;text-transform:uppercase;font-size:11px;">📍 DELIVERY LOCATION:</span>
        <span id="p07-loc-text" style="font-weight:600;">Detecting location...</span>
        <span id="p07-loc-badge" style="padding:4px 12px;border-radius:999px;font-size:11px;font-weight:600;background:#FAF6F0;color:#321E14;border:1px solid #D8C3A5;">
          Checking delivery zone...
        </span>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <select id="p07-zone-select" style="border-radius:999px;padding:6px 14px;font-size:12px;cursor:pointer;outline:none;"></select>
        <button id="p07-gps-btn" type="button" style="border-radius:999px;padding:6px 14px;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;cursor:pointer;">
          Use GPS
        </button>
      </div>
    `;

    document.body.prepend(bar);

    const locTextEl = document.getElementById("p07-loc-text");
    const badgeEl = document.getElementById("p07-loc-badge");
    const selectEl = document.getElementById("p07-zone-select");
    const gpsBtn = document.getElementById("p07-gps-btn");

    function renderZoneOptions() {
      selectEl.innerHTML =
        `<option value="">Switch delivery area...</option>` +
        DELIVERY_ZONES.map(
          (z) => `<option value="${z.name.replace(/"/g, "&quot;")}">${z.name} (${z.fee})</option>`
        ).join("") +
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

      const isDark = document.documentElement.classList.contains("p07-dark");
      if (result.deliverable) {
        badgeEl.textContent = `✓ ${result.label}`;
        badgeEl.style.setProperty("background", isDark ? "#1B3829" : "#E3EFE8", "important");
        badgeEl.style.setProperty("color", isDark ? "#DFD3C3" : "#1B4D36", "important");
        badgeEl.style.setProperty("border-color", isDark ? "#2F5E46" : "#B6D4C4", "important");
      } else {
        badgeEl.textContent = `✕ ${result.label}`;
        badgeEl.style.setProperty("background", isDark ? "#4A1C1C" : "#F8E5E5", "important");
        badgeEl.style.setProperty("color", isDark ? "#DFD3C3" : "#8A2424", "important");
        badgeEl.style.setProperty("border-color", isDark ? "#732D2D" : "#E4B7B7", "important");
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

    // 3. Merge Delivery Locations & Pricing into "Marketplace & Auto-Branding Studio"
    function mountStudioDeliveryTab() {
      if (document.getElementById("p07-studio-dz-tab")) return;

      const allButtons = Array.from(document.querySelectorAll("button"));
      const settingsBtn = allButtons.find((b) =>
        (b.textContent || "").toUpperCase().includes("MARKETPLACE SETTINGS")
      );
      if (!settingsBtn || !settingsBtn.parentElement) return;

      const tabBar = settingsBtn.parentElement;
      const studioHeaderCard = tabBar.parentElement;
      if (!studioHeaderCard || !studioHeaderCard.parentElement) return;

      const dzTabBtn = document.createElement("button");
      dzTabBtn.id = "p07-studio-dz-tab";
      dzTabBtn.type = "button";
      dzTabBtn.className = settingsBtn.className;
      dzTabBtn.textContent = "5. DELIVERY ZONES & FEES";
      dzTabBtn.style.cssText =
        "background:#FAF6F0;color:#321E14;border:1px solid #E2D6C3;border-radius:999px;padding:12px 22px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;cursor:pointer;box-shadow:0 4px 12px rgba(50,30,20,0.05);";

      const viewStorefrontBtn = Array.from(tabBar.querySelectorAll("button")).find((b) =>
        (b.textContent || "").toUpperCase().includes("VIEW STOREFRONT")
      );
      if (viewStorefrontBtn) {
        tabBar.insertBefore(dzTabBtn, viewStorefrontBtn);
      } else {
        tabBar.appendChild(dzTabBtn);
      }

      const panel = document.createElement("div");
      panel.id = "p07-studio-delivery-panel";
      panel.style.display = "none";
      studioHeaderCard.insertAdjacentElement("afterend", panel);

      let draft = JSON.parse(JSON.stringify(DELIVERY_ZONES));

      function renderStudioDeliveryPanel() {
        panel.innerHTML = `
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:20px;">
            <div>
              <div style="font-size:11px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;opacity:0.75;margin-bottom:6px;">
                LOGISTICS &amp; COVERAGE STUDIO
              </div>
              <h3 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:26px;font-weight:500;">
                Delivery Locations &amp; Pricing
              </h3>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button id="p07-dz-add" type="button" class="p07-dz-btn-secondary">+ Add Location</button>
              <button id="p07-dz-save" type="button" class="p07-dz-btn-primary">Save &amp; Publish Live</button>
            </div>
          </div>

          <p id="p07-dz-status" style="font-size:12px;margin:0 0 14px;min-height:18px;font-weight:600;"></p>
          <div id="p07-dz-rows" style="display:flex;flex-direction:column;gap:12px;"></div>
        `;

        const rowsContainer = document.getElementById("p07-dz-rows");
        const statusEl = document.getElementById("p07-dz-status");

        draft.forEach((zone, idx) => {
          const row = document.createElement("div");
          row.style.cssText =
            "display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;align-items:end;padding:14px;border-radius:18px;border:1px solid #EAE0D0;";

          row.innerHTML = `
            <div>
              <label style="display:block;font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;margin-bottom:6px;">Location Name</label>
              <input class="p07-dz-input" data-field="name" data-idx="${idx}" placeholder="e.g. Westlands / Kilimani" value="${(zone.name || "").replace(/"/g, "&quot;")}" />
            </div>
            <div>
              <label style="display:block;font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;margin-bottom:6px;">Auto-Detect Keywords</label>
              <input class="p07-dz-input" data-field="keywords" data-idx="${idx}" placeholder="westlands, kilimani" value="${(zone.keywords || []).join(", ").replace(/"/g, "&quot;")}" />
            </div>
            <div>
              <label style="display:block;font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;margin-bottom:6px;">Delivery Fee</label>
              <input class="p07-dz-input" data-field="fee" data-idx="${idx}" placeholder="KES 300" value="${(zone.fee || "").replace(/"/g, "&quot;")}" />
            </div>
            <div>
              <label style="display:block;font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;margin-bottom:6px;">Delivery Time</label>
              <input class="p07-dz-input" data-field="eta" data-idx="${idx}" placeholder="Same-Day (2–4 hrs)" value="${(zone.eta || "").replace(/"/g, "&quot;")}" />
            </div>
            <div style="display:flex;justify-content:flex-end;">
              <button type="button" data-del="${idx}" class="p07-dz-btn-secondary" style="padding:10px 14px;">Remove</button>
            </div>
          `;
          rowsContainer.appendChild(row);
        });

        rowsContainer.querySelectorAll("input").forEach((inp) => {
          inp.addEventListener("input", (e) => {
            const i = Number(e.target.dataset.idx);
            const field = e.target.dataset.field;
            if (field === "keywords") {
              draft[i].keywords = e.target.value
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);
            } else {
              draft[i][field] = e.target.value;
            }
          });
        });

        rowsContainer.querySelectorAll("button[data-del]").forEach((btn) => {
          btn.addEventListener("click", (e) => {
            const i = Number(e.target.dataset.del);
            draft.splice(i, 1);
            renderStudioDeliveryPanel();
          });
        });

        document.getElementById("p07-dz-add").onclick = () => {
          draft.push({ name: "", keywords: [], fee: "KES 350", eta: "Same-Day Delivery" });
          renderStudioDeliveryPanel();
        };

        document.getElementById("p07-dz-save").onclick = async () => {
          const cleaned = draft.filter((z) => z.name && z.name.trim());
          let pass = sessionStorage.getItem("p07_admin_pass") || "";

          async function submitZones(passwordToUse) {
            return fetch("/api/delivery-zones", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-admin-password": passwordToUse,
              },
              body: JSON.stringify({ zones: cleaned }),
            });
          }

          statusEl.textContent = "Saving delivery zones...";
          let res = await submitZones(pass);

          if (res.status === 401) {
            pass = prompt("Confirm Studio Admin Password to publish delivery fees:");
            if (!pass) {
              statusEl.textContent = "Save cancelled.";
              return;
            }
            res = await submitZones(pass);
          }

          if (!res.ok) {
            statusEl.textContent = "Could not save — please check your admin password.";
            return;
          }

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
          statusEl.textContent = "✓ Delivery locations & prices published live!";
        };
      }

      dzTabBtn.addEventListener("click", () => {
        draft = JSON.parse(JSON.stringify(DELIVERY_ZONES));
        renderStudioDeliveryPanel();

        // Hide sibling studio panels while viewing Delivery Zones
        let sibling = panel.nextElementSibling;
        while (sibling) {
          sibling.dataset.p07PrevDisplay = sibling.style.display || "";
          sibling.style.display = "none";
          sibling = sibling.nextElementSibling;
        }
        panel.style.display = "block";

        Array.from(tabBar.querySelectorAll("button")).forEach((b) => {
          if (b !== dzTabBtn && !(b.textContent || "").toUpperCase().includes("VIEW STOREFRONT")) {
            b.style.background = "#FAF6F0";
            b.style.color = "#321E14";
          }
        });
        dzTabBtn.style.background = "#321E14";
        dzTabBtn.style.color = "#FAF6F0";
      });

      // Restore native studio panels when clicking any original studio tab
      Array.from(tabBar.querySelectorAll("button")).forEach((b) => {
        if (b === dzTabBtn) return;
        b.addEventListener("click", () => {
          panel.style.display = "none";
          dzTabBtn.style.background = "#FAF6F0";
          dzTabBtn.style.color = "#321E14";
          let sibling = panel.nextElementSibling;
          while (sibling) {
            if ("p07PrevDisplay" in sibling.dataset) {
              sibling.style.display = sibling.dataset.p07PrevDisplay;
            }
            sibling = sibling.nextElementSibling;
          }
        });
      });
    }

    // 4. Add Dark / Light Theme Toggle Button at the Bottom of the Homepage
    function mountBottomThemeToggle() {
      if (document.getElementById("p07-theme-footer")) return;
      const footerBar = document.createElement("div");
      footerBar.id = "p07-theme-footer";
      footerBar.innerHTML = `
        <div style="font-size:10px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;opacity:0.72;margin-bottom:10px;">
          P07EN7IAL APPEARANCE
        </div>
        <button id="p07-theme-toggle-btn" type="button">
          ${currentTheme === "dark" ? "☀ SWITCH TO LIGHT SAND THEME" : "☾ SWITCH TO DARK BROWN THEME"}
        </button>
      `;
      document.body.appendChild(footerBar);

      document.getElementById("p07-theme-toggle-btn").addEventListener("click", () => {
        const next = document.documentElement.classList.contains("p07-dark") ? "light" : "dark";
        applyTheme(next);
        if (lastDetectedGeo) {
          const result = matchZone(
            lastDetectedGeo.locality,
            lastDetectedGeo.city,
            lastDetectedGeo.principalSubdivision,
            lastDetectedGeo.countryCode
          );
          updateUI(lastDetectedGeo.place || "Location detected", result);
        }
      });
    }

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
    mountStudioDeliveryTab();
    mountBottomThemeToggle();

    // Watch for Studio opening dynamically if user navigates into it later
    const observer = new MutationObserver(() => mountStudioDeliveryTab());
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initStorefrontEnhancements);
  } else {
    initStorefrontEnhancements();
  }
})();
