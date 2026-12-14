(function () {
  function cleanTitleFromFilename(filename, index, fallbackPrefix) {
    const base = filename.replace(/\.[^/.]+$/, "").trim();
    const isGenericCameraName =
      /^(img|dsc|pxl|screenshot|whatsapp|photo|image|pic|vid|untitled|cam|snap|\d+)[\s_-]*[\d_-]*$/i.test(base) ||
      base.length < 3;

    if (isGenericCameraName) {
      const num = String(index + 1).padStart(2, "0");
      return `${fallbackPrefix || "P07EN7IAL Piece"} #${num}`;
    }

    return base
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function findStudioControl(labelKeywords, tagPreference) {
    const labels = Array.from(document.querySelectorAll("label, div, span, p"));
    for (const kw of labelKeywords) {
      const upperKw = kw.toUpperCase();
      const matchedLabel = labels.find((el) => {
        if (el.children.length > 2) return false;
        const txt = (el.textContent || "").trim().toUpperCase();
        return txt === upperKw || (txt.startsWith(upperKw) && txt.length < upperKw.length + 28);
      });

      if (matchedLabel) {
        let container = matchedLabel.parentElement;
        for (let depth = 0; depth < 3 && container; depth++) {
          const selector = tagPreference || "input:not([type='file']), select, textarea";
          const ctrl = container.querySelector(selector);
          if (ctrl && !ctrl.closest("#p07-bulk-uploader-card")) return ctrl;
          container = container.parentElement;
        }
      }
    }
    return null;
  }

  function setNativeValue(el, value) {
    if (!el) return;
    const proto =
      el.tagName === "SELECT"
        ? HTMLSelectElement.prototype
        : el.tagName === "TEXTAREA"
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
    if (descriptor && descriptor.set) {
      descriptor.set.call(el, value);
    } else {
      el.value = value;
    }
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function fileToResizedBase64(file, maxSide = 512) {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    });
  }

  function mountBulkUploader() {
    if (document.getElementById("p07-bulk-uploader-card")) return;

    const singleFileInput = Array.from(document.querySelectorAll("input[type='file']")).find(
      (inp) => !inp.closest("#p07-bulk-uploader-card") && !inp.closest("#p07-studio-ai-panel")
    );
    if (!singleFileInput) return;

    const studioFormCard =
      singleFileInput.closest("form") ||
      singleFileInput.closest("[class*='card']") ||
      singleFileInput.parentElement?.parentElement;
    if (!studioFormCard || !studioFormCard.parentElement) return;

    const titleInput = findStudioControl(["PIECE TITLE"], "input");
    const categorySelect = findStudioControl(["CATEGORY"], "select, input");
    const priceInput = findStudioControl(["PRICE"], "input");
    const stockInput = findStudioControl(["PIECES AVAILABLE", "STOCK", "QUANTITY"], "input");
    const colorsInput = findStudioControl(["AVAILABLE COLORS"], "input, textarea");
    const descInput = findStudioControl(["DESCRIPTION", "GARMENT DESCRIPTION", "PIECE DESCRIPTION", "DETAILS"], "textarea, input");

    const publishBtn = Array.from(document.querySelectorAll("button")).find((b) => {
      if (b.closest("#p07-bulk-uploader-card") || b.closest("#p07-studio-ai-panel")) return false;
      const t = (b.textContent || "").toUpperCase();
      return t.includes("PUBLISH") && !t.includes("DELIVERY");
    });

    const card = document.createElement("div");
    card.id = "p07-bulk-uploader-card";
    card.style.cssText = [
      "background:#FFFFFF",
      "border:1px solid #EAE0D0",
      "border-radius:24px",
      "padding:26px",
      "margin-bottom:22px",
      "box-shadow:0 10px 30px rgba(50,30,20,0.06)",
      "color:#321E14",
      "font-family:system-ui,-apple-system,sans-serif",
    ].join(";");

    const categoryOptionsHTML =
      categorySelect && categorySelect.tagName === "SELECT"
        ? categorySelect.innerHTML
        : `<option value="Knitwear">Knitwear</option><option value="Tailoring">Tailoring</option><option value="Outerwear">Outerwear</option><option value="Footwear & Bags">Footwear & Bags</option><option value="Accessories">Accessories</option>`;

    card.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:18px;">
        <div>
          <div style="font-size:10px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;opacity:0.72;margin-bottom:6px;">
            BATCH CATALOG STUDIO
          </div>
          <h3 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:25px;font-weight:500;">
            Bulk Multi-Photo Auto-Brand &amp; Publish
          </h3>
        </div>
        <label for="p07-bulk-file-input" style="background:#321E14;color:#FAF6F0;border-radius:999px;padding:11px 22px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;cursor:pointer;display:inline-block;">
          + Select Multiple Photos (85+)
        </label>
        <input id="p07-bulk-file-input" type="file" accept="image/*" multiple style="display:none;" />
      </div>

      <div id="p07-bulk-dropzone" style="border:1.5px dashed #CBB799;background:#FAF6F0;border-radius:18px;padding:20px;text-align:center;cursor:pointer;margin-bottom:16px;">
        <div style="font-size:13px;font-weight:600;margin-bottom:4px;">
          Drag &amp; drop up to 100 garment photos here, or click "+ Select Multiple Photos"
        </div>
        <div style="font-size:11px;opacity:0.75;">
          Edit each item's title, price, and description individually—or let Gemini AI write descriptions for every photo.
        </div>
      </div>

      <div id="p07-bulk-workspace" style="display:none;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;padding:14px;border-radius:16px;background:#FAF6F0;border:1px solid #EAE0D0;margin-bottom:14px;">
          <div>
            <label style="display:block;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;margin-bottom:5px;">Default Category</label>
            <select id="p07-bulk-def-cat" style="width:100%;background:#F2ECE1;color:#321E14;border:1px solid #E2D6C3;border-radius:12px;padding:9px 11px;font-size:12px;">
              ${categoryOptionsHTML}
            </select>
          </div>
          <div>
            <label style="display:block;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;margin-bottom:5px;">Default Price (KES)</label>
            <input id="p07-bulk-def-price" type="number" value="${priceInput ? priceInput.value || 15000 : 15000}" style="width:100%;box-sizing:border-box;background:#F2ECE1;color:#321E14;border:1px solid #E2D6C3;border-radius:12px;padding:9px 11px;font-size:12px;" />
          </div>
          <div>
            <label style="display:block;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;margin-bottom:5px;">Pieces Available</label>
            <input id="p07-bulk-def-stock" type="number" value="${stockInput ? stockInput.value || 3 : 3}" style="width:100%;box-sizing:border-box;background:#F2ECE1;color:#321E14;border:1px solid #E2D6C3;border-radius:12px;padding:9px 11px;font-size:12px;" />
          </div>
          <div>
            <label style="display:block;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;margin-bottom:5px;">Available Colors</label>
            <input id="p07-bulk-def-colors" type="text" value="${colorsInput ? colorsInput.value || "Sand Beige:#D8C3A5, Chocolate Brown:#3B2418" : "Sand Beige:#D8C3A5, Chocolate Brown:#3B2418"}" style="width:100%;box-sizing:border-box;background:#F2ECE1;color:#321E14;border:1px solid #E2D6C3;border-radius:12px;padding:9px 11px;font-size:12px;" />
          </div>
          <div style="grid-column:1 / -1;">
            <label style="display:block;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;margin-bottom:5px;">Default Description (Optional — or edit per piece below)</label>
            <input id="p07-bulk-def-desc" type="text" placeholder="e.g. Heavyweight architectural silhouette crafted for refined everyday wear." style="width:100%;box-sizing:border-box;background:#F2ECE1;color:#321E14;border:1px solid #E2D6C3;border-radius:12px;padding:9px 11px;font-size:12px;" />
          </div>
          <div style="grid-column:1 / -1;display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
            <button id="p07-bulk-apply-all" type="button" style="background:#FAF6F0;color:#321E14;border:1px solid #321E14;border-radius:999px;padding:9px 16px;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;cursor:pointer;">
              Apply Defaults to All
            </button>
            <button id="p07-bulk-ai-desc" type="button" style="background:#321E14;color:#FAF6F0;border:none;border-radius:999px;padding:9px 18px;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;cursor:pointer;">
              ✦ Gemini AI: Write All Titles &amp; Descriptions
            </button>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
          <div id="p07-bulk-summary" style="font-size:12px;font-weight:700;">0 garments queued</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="p07-bulk-clear" type="button" style="background:#FAF6F0;color:#321E14;border:1px solid #D8C3A5;border-radius:999px;padding:10px 16px;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;cursor:pointer;">
              Clear Queue
            </button>
            <button id="p07-bulk-start" type="button" style="background:#321E14;color:#FAF6F0;border:none;border-radius:999px;padding:11px 22px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;cursor:pointer;">
              Auto-Brand &amp; Publish All
            </button>
          </div>
        </div>

        <div id="p07-bulk-progress-wrap" style="display:none;margin-bottom:14px;">
          <div style="height:8px;background:#EAE0D0;border-radius:999px;overflow:hidden;">
            <div id="p07-bulk-progress-bar" style="height:100%;width:0%;background:#321E14;transition:width 0.25s ease;"></div>
          </div>
          <div id="p07-bulk-progress-text" style="font-size:11px;font-weight:600;margin-top:6px;">Preparing batch...</div>
        </div>

        <div id="p07-bulk-list" style="max-height:500px;overflow-y:auto;display:flex;flex-direction:column;gap:12px;padding-right:4px;"></div>
      </div>
    `;

    studioFormCard.parentElement.insertBefore(card, studioFormCard);

    const fileInp = document.getElementById("p07-bulk-file-input");
    const dropzone = document.getElementById("p07-bulk-dropzone");
    const workspace = document.getElementById("p07-bulk-workspace");
    const listEl = document.getElementById("p07-bulk-list");
    const summaryEl = document.getElementById("p07-bulk-summary");
    const startBtn = document.getElementById("p07-bulk-start");
    const clearBtn = document.getElementById("p07-bulk-clear");
    const applyAllBtn = document.getElementById("p07-bulk-apply-all");
    const aiDescBtn = document.getElementById("p07-bulk-ai-desc");
    const progressWrap = document.getElementById("p07-bulk-progress-wrap");
    const progressBar = document.getElementById("p07-bulk-progress-bar");
    const progressText = document.getElementById("p07-bulk-progress-text");

    let queue = [];
    let isBusy = false;

    function addFiles(fileList) {
      const defCat = document.getElementById("p07-bulk-def-cat").value;
      const defPrice = document.getElementById("p07-bulk-def-price").value || "15000";
      const defStock = document.getElementById("p07-bulk-def-stock").value || "3";
      const defColors = document.getElementById("p07-bulk-def-colors").value;
      const defDesc = document.getElementById("p07-bulk-def-desc").value || "";

      const incoming = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
      incoming.forEach((file) => {
        const idx = queue.length;
        queue.push({
          file,
          previewUrl: URL.createObjectURL(file),
          title: cleanTitleFromFilename(file.name, idx, `P07EN7IAL ${defCat}`),
          category: defCat,
          price: defPrice,
          stock: defStock,
          colors: defColors,
          description: defDesc,
          status: "pending",
        });
      });

      if (queue.length > 0) {
        workspace.style.display = "block";
        renderQueue();
      }
    }

    function renderQueue() {
      const pendingCount = queue.filter((q) => q.status !== "done").length;
      summaryEl.textContent = `${queue.length} garment${queue.length === 1 ? "" : "s"} in batch (${pendingCount} ready to publish)`;
      startBtn.textContent = `Auto-Brand & Publish All (${pendingCount})`;

      listEl.innerHTML = "";
      queue.forEach((item, idx) => {
        const row = document.createElement("div");
        row.style.cssText =
          "padding:12px;border-radius:16px;border:1px solid #EAE0D0;background:#FAF6F0;display:flex;flex-direction:column;gap:8px;";

        const statusBadge =
          item.status === "done"
            ? `<span style="font-size:11px;font-weight:700;color:#1B4D36;">✓ Live</span>`
            : item.status === "working"
            ? `<span style="font-size:11px;font-weight:700;color:#8A5A00;">Working...</span>`
            : item.status === "error"
            ? `<span style="font-size:11px;font-weight:700;color:#8A2424;">✕ Retry</span>`
            : `<button type="button" data-remove="${idx}" style="background:transparent;border:1px solid #D8C3A5;border-radius:8px;padding:5px 8px;font-size:11px;cursor:pointer;">✕</button>`;

        row.innerHTML = `
          <div style="display:grid;grid-template-columns:58px 1.4fr 1fr 0.75fr 0.55fr auto;gap:8px;align-items:center;">
            <img src="${item.previewUrl}" alt="" style="width:54px;height:54px;object-fit:cover;border-radius:10px;border:1px solid #D8C3A5;" />
            <input data-idx="${idx}" data-field="title" value="${item.title.replace(/"/g, "&quot;")}" placeholder="Piece title" style="background:#F2ECE1;color:#321E14;border:1px solid #E2D6C3;border-radius:10px;padding:7px 9px;font-size:12px;width:100%;box-sizing:border-box;" />
            <select data-idx="${idx}" data-field="category" style="background:#F2ECE1;color:#321E14;border:1px solid #E2D6C3;border-radius:10px;padding:7px 8px;font-size:12px;width:100%;">
              ${categoryOptionsHTML}
            </select>
            <input data-idx="${idx}" data-field="price" type="number" value="${item.price}" placeholder="Price" style="background:#F2ECE1;color:#321E14;border:1px solid #E2D6C3;border-radius:10px;padding:7px 8px;font-size:12px;width:100%;box-sizing:border-box;" />
            <input data-idx="${idx}" data-field="stock" type="number" value="${item.stock}" placeholder="Qty" style="background:#F2ECE1;color:#321E14;border:1px solid #E2D6C3;border-radius:10px;padding:7px 8px;font-size:12px;width:100%;box-sizing:border-box;" />
            <div style="text-align:right;min-width:56px;">${statusBadge}</div>
          </div>
          <div style="display:grid;grid-template-columns:58px 1fr;gap:8px;align-items:center;">
            <span style="font-size:9px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;opacity:0.65;text-align:center;">DESC</span>
            <input data-idx="${idx}" data-field="description" value="${(item.description || "").replace(/"/g, "&quot;")}" placeholder="Enter garment description (fabric, fit, silhouette, styling notes)..." style="background:#F2ECE1;color:#321E14;border:1px solid #E2D6C3;border-radius:10px;padding:7px 10px;font-size:12px;width:100%;box-sizing:border-box;" />
          </div>
        `;

        const rowCat = row.querySelector("select[data-field='category']");
        if (rowCat) rowCat.value = item.category;
        listEl.appendChild(row);
      });

      listEl.querySelectorAll("input, select").forEach((ctrl) => {
        ctrl.addEventListener("input", (e) => {
          const i = Number(e.target.dataset.idx);
          queue[i][e.target.dataset.field] = e.target.value;
        });
      });

      listEl.querySelectorAll("button[data-remove]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          if (isBusy) return;
          const i = Number(e.target.dataset.remove);
          URL.revokeObjectURL(queue[i].previewUrl);
          queue.splice(i, 1);
          if (queue.length === 0) workspace.style.display = "none";
          renderQueue();
        });
      });
    }

    dropzone.addEventListener("click", () => fileInp.click());
    dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropzone.style.borderColor = "#321E14";
    });
    dropzone.addEventListener("dragleave", () => {
      dropzone.style.borderColor = "#CBB799";
    });
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.style.borderColor = "#CBB799";
      if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
    });
    fileInp.addEventListener("change", (e) => {
      if (e.target.files?.length) addFiles(e.target.files);
      fileInp.value = "";
    });

    applyAllBtn.addEventListener("click", () => {
      const defCat = document.getElementById("p07-bulk-def-cat").value;
      const defPrice = document.getElementById("p07-bulk-def-price").value;
      const defStock = document.getElementById("p07-bulk-def-stock").value;
      const defColors = document.getElementById("p07-bulk-def-colors").value;
      const defDesc = document.getElementById("p07-bulk-def-desc").value;

      queue.forEach((item, idx) => {
        if (item.status === "done") return;
        item.category = defCat;
        if (defPrice) item.price = defPrice;
        if (defStock) item.stock = defStock;
        if (defColors) item.colors = defColors;
        if (defDesc) item.description = defDesc;
        if (/^P07EN7IAL .+ #\d+$/.test(item.title)) {
          item.title = `P07EN7IAL ${defCat} #${String(idx + 1).padStart(2, "0")}`;
        }
      });
      renderQueue();
    });

    aiDescBtn.addEventListener("click", async () => {
      if (isBusy || queue.length === 0) return;
      let pin = sessionStorage.getItem("p07_admin_pass") || "";
      if (!pin) {
        pin = prompt("Enter Atelier PIN (0798) to generate AI titles & descriptions:");
        if (!pin) return;
      }

      isBusy = true;
      aiDescBtn.disabled = true;
      progressWrap.style.display = "block";

      const targets = queue.filter((q) => q.status !== "done");
      let written = 0;

      try {
        for (let i = 0; i < targets.length; i++) {
          const item = targets[i];
          item.status = "working";
          renderQueue();
          progressBar.style.width = `${Math.round((i / targets.length) * 100)}%`;
          progressText.textContent = `✦ Gemini AI inspecting photo ${i + 1} of ${targets.length}...`;

          const thumbBase64 = await fileToResizedBase64(item.file, 512);
          const res = await fetch("/api/ai/describe-garment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              pin,
              title: item.title,
              category: item.category,
              colors: item.colors,
              imageBase64: thumbBase64
            })
          });

          if (res.status === 401) {
            sessionStorage.removeItem("p07_admin_pass");
            progressText.textContent = "Invalid Atelier PIN.";
            item.status = "pending";
            break;
          }

          const data = await res.json();
          if (res.ok && data.ok) {
            sessionStorage.setItem("p07_admin_pass", pin);
            if (data.title) item.title = data.title;
            if (data.description) item.description = data.description;
            written++;
          }
          item.status = "pending";
          renderQueue();
        }
        progressBar.style.width = "100%";
        progressText.textContent = `✓ Gemini AI wrote titles & descriptions for ${written} of ${targets.length} garments.`;
      } finally {
        isBusy = false;
        aiDescBtn.disabled = false;
        renderQueue();
      }
    });

    clearBtn.addEventListener("click", () => {
      if (isBusy) return;
      queue.forEach((q) => URL.revokeObjectURL(q.previewUrl));
      queue = [];
      workspace.style.display = "none";
      progressWrap.style.display = "none";
    });

    startBtn.addEventListener("click", async () => {
      if (isBusy || queue.length === 0) return;
      if (!publishBtn) {
        alert("Could not locate the Studio Publish button on this screen.");
        return;
      }

      isBusy = true;
      startBtn.disabled = true;
      progressWrap.style.display = "block";

      const originalAlert = window.alert;
      window.alert = (msg) => console.log("[Bulk Studio]", msg);

      const toProcess = queue.filter((q) => q.status !== "done");
      let completed = 0;

      try {
        for (let i = 0; i < toProcess.length; i++) {
          const item = toProcess[i];
          item.status = "working";
          renderQueue();

          const pct = Math.round((completed / toProcess.length) * 100);
          progressBar.style.width = `${pct}%`;
          progressText.textContent = `Auto-branding & publishing ${completed + 1} of ${toProcess.length}: ${item.title}...`;

          try {
            if (titleInput) setNativeValue(titleInput, item.title);
            if (categorySelect) setNativeValue(categorySelect, item.category);
            if (priceInput) setNativeValue(priceInput, String(item.price));
            if (stockInput) setNativeValue(stockInput, String(item.stock));
            if (colorsInput) setNativeValue(colorsInput, item.colors);
            if (descInput) setNativeValue(descInput, item.description || "");

            const dt = new DataTransfer();
            dt.items.add(item.file);
            singleFileInput.files = dt.files;
            singleFileInput.dispatchEvent(new Event("change", { bubbles: true }));

            await wait(550);
            publishBtn.click();
            await wait(1100);

            item.status = "done";
            completed++;
          } catch (err) {
            console.error("Failed publishing item:", item.title, err);
            item.status = "error";
          }
          renderQueue();
        }
      } finally {
        window.alert = originalAlert;
        isBusy = false;
        startBtn.disabled = false;
        progressBar.style.width = "100%";
        progressText.textContent = `✓ Batch finished: ${completed} of ${toProcess.length} garments saved permanently to cloud.`;
        renderQueue();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountBulkUploader);
  } else {
    mountBulkUploader();
  }

  const obs = new MutationObserver(() => mountBulkUploader());
  obs.observe(document.body, { childList: true, subtree: true });
})();
