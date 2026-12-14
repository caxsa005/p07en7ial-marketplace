(function () {
  // Edit your active delivery zones, fees, and ETAs here
  const DELIVERY_ZONES = [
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
    { name: "Eldoret", keywords: ["eldoret", "uasin gishu"], fee: "KES 600", eta: "Next-Day Courier" },
  ];

  // Global state your checkout/cart script can read anytime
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
      z.keywords.some((kw) => haystack.includes(kw))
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
        <select id="p07-zone-select" style="background:#141414;color:#f5f5f5;border:1px solid #333;border-radius:6px;padding:5px 10px;font-size:12px;cursor:pointer;">
          <option value="">Switch delivery area...</option>
          ${DELIVERY_ZONES.map((z) => `<option value="${z.name}">${z.name} (${z.fee})</option>`).join("")}
          <option value="OUTSIDE">Other Location (Outside Zone)</option>
        </select>
        <button id="p07-gps-btn" type="button" style="background:transparent;color:#d4af37;border:1px solid #d4af37;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:600;cursor:pointer;">
          Use GPS
        </button>
      </div>
    `;

    document.body.prepend(bar);

    const locTextEl = document.getElementById("p07-loc-text");
    const badgeEl = document.getElementById("p07-loc-badge");
    const selectEl = document.getElementById("p07-zone-select");
    const gpsBtn = document.getElementById("p07-gps-btn");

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

    async function reverseGeocode(url) {
      try {
        const res = await fetch(url);
        const data = await res.json();
        const place = [data.locality, data.city, data.countryName].filter(Boolean).join(", ");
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
            // Automatic IP fallback if GPS is blocked or unavailable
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

    detectLocation();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initDeliveryBar);
  } else {
    initDeliveryBar();
  }
})();
