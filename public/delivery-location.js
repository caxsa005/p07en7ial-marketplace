(function () {
  let DELIVERY_ZONES = [
    { name: "Nairobi CBD", keywords: ["nairobi central", "cbd", "upper hill", "ngara"], fee: "KES 250", eta: "Same-Day" },
    { name: "Westlands / Kilimani", keywords: ["westlands", "kilimani", "kileleshwa", "lavington", "parklands"], fee: "KES 300", eta: "Same-Day" },
    { name: "Kasarani / Thika Rd", keywords: ["kasarani", "roysambu", "kahawa", "zimmerman", "muthaiga"], fee: "KES 350", eta: "Same-Day" },
    { name: "Eastlands / Embakasi", keywords: ["kariobangi", "buruburu", "donholm", "umoja", "embakasi"], fee: "KES 350", eta: "Same-Day" },
    { name: "South B / South C", keywords: ["south b", "south c", "langata", "syokimau", "mlolongo"], fee: "KES 350", eta: "Same-Day" },
    { name: "Karen / Runda / Gigiri", keywords: ["karen", "runda", "gigiri", "rosslyn"], fee: "KES 450", eta: "Same-Day" },
    { name: "Nairobi Metro", keywords: ["nairobi"], fee: "KES 350", eta: "Same-Day" },
    { name: "Kiambu / Thika / Ruiru", keywords: ["kiambu", "thika", "ruiru", "juja", "limuru"], fee: "KES 450", eta: "Next-Day" },
    { name: "Mombasa", keywords: ["mombasa", "nyali", "bamburi"], fee: "KES 600", eta: "Next-Day" },
    { name: "Kisumu", keywords: ["kisumu"], fee: "KES 600", eta: "Next-Day" },
    { name: "Nakuru", keywords: ["nakuru", "naivasha"], fee: "KES 500", eta: "Next-Day" },
    { name: "Eldoret", keywords: ["eldoret"], fee: "KES 600", eta: "Next-Day" }
  ];

  let lastDetectedGeo = null;
  let currentTheme = localStorage.getItem("p07_theme") || "light";

  window.P07Delivery = {
    deliverable: true,
    locationText: "Detecting...",
    zone: "",
    fee: "",
    eta: ""
  };

  function injectThemeStyles() {
    if (document.getElementById("p07-theme-styles")) return;
    const style = document.createElement("style");
    style.id = "p07-theme-styles";
    style.textContent = `
      /* THEME 1: MATTE WARM SAND (Zero bright white/cream glare anywhere) */
      html:not(.p07-dark):not(.p07-m3),
      html:not(.p07-dark):not(.p07-m3) body {
        background-color: #E5DBC9 !important;
        color: #321E14 !important;
      }
      html:not(.p07-dark):not(.p07-m3) [class*="bg-white"],
      html:not(.p07-dark):not(.p07-m3) [class*="bg-[#F"],
      html:not(.p07-dark):not(.p07-m3) [class*="bg-[#f"],
      html:not(.p07-dark):not(.p07-m3) [class*="bg-stone-50"],
      html:not(.p07-dark):not(.p07-m3) [class*="bg-amber-50"],
      html:not(.p07-dark):not(.p07-m3) [class*="bg-neutral-50"],
      html:not(.p07-dark):not(.p07-m3) [data-p07-surface="outer"] {
        background: #DDD1BE !important;
        background-color: #DDD1BE !important;
        border-color: #C2B198 !important;
        color: #321E14 !important;
      }
      html:not(.p07-dark):not(.p07-m3) [data-p07-surface="inner"] {
        background: #D2C4AE !important;
        background-color: #D2C4AE !important;
        border-color: #B8A58A !important;
        color: #321E14 !important;
      }

      /* THEME 2: DARK ESPRESSO */
      html.p07-dark,
      html.p07-dark body {
        background-color: #1A0F0A !important;
        color: #EFE8E0 !important;
      }
      html.p07-dark main,
      html.p07-dark section,
      html.p07-dark header,
      html.p07-dark nav,
      html.p07-dark footer,
      html.p07-dark article,
      html.p07-dark aside,
      html.p07-dark form,
      html.p07-dark dialog,
      html.p07-dark [role="dialog"],
      html.p07-dark [class*="bg-"],
      html.p07-dark [class*="card"],
      html.p07-dark [class*="modal"],
      html.p07-dark [class*="panel"],
      html.p07-dark [class*="container"],
      html.p07-dark [data-p07-surface="outer"] {
        background: #1E120C !important;
        background-color: #1E120C !important;
        color: #EFE8E0 !important;
        border-color: #462D20 !important;
      }
      html.p07-dark [data-p07-surface="inner"] {
        background: #2A1910 !important;
        background-color: #2A1910 !important;
        color: #EFE8E0 !important;
        border-color: #563828 !important;
      }
      html.p07-dark body > div:not(#p07-delivery-bar):not(#p07-theme-footer):not(#p07-visitor-ai-box):not(#p07-bag-drawer):not(#p07-bag-backdrop) {
        background-color: #1A0F0A !important;
        color: #EFE8E0 !important;
      }
      html.p07-dark h1, html.p07-dark h2, html.p07-dark h3, html.p07-dark h4,
      html.p07-dark p, html.p07-dark span, html.p07-dark label, html.p07-dark a,
      html.p07-dark li, html.p07-dark td, html.p07-dark th, html.p07-dark div, html.p07-dark strong {
        color: #EFE8E0 !important;
      }
      html.p07-dark input, html.p07-dark select, html.p07-dark textarea {
        background-color: #301D13 !important;
        color: #EFE8E0 !important;
        border: 1px solid #593A2A !important;
      }
      html.p07-dark button:not(#p07-visitor-ai-launcher):not(#p07-bag-fab) {
        background: #321E14 !important;
        background-color: #321E14 !important;
        color: #EFE8E0 !important;
        border: 1px solid #6B4735 !important;
      }

      /* THEME 3: MATERIAL 3 MINIMAL DARK */
      html.p07-m3,
      html.p07-m3 body {
        background-color: #121212 !important;
        color: #E8E3DE !important;
        font-family: 'Roboto', system-ui, -apple-system, sans-serif !important;
      }
      html.p07-m3 main,
      html.p07-m3 section,
      html.p07-m3 header,
      html.p07-m3 nav,
      html.p07-m3 footer,
      html.p07-m3 article,
      html.p07-m3 aside,
      html.p07-m3 form,
      html.p07-m3 dialog,
      html.p07-m3 [role="dialog"],
      html.p07-m3 [class*="bg-"],
      html.p07-m3 [class*="card"],
      html.p07-m3 [class*="modal"],
      html.p07-m3 [class*="panel"],
      html.p07-m3 [class*="container"],
      html.p07-m3 [data-p07-surface="outer"] {
        background: #181818 !important;
        background-color: #181818 !important;
        color: #E8E3DE !important;
        border-color: rgba(255, 255, 255, 0.18) !important;
        box-shadow: none !important;
      }
      html.p07-m3 [data-p07-surface="inner"] {
        background: #222222 !important;
        background-color: #222222 !important;
        color: #E8E3DE !important;
        border: 1px solid rgba(255, 255, 255, 0.18) !important;
        box-shadow: none !important;
      }
      html.p07-m3 body > div:not(#p07-delivery-bar):not(#p07-theme-footer):not(#p07-visitor-ai-box):not(#p07-bag-drawer):not(#p07-bag-backdrop) {
        background-color: #121212 !important;
        color: #E8E3DE !important;
      }
      html.p07-m3 h1, html.p07-m3 h2, html.p07-m3 h3 {
        color: #F2EEE9 !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.22) !important;
        padding-bottom: 6px !important;
      }
      html.p07-m3 h4, html.p07-m3 p, html.p07-m3 span, html.p07-m3 label,
      html.p07-m3 li, html.p07-m3 td, html.p07-m3 th, html.p07-m3 div, html.p07-m3 strong {
        color: #E8E3DE !important;
      }
      html.p07-m3 a {
        color: #F2EEE9 !important;
        text-decoration: underline !important;
        text-underline-offset: 4px !important;
        text-decoration-thickness: 1.5px !important;
      }
      html.p07-m3 input,
      html.p07-m3 select,
      html.p07-m3 textarea {
        background-color: #242424 !important;
        color: #F2EEE9 !important;
        border: none !important;
        border-bottom: 1.5px solid rgba(255, 255, 255, 0.48) !important;
        border-radius: 6px 6px 0 0 !important;
        outline: none !important;
      }
      html.p07-m3 input:focus,
      html.p07-m3 select:focus,
      html.p07-m3 textarea:focus {
        border-bottom: 2px solid #FFFFFF !important;
        background-color: #2A2A2A !important;
      }
      html.p07-m3 button:not(#p07-visitor-ai-launcher):not(#p07-bag-fab) {
        background: #222222 !important;
        background-color: #222222 !important;
        color: #F2EEE9 !important;
        border: 1px solid rgba(255, 255, 255, 0.28) !important;
        border-radius: 999px !important;
        box-shadow: none !important;
      }
      html.p07-m3 button:not(#p07-visitor-ai-launcher):not(#p07-bag-fab):hover {
        background-color: rgba(255, 255, 255, 0.12) !important;
        border-color: #FFFFFF !important;
      }

      /* Top Delivery Bar */
      #p07-delivery-bar {
        background: #DCD0BD !important;
        border-bottom: 1px solid #C6B69E !important;
        color: #321E14 !important;
      }
      #p07-delivery-bar #p07-zone-select {
        background: #E7DDD0 !important;
        color: #321E14 !important;
        border: 1px solid #C6B69E !important;
      }
      #p07-delivery-bar #p07-gps-btn {
        background: #321E14 !important;
        color: #EFE8E0 !important;
        border: 1px solid #321E14 !important;
      }
      html.p07-dark #p07-delivery-bar {
        background: #140B07 !important;
        border-bottom: 1px solid #3D271C !important;
      }
      html.p07-dark #p07-delivery-bar #p07-zone-select,
      html.p07-dark #p07-delivery-bar #p07-gps-btn {
        background: #2B1A11 !important;
        color: #EFE8E0 !important;
        border: 1px solid #593A2A !important;
      }
      html.p07-m3 #p07-delivery-bar {
        background: #121212 !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.22) !important;
      }

      /* Studio Delivery Panel */
      #p07-studio-delivery-panel {
        background: #DDD1BE;
        border-radius: 24px;
        padding: 24px;
        margin-top: 20px;
        border: 1px solid #C8B9A1;
        color: #321E14;
      }
      #p07-studio-delivery-panel .p07-dz-input {
        background: #E7DDD0;
        color: #321E14;
        border: 1px solid #C6B69E;
        border-radius: 12px;
        padding: 10px 12px;
        font-size: 13px;
        width: 100%;
        box-sizing: border-box;
      }
      #p07-studio-delivery-panel .p07-dz-btn-primary {
        background: #321E14;
        color: #EFE8E0;
        border: none;
        border-radius: 999px;
        padding: 10px 20px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        cursor: pointer;
      }
      #p07-studio-delivery-panel .p07-dz-btn-secondary {
        background: #E7DDD0;
        color: #321E14;
        border: 1px solid #C6B69E;
        border-radius: 999px;
        padding: 10px 18px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        cursor: pointer;
      }

      /* Bottom 3-Theme Switcher */
      #p07-theme-footer {
        background: #DCD0BD;
        border-top: 1px solid #C6B69E;
        padding: 22px 16px 28px;
        text-align: center;
        font-family: system-ui, -apple-system, sans-serif;
      }
      .p07-theme-pills {
        display: inline-flex;
        gap: 6px;
        padding: 4px;
        border-radius: 999px;
        border: 1px solid rgba(50, 30, 20, 0.25);
        background: rgba(231, 221, 208, 0.75);
      }
      .p07-theme-pill {
        border-radius: 999px;
        padding: 8px 16px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        cursor: pointer;
        border: none;
        background: transparent;
        color: #321E14;
      }
      .p07-theme-pill.active {
        background: #321E14 !important;
        color: #EFE8E0 !important;
      }
      html.p07-dark #p07-theme-footer {
        background: #140B07 !important;
        border-top: 1px solid #3D271C !important;
      }
      html.p07-dark .p07-theme-pills {
        background: #24150E !important;
        border-color: #593A2A !important;
      }
      html.p07-dark .p07-theme-pill.active {
        background: #DDD1BE !important;
        color: #1A0F0A !important;
      }
      html.p07-m3 #p07-theme-footer {
        background: #121212 !important;
        border-top: 1px solid rgba(255, 255, 255, 0.22) !important;
      }
      html.p07-m3 .p07-theme-pills {
        background: #1A1A1A !important;
        border: 1px solid rgba(255, 255, 255, 0.28) !important;
      }
      html.p07-m3 .p07-theme-pill.active {
        background: #D6D1CC !important;
        color: #121212 !important;
      }
    `;
    document.head.appendChild(style);
  }

  function isBrightWhiteOrCream(bgStr) {
    if (!bgStr || bgStr === "transparent") return false;
    const m = bgStr.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/);
    if (!m) return false;
    const r = Number(m[1]);
    const g = Number(m[2]);
    const b = Number(m[3]);
    const a = m[4] !== undefined ? Number(m[4]) : 1;
    if (a <= 0.15) return false;
    return r >= 225 && g >= 218 && b >= 205;
  }

  function dimAllWhiteSurfaces() {
    const isM3 = document.documentElement.classList.contains("p07-m3");
    const isDark = document.documentElement.classList.contains("p07-dark");

    const outerBg = isM3 ? "#181818" : isDark ? "#1E120C" : "#DDD1BE";
    const innerBg = isM3 ? "#222222" : isDark ? "#2A1910" : "#D2C4AE";
    const fg = isM3 ? "#E8E3DE" : isDark ? "#EFE8E0" : "#321E14";
    const border = isM3
      ? "1px solid rgba(255, 255, 255, 0.18)"
      : isDark
      ? "1px solid #4E3223"
      : "1px solid #BCA98E";

    const skipTags = new Set(["HTML", "BODY", "SCRIPT", "STYLE", "IMG", "VIDEO", "SVG", "PATH", "CANVAS"]);

    document.querySelectorAll("*").forEach((el) => {
      if (skipTags.has(el.tagName)) return;
      if (
        el.id === "p07-visitor-ai-launcher" ||
        el.id === "p07-bag-fab" ||
        el.closest("#p07-visitor-ai-box") ||
        el.closest("#p07-studio-ai-panel")
      ) {
        return;
      }

      const txt = (el.textContent || "").trim().toUpperCase();
      const isAvailabilityBadge =
        el.children.length === 0 &&
        (txt.includes("PIECES AVAILABLE") || txt.includes("PIECE AVAILABLE") || txt === "SOLD OUT" || txt === "LIMITED");

      const cs = getComputedStyle(el);
      const alreadyMarked = el.getAttribute("data-p07-surface");

      if (alreadyMarked || isAvailabilityBadge || isBrightWhiteOrCream(cs.backgroundColor)) {
        const hasMarkedParent = Boolean(el.parentElement && el.parentElement.closest("[data-p07-surface]"));
        const level = hasMarkedParent ? "inner" : "outer";
        const bg = level === "inner" ? innerBg : outerBg;

        el.setAttribute("data-p07-surface", level);
        el.style.setProperty("background", bg, "important");
        el.style.setProperty("background-color", bg, "important");
        el.style.setProperty("color", fg, "important");
        if (isAvailabilityBadge || level === "inner") {
          el.style.setProperty("border", border, "important");
        }
      }
    });
  }

  function applyTheme(theme) {
    currentTheme = ["light", "dark", "m3"].includes(theme) ? theme : "light";
    localStorage.setItem("p07_theme", currentTheme);
    document.documentElement.classList.remove("p07-dark", "p07-m3");
    if (currentTheme === "dark") document.documentElement.classList.add("p07-dark");
    if (currentTheme === "m3") document.documentElement.classList.add("p07-m3");

    document.querySelectorAll(".p07-theme-pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.theme === currentTheme);
    });

    dimAllWhiteSurfaces();
  }

  function matchZone(locality = "", city = "", subdivision = "", countryCode = "") {
    if (countryCode && countryCode.toUpperCase() !== "KE") {
      return { deliverable: false, label: "Outside Kenya", zone: "", fee: "", eta: "" };
    }
    const haystack = `${locality} ${city} ${subdivision}`.toLowerCase();
    const matched = DELIVERY_ZONES.find((z) =>
      (z.keywords || []).some((kw) => kw && haystack.includes(kw.toLowerCase().trim()))
    );
    if (matched) {
      return {
        deliverable: true,
        label: `${matched.eta} • ${matched.fee}`,
        zone: matched.name,
        fee: matched.fee,
        eta: matched.eta
      };
    }
    return { deliverable: false, label: "Outside delivery zone", zone: locality || city || "Unknown", fee: "", eta: "" };
  }

  function initStorefrontEnhancements() {
    injectThemeStyles();
    applyTheme(currentTheme);

    const bar = document.createElement("div");
    bar.id = "p07-delivery-bar";
    bar.style.cssText =
      "padding:8px 18px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-family:system-ui,-apple-system,sans-serif;font-size:12px;position:relative;z-index:999;";

    bar.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <span id="p07-loc-label" style="font-weight:700;letter-spacing:0.1em;text-transform:uppercase;font-size:11px;">📍 AREA:</span>
        <span id="p07-loc-text" style="font-weight:600;">Detecting...</span>
        <span id="p07-loc-badge" style="padding:3px 10px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid #C6B69E;">Checking...</span>
      </div>
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
        <select id="p07-zone-select" style="border-radius:999px;padding:5px 12px;font-size:12px;cursor:pointer;"></select>
        <button id="p07-gps-btn" type="button" style="border-radius:999px;padding:5px 12px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;cursor:pointer;">GPS</button>
      </div>
    `;
    document.body.prepend(bar);

    const locTextEl = document.getElementById("p07-loc-text");
    const badgeEl = document.getElementById("p07-loc-badge");
    const selectEl = document.getElementById("p07-zone-select");
    const gpsBtn = document.getElementById("p07-gps-btn");

    function renderZoneOptions() {
      selectEl.innerHTML =
        `<option value="">Select area...</option>` +
        DELIVERY_ZONES.map((z) => `<option value="${z.name.replace(/"/g, "&quot;")}">${z.name} (${z.fee})</option>`).join("") +
        `<option value="OUTSIDE">Other Area</option>`;
    }

    function updateUI(locationLabel, result) {
      locTextEl.textContent = locationLabel;
      window.P07Delivery = {
        deliverable: result.deliverable,
        locationText: locationLabel,
        zone: result.zone,
        fee: result.fee,
        eta: result.eta
      };

      const isM3 = document.documentElement.classList.contains("p07-m3");
      const isDark = document.documentElement.classList.contains("p07-dark");

      if (result.deliverable) {
        badgeEl.textContent = `✓ ${result.label}`;
        badgeEl.style.setProperty("background", isM3 ? "#1E1E1E" : isDark ? "#1B3829" : "#D2E3D9", "important");
        badgeEl.style.setProperty("color", isM3 || isDark ? "#E8E3DE" : "#1B4D36", "important");
        badgeEl.style.setProperty("border-color", isM3 ? "rgba(255,255,255,0.35)" : isDark ? "#2F5E46" : "#A8C8B6", "important");
      } else {
        badgeEl.textContent = `✕ ${result.label}`;
        badgeEl.style.setProperty("background", isM3 ? "#1E1E1E" : isDark ? "#4A1C1C" : "#E8D2D2", "important");
        badgeEl.style.setProperty("color", isM3 || isDark ? "#E8E3DE" : "#8A2424", "important");
        badgeEl.style.setProperty("border-color", isM3 ? "rgba(255,255,255,0.35)" : isDark ? "#732D2D" : "#D2A4A4", "important");
      }
    }

    async function loadZonesFromServer() {
      try {
        const res = await fetch("/api/delivery-zones", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) DELIVERY_ZONES = data;
        }
      } catch (e) {}
      renderZoneOptions();
      if (lastDetectedGeo) {
        updateUI(
          lastDetectedGeo.place || "Detected",
          matchZone(lastDetectedGeo.locality, lastDetectedGeo.city, lastDetectedGeo.principalSubdivision, lastDetectedGeo.countryCode)
        );
      }
    }

    async function reverseGeocode(url) {
      try {
        const res = await fetch(url);
        const data = await res.json();
        const place = [data.locality, data.city].filter(Boolean).join(", ");
        lastDetectedGeo = { ...data, place };
        updateUI(place || "Detected", matchZone(data.locality, data.city, data.principalSubdivision, data.countryCode));
      } catch (err) {
        locTextEl.textContent = "Choose area →";
      }
    }

    function detectLocation() {
      locTextEl.textContent = "Detecting...";
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => reverseGeocode(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${pos.coords.latitude}&longitude=${pos.coords.longitude}&localityLanguage=en`),
          () => reverseGeocode("https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=en"),
          { enableHighAccuracy: true, timeout: 8000 }
        );
      } else {
        reverseGeocode("https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=en");
      }
    }

    selectEl.addEventListener("change", (e) => {
      const val = e.target.value;
      if (!val) return;
      if (val === "OUTSIDE") {
        updateUI("Outside Zone", { deliverable: false, label: "Outside delivery zone", zone: "Outside", fee: "", eta: "" });
        return;
      }
      const found = DELIVERY_ZONES.find((z) => z.name === val);
      if (found) {
        updateUI(found.name, { deliverable: true, label: `${found.eta} • ${found.fee}`, zone: found.name, fee: found.fee, eta: found.eta });
      }
    });

    gpsBtn.addEventListener("click", detectLocation);

    function mountStudioDeliveryTab() {
      if (document.getElementById("p07-studio-dz-tab")) return;
      const settingsBtn = Array.from(document.querySelectorAll("button")).find((b) =>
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
      dzTabBtn.textContent = "5. DELIVERY ZONES";
      dzTabBtn.style.cssText =
        "background:#E7DDD0;color:#321E14;border:1px solid #C6B69E;border-radius:999px;padding:12px 20px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;cursor:pointer;";

      const viewBtn = Array.from(tabBar.querySelectorAll("button")).find((b) =>
        (b.textContent || "").toUpperCase().includes("VIEW STOREFRONT")
      );
      viewBtn ? tabBar.insertBefore(dzTabBtn, viewBtn) : tabBar.appendChild(dzTabBtn);

      const panel = document.createElement("div");
      panel.id = "p07-studio-delivery-panel";
      panel.style.display = "none";
      studioHeaderCard.insertAdjacentElement("afterend", panel);

      let draft = JSON.parse(JSON.stringify(DELIVERY_ZONES));

      function renderStudioDeliveryPanel() {
        panel.innerHTML = `
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:16px;">
            <h3 style="margin:0;font-family:Georgia,serif;font-size:22px;font-weight:500;">Delivery Zones &amp; Fees</h3>
            <div style="display:flex;gap:8px;">
              <button id="p07-dz-add" type="button" class="p07-dz-btn-secondary">+ Add</button>
              <button id="p07-dz-save" type="button" class="p07-dz-btn-primary">Save</button>
            </div>
          </div>
          <p id="p07-dz-status" style="font-size:12px;margin:0 0 10px;min-height:16px;font-weight:600;"></p>
          <div id="p07-dz-rows" style="display:flex;flex-direction:column;gap:10px;"></div>
        `;

        const rowsContainer = document.getElementById("p07-dz-rows");
        const statusEl = document.getElementById("p07-dz-status");

        draft.forEach((zone, idx) => {
          const row = document.createElement("div");
          row.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;align-items:center;padding:10px;border-radius:14px;border:1px solid #C8B9A1;";
          row.innerHTML = `
            <input class="p07-dz-input" data-field="name" data-idx="${idx}" placeholder="Area" value="${(zone.name || "").replace(/"/g, "&quot;")}" />
            <input class="p07-dz-input" data-field="keywords" data-idx="${idx}" placeholder="Keywords" value="${(zone.keywords || []).join(", ").replace(/"/g, "&quot;")}" />
            <input class="p07-dz-input" data-field="fee" data-idx="${idx}" placeholder="Fee" value="${(zone.fee || "").replace(/"/g, "&quot;")}" />
            <input class="p07-dz-input" data-field="eta" data-idx="${idx}" placeholder="ETA" value="${(zone.eta || "").replace(/"/g, "&quot;")}" />
            <button type="button" data-del="${idx}" class="p07-dz-btn-secondary" style="padding:8px 12px;">✕</button>
          `;
          rowsContainer.appendChild(row);
        });

        rowsContainer.querySelectorAll("input").forEach((inp) => {
          inp.addEventListener("input", (e) => {
            const i = Number(e.target.dataset.idx);
            const f = e.target.dataset.field;
            draft[i][f] = f === "keywords" ? e.target.value.split(",").map((s) => s.trim()).filter(Boolean) : e.target.value;
          });
        });

        rowsContainer.querySelectorAll("button[data-del]").forEach((btn) => {
          btn.addEventListener("click", (e) => {
            draft.splice(Number(e.target.dataset.del), 1);
            renderStudioDeliveryPanel();
          });
        });

        document.getElementById("p07-dz-add").onclick = () => {
          draft.push({ name: "", keywords: [], fee: "KES 350", eta: "Same-Day" });
          renderStudioDeliveryPanel();
        };

        document.getElementById("p07-dz-save").onclick = async () => {
          const cleaned = draft.filter((z) => z.name && z.name.trim());
          let pass = sessionStorage.getItem("p07_admin_pass") || "";
          const send = (p) =>
            fetch("/api/delivery-zones", {
              method: "POST",
              headers: { "Content-Type": "application/json", "x-admin-password": p },
              body: JSON.stringify({ zones: cleaned })
            });

          statusEl.textContent = "Saving...";
          let res = await send(pass);
          if (res.status === 401) {
            pass = prompt("Atelier PIN:") || "";
            if (!pass) { statusEl.textContent = ""; return; }
            res = await send(pass);
          }
          if (!res.ok) { statusEl.textContent = "Invalid PIN."; return; }
          sessionStorage.setItem("p07_admin_pass", pass);
          DELIVERY_ZONES = cleaned;
          renderZoneOptions();
          statusEl.textContent = "✓ Saved.";
        };
      }

      dzTabBtn.addEventListener("click", () => {
        draft = JSON.parse(JSON.stringify(DELIVERY_ZONES));
        renderStudioDeliveryPanel();
        let sibling = panel.nextElementSibling;
        while (sibling) {
          sibling.dataset.p07PrevDisplay = sibling.style.display || "";
          sibling.style.display = "none";
          sibling = sibling.nextElementSibling;
        }
        panel.style.display = "block";
        Array.from(tabBar.querySelectorAll("button")).forEach((b) => {
          if (b !== dzTabBtn && !(b.textContent || "").toUpperCase().includes("VIEW STOREFRONT")) {
            b.style.background = "#E7DDD0";
            b.style.color = "#321E14";
          }
        });
        dzTabBtn.style.background = "#321E14";
        dzTabBtn.style.color = "#EFE8E0";
      });

      Array.from(tabBar.querySelectorAll("button")).forEach((b) => {
        if (b === dzTabBtn) return;
        b.addEventListener("click", () => {
          panel.style.display = "none";
          dzTabBtn.style.background = "#E7DDD0";
          dzTabBtn.style.color = "#321E14";
          let sibling = panel.nextElementSibling;
          while (sibling) {
            if ("p07PrevDisplay" in sibling.dataset) sibling.style.display = sibling.dataset.p07PrevDisplay;
            sibling = sibling.nextElementSibling;
          }
        });
      });
    }

    function mountBottomThemeToggle() {
      if (document.getElementById("p07-theme-footer")) return;
      const footerBar = document.createElement("div");
      footerBar.id = "p07-theme-footer";
      footerBar.innerHTML = `
        <div class="p07-theme-pills" role="group" aria-label="Theme">
          <button type="button" class="p07-theme-pill" data-theme="light">Sand</button>
          <button type="button" class="p07-theme-pill" data-theme="dark">Espresso</button>
          <button type="button" class="p07-theme-pill" data-theme="m3">Minimal Dark</button>
        </div>
      `;
      document.body.appendChild(footerBar);
      applyTheme(currentTheme);

      footerBar.querySelectorAll(".p07-theme-pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          applyTheme(btn.dataset.theme);
          if (lastDetectedGeo) {
            updateUI(
              lastDetectedGeo.place || "Detected",
              matchZone(lastDetectedGeo.locality, lastDetectedGeo.city, lastDetectedGeo.principalSubdivision, lastDetectedGeo.countryCode)
            );
          }
        });
      });
    }

    document.addEventListener(
      "click",
      (e) => {
        const btn = e.target.closest("button, a");
        if (!btn) return;
        const label = (btn.textContent || "").toLowerCase();
        if (
          (label.includes("checkout") || label.includes("place order") || label.includes("complete order") || label.includes("order via whatsapp")) &&
          !window.P07Delivery.deliverable
        ) {
          e.preventDefault();
          e.stopImmediatePropagation();
          alert(`Delivery unavailable for "${window.P07Delivery.locationText}". Select a covered area above.`);
        }
      },
      true
    );

    renderZoneOptions();
    loadZonesFromServer();
    detectLocation();
    mountStudioDeliveryTab();
    mountBottomThemeToggle();
    dimAllWhiteSurfaces();

    new MutationObserver(() => {
      mountStudioDeliveryTab();
      dimAllWhiteSurfaces();
    }).observe(document.body, { childList: true, subtree: true });
  }

  document.readyState === "loading"
    ? document.addEventListener("DOMContentLoaded", initStorefrontEnhancements)
    : initStorefrontEnhancements();
})();
