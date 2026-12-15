const express = require('express');
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 3000;

const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(__dirname, 'public', 'uploads');
const DB_FILE = path.join(DATA_DIR, 'marketplace.json');
const DELIVERY_ZONES_FILE = path.join(DATA_DIR, 'delivery-zones.json');
const AI_HISTORY_FILE = path.join(DATA_DIR, 'ai-history.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

app.use(express.json({ limit: '25mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim().replace(/\)+$/, '');
const SUPABASE_SERVICE_KEY = (process.env.SUPABASE_SERVICE_KEY || '').trim();
const supabase =
  SUPABASE_URL && SUPABASE_SERVICE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, { auth: { persistSession: false } })
    : null;

const GARMENTS_BUCKET = 'garments';
const STATE_BUCKET = 'p07-state';

const defaultData = {
  settings: {
    brandName: 'P07EN7IAL',
    catchphrase: 'For The Better',
    conciergeName: 'PETER PASCAL',
    conciergePhone: '0798312736',
    currency: 'KES',
    deliveryNote: 'Nairobi Courier',
    dropNotice: 'COLLECTION 01',
    adminPin: '0798'
  },
  products: [
    {
      id: 'p07-001',
      title: 'Solaris Gradient Ribbed Knit',
      category: 'Knitwear',
      price: 14500,
      piecesAvailable: 4,
      colors: [
        { name: 'Saffron Amber', hex: '#F59E0B' },
        { name: 'Chocolate Espresso', hex: '#3B2314' },
        { name: 'Desert Sand', hex: '#D8C3A5' }
      ],
      sizes: ['M', 'L', 'XL'],
      description: 'Heavyweight architectural ribbed knitwear engineered for effortless drape and commanding silhouette.',
      image: 'manu.jpeg',
      featured: true,
      active: true
    },
    {
      id: 'p07-002',
      title: 'Sovereign Crimson Halter Set',
      category: 'Tailoring',
      price: 18500,
      piecesAvailable: 3,
      colors: [
        { name: 'Deep Crimson', hex: '#7F1D1D' },
        { name: 'Obsidian Black', hex: '#141414' },
        { name: 'Ivory Silk', hex: '#FAF7F2' }
      ],
      sizes: ['S', 'M', 'L'],
      description: 'Razor-pressed structured halter tailoring accented with brushed gold statement buttons.',
      image: 'manu.jpeg',
      featured: false,
      active: true
    },
    {
      id: 'p07-003',
      title: 'Atelier Court Low & Obsidian Bag',
      category: 'Footwear & Bags',
      price: 16000,
      piecesAvailable: 5,
      colors: [
        { name: 'Ivory Cream', hex: '#F5F0E6' },
        { name: 'Saddle Brown', hex: '#5C3A21' }
      ],
      sizes: ['40', '41', '42', '43'],
      description: 'Minimalist ivory court silhouette paired with a high-gloss structured carryall.',
      image: 'manu.jpeg',
      featured: false,
      active: true
    }
  ],
  reservations: []
};

function readLocalJSON(filePath, fallback) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
  } catch (e) {}
  return JSON.parse(JSON.stringify(fallback));
}

let dbCache = readLocalJSON(DB_FILE, defaultData);
let zonesCache = readLocalJSON(DELIVERY_ZONES_FILE, []);
let aiHistoryCache = readLocalJSON(AI_HISTORY_FILE, { visitorLogs: [], managerLogs: [] });
let cloudReady = false;

async function ensureBucket(name, isPublic) {
  const { data: existing } = await supabase.storage.getBucket(name);
  if (!existing) {
    await supabase.storage.createBucket(name, { public: isPublic });
  }
}

async function initCloudStorage() {
  if (!supabase) return;
  try {
    await ensureBucket(GARMENTS_BUCKET, true);
    await ensureBucket(STATE_BUCKET, false);

    const { data: dbBlob, error: dbErr } = await supabase.storage.from(STATE_BUCKET).download('marketplace.json');
    if (!dbErr && dbBlob) {
      const parsed = JSON.parse(await dbBlob.text());
      if (parsed && Array.isArray(parsed.products)) {
        dbCache = parsed;
        fs.writeFileSync(DB_FILE, JSON.stringify(dbCache, null, 2));
      }
    } else {
      await supabase.storage.from(STATE_BUCKET).upload('marketplace.json', Buffer.from(JSON.stringify(dbCache, null, 2)), {
        contentType: 'application/json',
        upsert: true
      });
    }

    const { data: zonesBlob, error: zonesErr } = await supabase.storage.from(STATE_BUCKET).download('delivery-zones.json');
    if (!zonesErr && zonesBlob) {
      const parsedZones = JSON.parse(await zonesBlob.text());
      if (Array.isArray(parsedZones) && parsedZones.length > 0) {
        zonesCache = parsedZones;
        fs.writeFileSync(DELIVERY_ZONES_FILE, JSON.stringify(zonesCache, null, 2));
      }
    } else if (zonesCache.length > 0) {
      await supabase.storage.from(STATE_BUCKET).upload('delivery-zones.json', Buffer.from(JSON.stringify(zonesCache, null, 2)), {
        contentType: 'application/json',
        upsert: true
      });
    }

    const { data: aiBlob, error: aiErr } = await supabase.storage.from(STATE_BUCKET).download('ai-history.json');
    if (!aiErr && aiBlob) {
      const parsedAi = JSON.parse(await aiBlob.text());
      if (parsedAi && Array.isArray(parsedAi.visitorLogs)) {
        aiHistoryCache = parsedAi;
        fs.writeFileSync(AI_HISTORY_FILE, JSON.stringify(aiHistoryCache, null, 2));
      }
    }

    cloudReady = true;
    console.log('Supabase permanent cloud storage connected.');
  } catch (err) {
    console.error('Supabase init error:', err.message);
  }
}

const cloudInitPromise = initCloudStorage();

app.use('/api', async (req, res, next) => {
  await cloudInitPromise;
  next();
});

async function writeDB(data) {
  dbCache = data;
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  if (supabase) {
    await supabase.storage.from(STATE_BUCKET).upload('marketplace.json', Buffer.from(JSON.stringify(data, null, 2)), {
      contentType: 'application/json',
      upsert: true
    });
  }
}

async function writeDeliveryZones(zones) {
  zonesCache = zones;
  fs.writeFileSync(DELIVERY_ZONES_FILE, JSON.stringify(zones, null, 2));
  if (supabase) {
    await supabase.storage.from(STATE_BUCKET).upload('delivery-zones.json', Buffer.from(JSON.stringify(zones, null, 2)), {
      contentType: 'application/json',
      upsert: true
    });
  }
}

async function writeAiHistory(history) {
  aiHistoryCache = history;
  fs.writeFileSync(AI_HISTORY_FILE, JSON.stringify(history, null, 2));
  if (supabase) {
    await supabase.storage.from(STATE_BUCKET).upload('ai-history.json', Buffer.from(JSON.stringify(history, null, 2)), {
      contentType: 'application/json',
      upsert: true
    });
  }
}

function isValidAdmin(pinOrPass) {
  const provided = String(pinOrPass || '').trim();
  const validPin = String(dbCache.settings.adminPin || '0798');
  const validPass = String(process.env.ADMIN_PASSWORD || '');
  return provided === validPin || (validPass && provided === validPass);
}

async function callGemini({ systemPrompt, userText, imageBase64 }) {
  const apiKey = (process.env.GEMINI_API_KEY || dbCache.settings.geminiApiKey || '').trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured yet. Add it in Render Environment or Manager AI Settings.');
  }

  const parts = [];
  if (userText) parts.push({ text: userText });

  if (imageBase64 && typeof imageBase64 === 'string') {
    const match = imageBase64.match(/^data:(image\/[a-zA-Z0-9+]+);base64,(.+)$/);
    if (match) {
      parts.push({
        inlineData: {
          mimeType: match[1],
          data: match[2]
        }
      });
    }
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.7 }
    })
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || 'Gemini API request failed');
  }

  return data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
}

app.get('/api/storage-status', (req, res) => {
  res.json({
    cloudConfigured: Boolean(supabase),
    cloudReady,
    geminiConfigured: Boolean((process.env.GEMINI_API_KEY || dbCache.settings.geminiApiKey || '').trim())
  });
});

// Get full marketplace state (strips adminPin and geminiApiKey from public view)
app.get('/api/state', (req, res) => {
  const { adminPin, geminiApiKey, ...safeSettings } = dbCache.settings;
  res.json({
    settings: safeSettings,
    products: dbCache.products,
    reservations: dbCache.reservations
  });
});

// Verify admin PIN
app.post('/api/auth', (req, res) => {
  if (isValidAdmin(req.body.pin)) {
    return res.json({ ok: true, adminPin: dbCache.settings.adminPin });
  }
  res.status(401).json({ ok: false, error: 'Invalid Atelier PIN' });
});

// Upload image to Supabase Cloud Storage
app.post('/api/upload', async (req, res) => {
  try {
    const { imageData, filename } = req.body;
    const matches = imageData.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
    if (!matches) return res.status(400).json({ error: 'Invalid image payload' });

    const rawType = matches[1].toLowerCase();
    const ext = rawType === 'jpeg' ? 'jpg' : rawType;
    const mimeType = `image/${rawType === 'jpg' ? 'jpeg' : rawType}`;
    const buffer = Buffer.from(matches[2], 'base64');
    const safeName = `p07_${Date.now()}_${(filename || 'piece').replace(/[^a-z0-9]/gi, '_').toLowerCase()}.${ext}`;

    if (supabase) {
      const { error } = await supabase.storage.from(GARMENTS_BUCKET).upload(safeName, buffer, {
        contentType: mimeType,
        upsert: true
      });
      if (error) throw new Error(error.message);

      const { data: publicData } = supabase.storage.from(GARMENTS_BUCKET).getPublicUrl(safeName);
      return res.json({ url: publicData.publicUrl });
    }

    fs.writeFileSync(path.join(UPLOADS_DIR, safeName), buffer);
    res.json({ url: `/uploads/${safeName}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create or update product
app.post('/api/products', async (req, res) => {
  const item = req.body;
  if (item.featured) {
    dbCache.products.forEach((p) => { p.featured = false; });
  }
  const existingIndex = dbCache.products.findIndex((p) => p.id === item.id);
  if (existingIndex >= 0) {
    dbCache.products[existingIndex] = { ...dbCache.products[existingIndex], ...item };
  } else {
    item.id = 'p07-' + Date.now();
    dbCache.products.unshift(item);
  }
  await writeDB(dbCache);
  res.json({ ok: true, products: dbCache.products });
});

// Delete product
app.delete('/api/products/:id', async (req, res) => {
  dbCache.products = dbCache.products.filter((p) => p.id !== req.params.id);
  await writeDB(dbCache);
  res.json({ ok: true, products: dbCache.products });
});

// Update marketplace settings
app.post('/api/settings', async (req, res) => {
  const incoming = { ...req.body };
  if (!incoming.adminPin) delete incoming.adminPin;
  dbCache.settings = { ...dbCache.settings, ...incoming };
  await writeDB(dbCache);
  res.json({ ok: true, settings: dbCache.settings });
});


// Submit multi-item customer order
app.post('/api/reservations/batch', async (req, res) => {
  const { customerName, customerPhone, deliveryZone, deliveryFee, notes, items } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Bag is empty' });
  }

  const cleanItems = items.map((it) => ({
    productId: it.productId || '',
    title: String(it.title || 'Piece'),
    price: Number(it.price) || 0,
    quantity: Math.max(1, Number(it.quantity) || 1),
    size: it.size || '',
    color: it.color || ''
  }));

  const itemsTotal = cleanItems.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const summaryTitle = cleanItems.map((it) => `${it.quantity}x ${it.title}${it.size ? ' (' + it.size + ')' : ''}`).join(', ');

  const order = {
    id: 'ORD-' + Math.floor(1000 + Math.random() * 9000),
    createdAt: new Date().toISOString(),
    status: 'Pending',
    customerName: customerName || 'Client',
    customerPhone: customerPhone || '',
    deliveryZone: deliveryZone || '',
    deliveryFee: deliveryFee || '',
    notes: notes || '',
    productId: cleanItems[0].productId,
    productTitle: summaryTitle,
    quantity: cleanItems.reduce((sum, it) => sum + it.quantity, 0),
    totalAmount: itemsTotal,
    items: cleanItems
  };

  dbCache.reservations.unshift(order);
  await writeDB(dbCache);
  res.json({ ok: true, order });
});

// Submit customer reservation
app.post('/api/reservations', async (req, res) => {
  const order = {
    id: 'REQ-' + Math.floor(1000 + Math.random() * 9000),
    createdAt: new Date().toISOString(),
    status: 'Pending',
    ...req.body
  };
  dbCache.reservations.unshift(order);
  await writeDB(dbCache);
  res.json({ ok: true, order });
});

// Confirm reservation & decrement stock
app.post('/api/reservations/:id/confirm', async (req, res) => {
  const order = dbCache.reservations.find((r) => r.id === req.params.id);
  if (order && order.status !== 'Confirmed') {
    order.status = 'Confirmed';
    if (Array.isArray(order.items) && order.items.length > 0) {
      order.items.forEach((it) => {
        const prod = dbCache.products.find((p) => p.id === it.productId);
        if (prod && prod.piecesAvailable > 0) {
          prod.piecesAvailable = Math.max(0, prod.piecesAvailable - (Number(it.quantity) || 1));
        }
      });
    } else {
      const prod = dbCache.products.find((p) => p.id === order.productId);
      if (prod && prod.piecesAvailable > 0) {
        prod.piecesAvailable = Math.max(0, prod.piecesAvailable - (Number(order.quantity) || 1));
      }
    }
    await writeDB(dbCache);
  }
  res.json({ ok: true, products: dbCache.products, reservations: dbCache.reservations });
});

// --- Delivery Zones Admin & Public API ---
app.get('/api/delivery-zones', (req, res) => {
  if (process.env.DELIVERY_ZONES_JSON) {
    try { return res.json(JSON.parse(process.env.DELIVERY_ZONES_JSON)); } catch (e) {}
  }
  res.json(zonesCache);
});

app.post('/api/delivery-zones', async (req, res) => {
  const providedPass = req.headers['x-admin-password'] || (req.body && req.body.password);
  if (!isValidAdmin(providedPass)) {
    return res.status(401).json({ error: 'Invalid admin password' });
  }
  const zones = req.body && req.body.zones;
  if (!Array.isArray(zones)) {
    return res.status(400).json({ error: 'Invalid zones payload' });
  }
  await writeDeliveryZones(zones);
  res.json({ ok: true, zones: zonesCache });
});

// --- In-System Gemini AI (Public Concierge + Private Manager Backend) ---
app.post('/api/ai/chat', async (req, res) => {
  try {
    const { message, mode, pin, locationText, imageBase64 } = req.body || {};
    if (!message && !imageBase64) {
      return res.status(400).json({ error: 'Message or image is required' });
    }

    const catalogSummary = dbCache.products
      .filter((p) => p.active !== false)
      .map((p) => `- ${p.title} (${p.category}): KES ${p.price}, ${p.piecesAvailable} in stock. ${p.description || ''}`)
      .join('\n');

    const zonesSummary = zonesCache
      .map((z) => `- ${z.name}: ${z.fee} (${z.eta})`)
      .join('\n');

    if (mode === 'manager') {
      if (!isValidAdmin(pin)) {
        return res.status(401).json({ error: 'Invalid Atelier PIN' });
      }

      const recentVisitorQs = aiHistoryCache.visitorLogs
        .slice(0, 10)
        .map((v) => `[${v.createdAt}] (${v.location || 'Unknown area'}): "${v.userMessage}"`)
        .join('\n');

      const managerSystem = `You are the private Atelier Operations & Merchandising AI for P07EN7IAL ("For The Better"), an editorial fashion house in Nairobi, Kenya.
You assist the founder/manager with adding clothes to the catalog, writing luxury descriptions, pricing, and analyzing customer inquiries.

CURRENT CATALOG:
${catalogSummary || 'No items yet.'}

DELIVERY ZONES:
${zonesSummary || 'Default Nairobi zones.'}

RECENT CUSTOMER STOREFRONT INQUIRIES:
${recentVisitorQs || 'None yet.'}

IMPORTANT INSTRUCTION FOR ADDING CLOTHES:
Whenever the manager asks to add, create, draft, or upload a garment (or sends a garment photo), include a structured JSON block at the very end of your response wrapped strictly between <<<GARMENT_JSON>>> and <<<END_GARMENT>>> using this exact schema:
<<<GARMENT_JSON>>>
{
  "title": "Luxury Piece Title",
  "category": "Knitwear",
  "price": 15000,
  "piecesAvailable": 3,
  "colors": [{"name": "Sand Beige", "hex": "#D8C3A5"}, {"name": "Chocolate Brown", "hex": "#3B2418"}],
  "sizes": ["S", "M", "L"],
  "description": "Concise 1-2 sentence editorial luxury description highlighting silhouette, fabric, and craftsmanship."
}
<<<END_GARMENT>>>
Keep replies ultra-short (1–2 short sentences max). Avoid extra words.`;

      const rawReply = await callGemini({
        systemPrompt: managerSystem,
        userText: message || 'Analyze this garment photo and draft a catalog entry for P07EN7IAL.',
        imageBase64
      });

      let suggestedGarment = null;
      let cleanReply = rawReply;
      const jsonMatch = rawReply.match(/<<<GARMENT_JSON>>>([\s\S]*?)<<<END_GARMENT>>>/);
      if (jsonMatch) {
        try {
          suggestedGarment = JSON.parse(jsonMatch[1].trim());
        } catch (e) {}
        cleanReply = rawReply.replace(/<<<GARMENT_JSON>>>[\s\S]*?<<<END_GARMENT>>>/, '').trim();
      }

      const logEntry = {
        id: 'MGR-' + Date.now(),
        createdAt: new Date().toISOString(),
        userMessage: message || '[Uploaded Garment Photo]',
        aiReply: cleanReply,
        suggestedGarment
      };
      aiHistoryCache.managerLogs.unshift(logEntry);
      aiHistoryCache.managerLogs = aiHistoryCache.managerLogs.slice(0, 100);
      await writeAiHistory(aiHistoryCache);

      return res.json({ ok: true, reply: cleanReply, suggestedGarment });
    }

    // Ordinary Front-End Visitor Mode (Logs go privately to Manager AI History)
    const visitorSystem = `You are the private client concierge for P07EN7IAL ("For The Better"), a luxury fashion house in Nairobi, Kenya.
Reply in 1–2 short, direct sentences. Avoid extra words. Recommend pieces from the catalog below, answer questions about sizes, pricing in KES, and delivery coverage, and invite the client to click "Reserve Piece" on any item they love or contact concierge ${dbCache.settings.conciergeName} (${dbCache.settings.conciergePhone}).

AVAILABLE COLLECTION:
${catalogSummary || 'Collection pieces available in the lookbook.'}

DELIVERY COVERAGE & FEES:
${zonesSummary || 'Same-day courier across Nairobi and next-day courier across major Kenyan cities.'}
Client detected location: ${locationText || 'Not specified'}.`;

    const reply = await callGemini({
      systemPrompt: visitorSystem,
      userText: message
    });

    aiHistoryCache.visitorLogs.unshift({
      id: 'VIS-' + Date.now(),
      createdAt: new Date().toISOString(),
      location: locationText || 'Unknown location',
      userMessage: message,
      aiReply: reply
    });
    aiHistoryCache.visitorLogs = aiHistoryCache.visitorLogs.slice(0, 250);
    await writeAiHistory(aiHistoryCache);

    return res.json({ ok: true, reply });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// AI Description & Title Generator for Bulk Uploader (Manager PIN required)
// P07 auto-pricing v3: online price (KES) + markup (+800 if under 1000, +2000 otherwise), with model fallback
const P07_PRICE_MODELS = [process.env.GEMINI_MODEL, 'gemini-3.5-flash-lite', 'gemini-2.5-flash'].filter(Boolean);

async function p07LookupOnlinePrice(apiKey, parts, useSearch, model) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + apiKey;
  const body = { contents: [{ role: 'user', parts }], generationConfig: { temperature: 0.2 } };
  if (useSearch) body.tools = [{ google_search: {} }];
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json();
  if (!r.ok) throw new Error((data && data.error && data.error.message) || ('Gemini HTTP ' + r.status));
  const text = ((data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || []).map(p => p.text || '').join('');
  let n = NaN;
  const j = text.match(/"online_price_kes"\s*:\s*"?([\d,\.]+)/i);
  if (j) n = Number(j[1].replace(/,/g, ''));
  if (!isFinite(n) || n <= 0) {
    const k = text.match(/(?:KES|KSH|Ksh)\s*([\d,]+(?:\.\d+)?)/i);
    if (k) n = Number(k[1].replace(/,/g, ''));
  }
  return Math.round(n);
}

app.post('/api/ai/price-garment', async (req, res) => {
  try {
    const { pin, title, category, imageBase64 } = req.body || {};
    if (!isValidAdmin(pin)) return res.status(401).json({ error: 'Invalid Atelier PIN' });
    const apiKey = (process.env.GEMINI_API_KEY || (dbCache.settings && dbCache.settings.geminiApiKey) || '').trim();
    if (!apiKey) throw new Error('GEMINI_API_KEY is not configured');

    const parts = [{ text:
      'Identify this ' + (category || 'clothing item') + ' from the photo (hint: "' + (title || '') + '"). ' +
      'Find what the same or the closest matching item sells for online (Jumia, Kilimall, AliExpress, Amazon, brand sites). ' +
      'If you cannot search, give your best estimate of its typical online retail price. ' +
      'Convert to Kenyan Shillings at the current exchange rate. ' +
      'Return ONLY valid JSON, no markdown: {"online_price_kes": 1234}'
    }];
    const m = typeof imageBase64 === 'string' && imageBase64.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (m) parts.push({ inlineData: { mimeType: m[1], data: m[2] } });

    let base = NaN, source = 'web', usedModel = '';
    const errors = [];
    outer:
    for (const model of P07_PRICE_MODELS) {
      for (const useSearch of [true, false]) {
        try {
          const n = await p07LookupOnlinePrice(apiKey, parts, useSearch, model);
          if (isFinite(n) && n > 0) { base = n; source = useSearch ? 'web' : 'estimate'; usedModel = model; break outer; }
          errors.push(model + ': no price in reply');
        } catch (e) {
          errors.push(model + (useSearch ? ' (search)' : '') + ': ' + String(e.message).slice(0, 120));
          console.error('[price]', model, useSearch ? 'search' : 'no-search', e.message);
        }
      }
    }
    if (!isFinite(base) || base <= 0) return res.json({ ok: true, price: null, reason: errors.slice(-2).join(' | ') || 'No price returned' });

    const markup = base < 1000 ? 800 : 2000;
    res.json({ ok: true, basePrice: base, markup, price: base + markup, source, model: usedModel });
  } catch (err) {
    console.error('[price] error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/ai/describe-garment', async (req, res) => {
  try {
    const { pin, title, category, colors, imageBase64 } = req.body || {};
    if (!isValidAdmin(pin)) {
      return res.status(401).json({ error: 'Invalid Atelier PIN' });
    }

    const prompt = `Write a refined luxury title and a 1 short sentence (max 14 words) for a P07EN7IAL ("For The Better") fashion piece.
Current title hint: "${title || 'Garment'}"
Category: "${category || 'Apparel'}"
Colors: "${colors || 'Earth tones'}"
${imageBase64 ? 'Inspect the attached garment photo closely for fabric, cut, texture, and silhouette.' : ''}
Return ONLY valid JSON in this exact format with no markdown:
{"title":"Refined Luxury Title","description":"1-2 sentence luxury description."}`;

    const raw = await callGemini({
      systemPrompt: 'You are P07EN7IAL’s luxury fashion copywriter. Output strictly valid JSON only.',
      userText: prompt,
      imageBase64
    });

    const cleaned = raw.replace(/```json|```/gi, '').trim();
    const parsed = JSON.parse(cleaned);
    res.json({ ok: true, title: parsed.title, description: parsed.description });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Private Manager AI History Endpoint (Hidden from ordinary users)
// P07: AI log text is rendered as HTML in the Studio, so escape it on the way out
app.use('/api/ai/history', (req, res, next) => {
  if (req.method !== 'GET') return next();
  const esc = (v) => typeof v === 'string' ? v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : v;
  const clean = (arr) => (arr || []).map((e) => { const o = { ...e }; for (const k of ['location', 'userMessage', 'aiReply']) o[k] = esc(o[k]); return o; });
  const orig = res.json.bind(res);
  res.json = (body) => orig(body && body.visitorLogs ? { ...body, visitorLogs: clean(body.visitorLogs), managerLogs: clean(body.managerLogs) } : body);
  next();
});

// P07: delete one AI log entry (by id) or a whole list (id = all)
app.delete('/api/ai/history/:kind/:id', async (req, res) => {
  const pin = req.headers['x-admin-pin'];
  if (!isValidAdmin(pin)) return res.status(401).json({ error: 'Unauthorized' });
  const key = req.params.kind === 'visitor' ? 'visitorLogs' : req.params.kind === 'manager' ? 'managerLogs' : null;
  if (!key) return res.status(400).json({ error: 'Unknown log type' });
  const list = aiHistoryCache[key] || [];
  if (req.params.id === 'all') {
    aiHistoryCache[key] = [];
  } else {
    const next = list.filter((e) => e.id !== req.params.id);
    if (next.length === list.length) return res.status(404).json({ error: 'Entry not found' });
    aiHistoryCache[key] = next;
  }
  await writeAiHistory(aiHistoryCache);
  res.json({ ok: true });
});

app.get('/api/ai/history', (req, res) => {
  const pin = req.headers['x-admin-pin'];
  if (!isValidAdmin(pin)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  res.json({
    visitorLogs: aiHistoryCache.visitorLogs || [],
    managerLogs: aiHistoryCache.managerLogs || []
  });
});

app.delete('/api/ai/history', async (req, res) => {
  const pin = req.headers['x-admin-pin'];
  if (!isValidAdmin(pin)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  aiHistoryCache = { visitorLogs: [], managerLogs: [] };
  await writeAiHistory(aiHistoryCache);
  res.json({ ok: true });
});


// --- Permanent Page Edits in Supabase ---
app.get('/api/page-edits', async (req, res) => {
  if (supabase) {
    const { data, error } = await supabase.storage.from(STATE_BUCKET).download('page-edits.json');
    if (!error && data) {
      try { return res.json(JSON.parse(await data.text())); } catch (e) {}
    }
  }
  res.json(dbCache.pageEdits || {});
});

app.post('/api/page-edits', async (req, res) => {
  dbCache.pageEdits = { ...(dbCache.pageEdits || {}), ...(req.body || {}) };
  await writeDB(dbCache);
  if (supabase) {
    await supabase.storage.from(STATE_BUCKET).upload('page-edits.json', Buffer.from(JSON.stringify(dbCache.pageEdits, null, 2)), {
      contentType: 'application/json',
      upsert: true
    });
  }
  res.json({ ok: true, pageEdits: dbCache.pageEdits });
});

app.listen(PORT, () => {
  console.log(`P07EN7IAL Atelier & Marketplace running at http://localhost:${PORT}`);
});
