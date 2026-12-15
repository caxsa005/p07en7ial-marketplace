(function () {
  function cleanTitleFromFilename(filename, index, fallbackPrefix) {
    const base = filename.replace(/\.[^/.]+$/, "").trim();
    if (/^(img|dsc|pxl|screenshot|whatsapp|photo|image|pic|vid|untitled|cam|snap|\d+)[\s_-]*[\d_-]*$/i.test(base) || base.length < 3) {
      return `${fallbackPrefix || "P07EN7IAL Piece"} #${String(index + 1).padStart(2, "0")}`;
    }
    return base.replace(/[_-]+/g, " ").replace(/\s+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function findStudioControl(labelKeywords, tagPreference) {
    const labels = Array.from(document.querySelectorAll("label, div, span, p"));
    for (const kw of labelKeywords) {
      const upperKw = kw.toUpperCase();
      const matched = labels.find((el) => {
        if (el.children.length > 2) return false;
        const txt = (el.textContent || "").trim().toUpperCase();
        return txt === upperKw || (txt.startsWith(upperKw) && txt.length < upperKw.length + 22);
      });
      if (matched) {
        let container = matched.parentElement;
        for (let depth = 0; depth < 3 && container; depth++) {
          const ctrl = container.querySelector(tagPreference || "input:not([type='file']), select, textarea");
          if (ctrl && !ctrl.closest("#p07-bulk-uploader-card")) return ctrl;
          container = container.parentElement;
        }
      }
    }
    return null;
  }

  function setNativeValue(el, value) {
    if (!el) return;
    const proto = el.tagName === "SELECT" ? HTMLSelectElement.prototype : el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
    descriptor && descriptor.set ? descriptor.set.call(el, value) : (el.value = value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function fileToResizedBase64(file, maxSide = 512) {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }

  function mountBulkUploader() {
    if (document.getElementById("p07-bulk-uploader-card")) return;
    const singleFileInput = Array.from(document.querySelectorAll("input[type='file']")).find(
      (inp) => !inp.closest("#p07-bulk-uploader-card") && !inp.closest("#p07-studio-ai-panel")
    );
    if (!singleFileInput) return;

    const studioFormCard = singleFileInput.closest("form") || singleFileInput.closest("[class*='card']") || singleFileInput.parentElement?.parentElement;
    if (!studioFormCard || !studioFormCard.parentElement) return;

    const titleInput = findStudioControl(["PIECE TITLE"], "input");
    const categorySelect = findStudioControl(["CATEGORY"], "select, input");
    const priceInput = findStudioControl(["PRICE"], "input");
    const stockInput = findStudioControl(["PIECES AVAILABLE", "STOCK", "QUANTITY"], "input");
    const colorsInput = findStudioControl(["AVAILABLE COLORS", "COLORS"], "input, textarea");
    const descInput = findStudioControl(["DESCRIPTION", "DETAILS"], "textarea, input");

    const findPublishBtn = () => Array.from(document.querySelectorAll("button")).find((b) => {
  if (b.closest("#p07-bulk-uploader-card") || b.closest("#p07-studio-ai-panel") || b.closest("#p07-studio-delivery-panel")) return false;
  if (b.disabled || !b.offsetParent) return false;
  const t = (b.textContent || "").toUpperCase();
  return t.includes("PUBLISH") && !t.includes("DELIVERY") && !t.includes("ALL");
});

    const card = document.createElement("div");
    card.id = "p07-bulk-uploader-card";
    card.style.cssText = "background:#CFC2AE;border:1px solid #DCD1BF;border-radius:24px;padding:22px;margin-bottom:20px;color:#321E14;font-family:system-ui,-apple-system,sans-serif;";

    const categoryOptionsHTML =
      categorySelect && categorySelect.tagName === "SELECT"
        ? categorySelect.innerHTML
        : `<option value="Knitwear">Knitwear</option><option value="Tailoring">Tailoring</option><option value="Outerwear">Outerwear</option><option value="Footwear & Bags">Footwear & Bags</option><option value="Accessories">Accessories</option>`;

    card.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
        <h3 style="margin:0;font-family:Georgia,serif;font-size:22px;font-weight:500;">Bulk Upload</h3>
        <label for="p07-bulk-file-input" style="background:#321E14;color:#D8CCB9;border-radius:999px;padding:10px 20px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;cursor:pointer;">
          + Select Photos
        </label>
        <input id="p07-bulk-file-input" type="file" accept="image/*" multiple style="display:none;" />
      </div>

      <div id="p07-bulk-dropzone" style="border:1.5px dashed #B9A78C;background:#D8CCB9;border-radius:16px;padding:16px;text-align:center;cursor:pointer;margin-bottom:14px;font-size:12px;font-weight:600;">
        Drop photos here or click "+ Select Photos"
      </div>

      <div id="p07-bulk-workspace" style="display:none;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;padding:12px;border-radius:14px;background:#D8CCB9;border:1px solid #DCD1BF;margin-bottom:12px;">
          <select id="p07-bulk-def-cat" style="background:#E8DFD0;color:#321E14;border:1px solid #D4C5AE;border-radius:10px;padding:8px 10px;font-size:12px;">${categoryOptionsHTML}</select>
          <input id="p07-bulk-def-price" type="number" placeholder="Price" value="${priceInput ? priceInput.value || 15000 : 15000}" style="background:#E8DFD0;color:#321E14;border:1px solid #D4C5AE;border-radius:10px;padding:8px 10px;font-size:12px;" />
          <input id="p07-bulk-def-stock" type="number" placeholder="Qty" value="${stockInput ? stockInput.value || 3 : 3}" style="background:#E8DFD0;color:#321E14;border:1px solid #D4C5AE;border-radius:10px;padding:8px 10px;font-size:12px;" />
          <input id="p07-bulk-def-colors" type="text" placeholder="Colors" value="${colorsInput ? colorsInput.value || "Sand Beige:#D8C3A5, Chocolate:#3B2418" : "Sand Beige:#D8C3A5, Chocolate:#3B2418"}" style="background:#E8DFD0;color:#321E14;border:1px solid #D4C5AE;border-radius:10px;padding:8px 10px;font-size:12px;" />
          <input id="p07-bulk-def-desc" type="text" placeholder="Default description" style="grid-column:1 / -1;background:#E8DFD0;color:#321E14;border:1px solid #D4C5AE;border-radius:10px;padding:8px 10px;font-size:12px;" />
          <div style="grid-column:1 / -1;display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
            <button id="p07-bulk-apply-all" type="button" style="background:#D8CCB9;color:#321E14;border:1px solid #321E14;border-radius:999px;padding:8px 14px;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;cursor:pointer;">Apply Defaults</button>
            <button id="p07-bulk-ai-desc" type="button" style="background:#321E14;color:#D8CCB9;border:none;border-radius:999px;padding:8px 16px;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;cursor:pointer;">✦ AI Descriptions</button>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
          <div id="p07-bulk-summary" style="font-size:12px;font-weight:700;">0 items</div>
          <div style="display:flex;gap:8px;">
            <button id="p07-bulk-clear" type="button" style="background:#D8CCB9;color:#321E14;border:1px solid #D4C5AE;border-radius:999px;padding:9px 14px;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;cursor:pointer;">Clear</button>
            <button id="p07-bulk-start" type="button" style="background:#321E14;color:#D8CCB9;border:none;border-radius:999px;padding:10px 20px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;cursor:pointer;">Publish All</button>
          </div>
        </div>

        <div id="p07-bulk-progress-wrap" style="display:none;margin-bottom:12px;">
          <div style="height:6px;background:#DCD1BF;border-radius:999px;overflow:hidden;">
            <div id="p07-bulk-progress-bar" style="height:100%;width:0%;background:#321E14;transition:width 0.2s;"></div>
          </div>
          <div id="p07-bulk-progress-text" style="font-size:11px;font-weight:600;margin-top:5px;"></div>
        </div>

        <div id="p07-bulk-list" style="max-height:480px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;"></div>
      </div>
    `;

    studioFormCard.parentElement.insertBefore(card, studioFormCard);

    const fileInp = document.getElementById("p07-bulk-file-input");
    const dropzone = document.getElementById("p07-bulk-dropzone");
    const workspace = document.getElementById("p07-bulk-workspace");
    const listEl = document.getElementById("p07-bulk-list");
    const summaryEl = document.getElementById("p07-bulk-summary");
    const startBtn = document.getElementById("p07-bulk-start");
         document.getElementById("p07-bulk-def-stock").value = "1";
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

      Array.from(fileList)
        .filter((f) => f.type.startsWith("image/"))
        .forEach((file) => {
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
            status: "pending"
          });
        });

      if (queue.length > 0) {
        workspace.style.display = "block";
        renderQueue();
      }
    }

    function renderQueue() {
      const pending = queue.filter((q) => q.status !== "done").length;
      summaryEl.textContent = `${queue.length} queued (${pending} pending)`;
      startBtn.textContent = `Publish All (${pending})`;

      listEl.innerHTML = "";
      queue.forEach((item, idx) => {
        const row = document.createElement("div");
        row.style.cssText = "padding:10px;border-radius:14px;border:1px solid #DCD1BF;background:#D8CCB9;display:flex;flex-direction:column;gap:6px;";
        const statusBadge =
          item.status === "done"
            ? `<span style="font-size:11px;font-weight:700;">✓</span>`
            : item.status === "working"
            ? `<span style="font-size:11px;font-weight:700;">...</span>`
            : `<button type="button" data-remove="${idx}" style="background:transparent;border:1px solid #D4C5AE;border-radius:6px;padding:4px 7px;font-size:11px;cursor:pointer;">✕</button>`;

        row.innerHTML = `
          <div style="display:grid;grid-template-columns:50px 1.4fr 1fr 0.7fr 0.5fr auto;gap:6px;align-items:center;">
            <img src="${item.previewUrl}" alt="" style="width:46px;height:46px;object-fit:cover;border-radius:8px;" />
            <input data-idx="${idx}" data-field="title" value="${item.title.replace(/"/g, "&quot;")}" placeholder="Title" style="background:#E8DFD0;color:#321E14;border:1px solid #D4C5AE;border-radius:8px;padding:6px 8px;font-size:12px;width:100%;box-sizing:border-box;" />
            <select data-idx="${idx}" data-field="category" style="background:#E8DFD0;color:#321E14;border:1px solid #D4C5AE;border-radius:8px;padding:6px;font-size:12px;width:100%;">${categoryOptionsHTML}</select>
            <input data-idx="${idx}" data-field="price" type="number" value="${item.price}" placeholder="Price" style="background:#E8DFD0;color:#321E14;border:1px solid #D4C5AE;border-radius:8px;padding:6px 8px;font-size:12px;width:100%;box-sizing:border-box;" />
            <input data-idx="${idx}" data-field="stock" type="number" value="${item.stock}" placeholder="Qty" style="background:#E8DFD0;color:#321E14;border:1px solid #D4C5AE;border-radius:8px;padding:6px 8px;font-size:12px;width:100%;box-sizing:border-box;" />
            <div style="text-align:right;min-width:34px;">${statusBadge}</div>
          </div>
          <input data-idx="${idx}" data-field="description" value="${(item.description || "").replace(/"/g, "&quot;")}" placeholder="Item description..." style="background:#E8DFD0;color:#321E14;border:1px solid #D4C5AE;border-radius:8px;padding:6px 9px;font-size:12px;width:100%;box-sizing:border-box;" />
        `;
        const rowCat = row.querySelector("select[data-field='category']");
        if (rowCat) rowCat.value = item.category;
        listEl.appendChild(row);
      });

      listEl.querySelectorAll("input, select").forEach((ctrl) => {
        ctrl.addEventListener("input", (e) => {
          queue[Number(e.target.dataset.idx)][e.target.dataset.field] = e.target.value;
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

    dropzone.onclick = () => fileInp.click();
    dropzone.ondragover = (e) => e.preventDefault();
    dropzone.ondrop = (e) => { e.preventDefault(); if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files); };
    fileInp.onchange = (e) => { if (e.target.files?.length) addFiles(e.target.files); fileInp.value = ""; };

    applyAllBtn.onclick = () => {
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
        if (/^P07EN7IAL .+ #\d+$/.test(item.title)) item.title = `P07EN7IAL ${defCat} #${String(idx + 1).padStart(2, "0")}`;
      });
      renderQueue();
    };

    aiDescBtn.onclick = async () => {
      if (isBusy || queue.length === 0) return;
      let pin = sessionStorage.getItem("p07_admin_pass") || prompt("Atelier PIN:") || "";
      if (!pin) return;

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
          progressText.textContent = `AI ${i + 1}/${targets.length}...`;

          const thumbBase64 = await fileToResizedBase64(item.file, 512);
          const res = await fetch("/api/ai/describe-garment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pin, title: item.title, category: item.category, colors: item.colors, imageBase64: thumbBase64 })
          });
          if (res.status === 401) { sessionStorage.removeItem("p07_admin_pass"); item.status = "pending"; break; }
          const data = await res.json();
          if (res.ok && data.ok) {
            sessionStorage.setItem("p07_admin_pass", pin);
            if (data.title) item.title = data.title;
            if (data.description) item.description = data.description;
                  item.stock = "1";
                  try {
                    const pr = await fetch("/api/ai/price-garment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin, title: item.title, category: item.category, imageBase64: thumbBase64 }) });
                    const pd = await pr.json();
                    if (pr.ok && pd.ok && pd.price) {
                      item.price = String(pd.price);
                      window.__p07Priced = (window.__p07Priced || 0) + 1;
                      progressText.textContent = "Item " + (i + 1) + ": online KES " + pd.basePrice + " + " + pd.markup + " = KES " + pd.price + (pd.source === "estimate" ? " (estimate)" : "");
                    } else {
                      window.__p07PriceFail = (window.__p07PriceFail || 0) + 1;
                      window.__p07PriceWhy = pd.reason || pd.error || "no price returned";
                    }
                  } catch (e) {
                    window.__p07PriceFail = (window.__p07PriceFail || 0) + 1;
                    window.__p07PriceWhy = e.message;
                  }
            written++;
          }
          item.status = "pending";
          renderQueue();
        }
        progressBar.style.width = "100%";
        progressText.textContent = `✓ ${written}/${targets.length} described. Priced ${window.__p07Priced || 0}, no price ${window.__p07PriceFail || 0}` + (window.__p07PriceWhy ? " (" + window.__p07PriceWhy + ")" : ""); window.__p07Priced = 0; window.__p07PriceFail = 0; window.__p07PriceWhy = "";
      } finally {
        isBusy = false;
        aiDescBtn.disabled = false;
        renderQueue();
      }
    };

    clearBtn.onclick = () => {
      if (isBusy) return;
      queue.forEach((q) => URL.revokeObjectURL(q.previewUrl));
      queue = [];
      workspace.style.display = "none";
      progressWrap.style.display = "none";
    };

    startBtn.onclick = async () => {
      if (isBusy || queue.length === 0) return;
           if (!findPublishBtn()) { alert("Publish button not found. Open the Studio's 1. Upload tab so the form is visible, then try again."); return; }
      isBusy = true;
      startBtn.disabled = true;
      progressWrap.style.display = "block";
      const originalAlert = window.alert;
      window.alert = () => {};
      const toProcess = queue.filter((q) => q.status !== "done");
      let completed = 0;

      try {
        for (let i = 0; i < toProcess.length; i++) {
          const item = toProcess[i];
          item.status = "working";
          renderQueue();
          progressBar.style.width = `${Math.round((completed / toProcess.length) * 100)}%`;
          progressText.textContent = `Publishing ${completed + 1}/${toProcess.length}...`;

          try {
            const inBulk = (el) => el && !el.closest("#p07-bulk-uploader-card") && !el.closest("#p07-studio-ai-panel");
                     const singleFileInput = Array.from(document.querySelectorAll("input[type='file']")).find(inBulk);
                     const titleInput = findStudioControl(["PIECE TITLE", "TITLE"], "input");
                     const categorySelect = findStudioControl(["CATEGORY"], "select, input");
                     const priceInput = findStudioControl(["PRICE"], "input");
                     const stockInput = findStudioControl(["PIECES AVAILABLE", "STOCK", "QUANTITY"], "input");
                     const colorsInput = findStudioControl(["AVAILABLE COLORS", "COLORS"], "input, textarea");
                     const descInput = findStudioControl(["DESCRIPTION", "DETAILS"], "textarea, input");
                     if (!singleFileInput) throw new Error("Studio photo input not found");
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
            const pb = findPublishBtn(); if (!pb) throw new Error("Publish button not found"); pb.click();
            await wait(2200);
            item.status = "done";
            completed++;
          } catch (err) {
            item.status = "error";
          }
          renderQueue();
        }
      } finally {
        window.alert = originalAlert;
        isBusy = false;
        startBtn.disabled = false;
        progressBar.style.width = "100%";
        progressText.textContent = `✓ ${completed}/${toProcess.length} published.`;
        renderQueue();
      }
    };
  }

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", mountBulkUploader) : mountBulkUploader();
  new MutationObserver(mountBulkUploader).observe(document.body, { childList: true, subtree: true });
})();
