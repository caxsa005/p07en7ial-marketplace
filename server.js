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
    deliveryNote: 'Complimentary Private Courier in Nairobi',
    dropNotice: 'COLLECTION 01 — LIMITED PRIVATE RELEASE',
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

function readLocalDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultData, null, 2));
    return JSON.parse(JSON.stringify(defaultData));
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function readLocalZones() {
  try {
    return JSON.parse(fs.readFileSync(DELIVERY_ZONES_FILE, 'utf8'));
  } catch (e) {
    return [];
  }
}

let dbCache = readLocalDB();
let zonesCache = readLocalZones();
let cloudReady = false;

async function ensureBucket(name, isPublic) {
  const { data: existing } = await supabase.storage.getBucket(name);
  if (!existing) {
    await supabase.storage.createBucket(name, { public: isPublic });
  }
}

async function initCloudStorage() {
  if (!supabase) {
    console.log('Supabase keys not detected — running with local disk fallback.');
    return;
  }
  try {
    await ensureBucket(GARMENTS_BUCKET, true);
    await ensureBucket(STATE_BUCKET, false);

    // Hydrate marketplace catalog from Supabase
    const { data: dbBlob, error: dbErr } = await supabase.storage
      .from(STATE_BUCKET)
      .download('marketplace.json');

    if (!dbErr && dbBlob) {
      const parsed = JSON.parse(await dbBlob.text());
      if (parsed && Array.isArray(parsed.products)) {
        dbCache = parsed;
        fs.writeFileSync(DB_FILE, JSON.stringify(dbCache, null, 2));
      }
    } else {
      await supabase.storage
        .from(STATE_BUCKET)
        .upload('marketplace.json', Buffer.from(JSON.stringify(dbCache, null, 2)), {
          contentType: 'application/json',
          upsert: true
        });
    }

    // Hydrate delivery zones from Supabase
    const { data: zonesBlob, error: zonesErr } = await supabase.storage
      .from(STATE_BUCKET)
      .download('delivery-zones.json');

    if (!zonesErr && zonesBlob) {
      const parsedZones = JSON.parse(await zonesBlob.text());
      if (Array.isArray(parsedZones) && parsedZones.length > 0) {
        zonesCache = parsedZones;
        fs.writeFileSync(DELIVERY_ZONES_FILE, JSON.stringify(zonesCache, null, 2));
      }
    } else if (zonesCache.length > 0) {
      await supabase.storage
        .from(STATE_BUCKET)
        .upload('delivery-zones.json', Buffer.from(JSON.stringify(zonesCache, null, 2)), {
          contentType: 'application/json',
          upsert: true
        });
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
    const { error } = await supabase.storage
      .from(STATE_BUCKET)
      .upload('marketplace.json', Buffer.from(JSON.stringify(data, null, 2)), {
        contentType: 'application/json',
        upsert: true
      });
    if (error) console.error('Supabase DB sync error:', error.message);
  }
}

async function writeDeliveryZones(zones) {
  zonesCache = zones;
  fs.writeFileSync(DELIVERY_ZONES_FILE, JSON.stringify(zones, null, 2));
  if (supabase) {
    const { error } = await supabase.storage
      .from(STATE_BUCKET)
      .upload('delivery-zones.json', Buffer.from(JSON.stringify(zones, null, 2)), {
        contentType: 'application/json',
        upsert: true
      });
    if (error) console.error('Supabase zones sync error:', error.message);
  }
}

app.get('/api/storage-status', (req, res) => {
  res.json({ cloudConfigured: Boolean(supabase), cloudReady });
});

// Get full marketplace state
app.get('/api/state', (req, res) => {
  const { adminPin, ...safeSettings } = dbCache.settings;
  res.json({
    settings: safeSettings,
    products: dbCache.products,
    reservations: dbCache.reservations
  });
});

// Verify admin PIN
app.post('/api/auth', (req, res) => {
  if (String(req.body.pin) === String(dbCache.settings.adminPin)) {
    return res.json({ ok: true, adminPin: dbCache.settings.adminPin });
  }
  res.status(401).json({ ok: false, error: 'Invalid Atelier PIN' });
});

// Upload auto-branded base64 image to Supabase Cloud Storage (with local fallback)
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
      const { error } = await supabase.storage
        .from(GARMENTS_BUCKET)
        .upload(safeName, buffer, { contentType: mimeType, upsert: true });

      if (error) throw new Error(error.message);

      const { data: publicData } = supabase.storage
        .from(GARMENTS_BUCKET)
        .getPublicUrl(safeName);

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
    dbCache.products.forEach((p) => {
      p.featured = false;
    });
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
  dbCache.settings = { ...dbCache.settings, ...req.body };
  await writeDB(dbCache);
  res.json({ ok: true, settings: dbCache.settings });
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
    const prod = dbCache.products.find((p) => p.id === order.productId);
    if (prod && prod.piecesAvailable > 0) {
      prod.piecesAvailable -= 1;
    }
    await writeDB(dbCache);
  }
  res.json({ ok: true, products: dbCache.products, reservations: dbCache.reservations });
});

// --- Delivery Zones Admin & Public API ---
app.get('/api/delivery-zones', (req, res) => {
  if (process.env.DELIVERY_ZONES_JSON) {
    try {
      return res.json(JSON.parse(process.env.DELIVERY_ZONES_JSON));
    } catch (e) {}
  }
  res.json(zonesCache);
});

app.post('/api/delivery-zones', async (req, res) => {
  const expectedPass = process.env.ADMIN_PASSWORD || 'p07en7ial2026';
  const providedPass = String(req.headers['x-admin-password'] || (req.body && req.body.password) || '');
  const validPin = String(dbCache.settings.adminPin || '0798');

  if (providedPass !== expectedPass && providedPass !== validPin) {
    return res.status(401).json({ error: 'Invalid admin password' });
  }
  const zones = req.body && req.body.zones;
  if (!Array.isArray(zones)) {
    return res.status(400).json({ error: 'Invalid zones payload' });
  }
  await writeDeliveryZones(zones);
  res.json({ ok: true, zones: zonesCache });
});

app.listen(PORT, () => {
  console.log(`P07EN7IAL Atelier & Marketplace running at http://localhost:${PORT}`);
});
