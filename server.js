const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(__dirname, 'public', 'uploads');
const DB_FILE = path.join(DATA_DIR, 'marketplace.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

app.use(express.json({ limit: '25mb' }));
app.use(express.static(path.join(__dirname, 'public')));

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

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultData, null, 2));
    return defaultData;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// Get full marketplace state
app.get('/api/state', (req, res) => {
  const db = readDB();
  const { adminPin, ...safeSettings } = db.settings;
  res.json({
    settings: safeSettings,
    products: db.products,
    reservations: db.reservations
  });
});

// Verify admin PIN
app.post('/api/auth', (req, res) => {
  const db = readDB();
  if (String(req.body.pin) === String(db.settings.adminPin)) {
    return res.json({ ok: true, adminPin: db.settings.adminPin });
  }
  res.status(401).json({ ok: false, error: 'Invalid Atelier PIN' });
});

// Upload auto-branded base64 image to disk
app.post('/api/upload', (req, res) => {
  try {
    const { imageData, filename } = req.body;
    const matches = imageData.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
    if (!matches) return res.status(400).json({ error: 'Invalid image payload' });

    const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1];
    const buffer = Buffer.from(matches[2], 'base64');
    const safeName = `p07_${Date.now()}_${(filename || 'piece').replace(/[^a-z0-9]/gi, '_').toLowerCase()}.${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, safeName), buffer);

    res.json({ url: `/uploads/${safeName}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create or update product
app.post('/api/products', (req, res) => {
  const db = readDB();
  const item = req.body;

  if (item.featured) {
    db.products.forEach(p => { p.featured = false; });
  }

  const existingIndex = db.products.findIndex(p => p.id === item.id);
  if (existingIndex >= 0) {
    db.products[existingIndex] = { ...db.products[existingIndex], ...item };
  } else {
    item.id = 'p07-' + Date.now();
    db.products.unshift(item);
  }

  writeDB(db);
  res.json({ ok: true, products: db.products });
});

// Delete product
app.delete('/api/products/:id', (req, res) => {
  const db = readDB();
  db.products = db.products.filter(p => p.id !== req.params.id);
  writeDB(db);
  res.json({ ok: true, products: db.products });
});

// Update marketplace settings
app.post('/api/settings', (req, res) => {
  const db = readDB();
  db.settings = { ...db.settings, ...req.body };
  writeDB(db);
  res.json({ ok: true, settings: db.settings });
});

// Submit customer reservation
app.post('/api/reservations', (req, res) => {
  const db = readDB();
  const order = {
    id: 'REQ-' + Math.floor(1000 + Math.random() * 9000),
    createdAt: new Date().toISOString(),
    status: 'Pending',
    ...req.body
  };
  db.reservations.unshift(order);
  writeDB(db);
  res.json({ ok: true, order });
});

// Confirm reservation & decrement stock
app.post('/api/reservations/:id/confirm', (req, res) => {
  const db = readDB();
  const order = db.reservations.find(r => r.id === req.params.id);
  if (order && order.status !== 'Confirmed') {
    order.status = 'Confirmed';
    const prod = db.products.find(p => p.id === order.productId);
    if (prod && prod.piecesAvailable > 0) {
      prod.piecesAvailable -= 1;
    }
    writeDB(db);
  }
  res.json({ ok: true, products: db.products, reservations: db.reservations });
});


// --- Delivery Zones Admin & Public API ---
const DELIVERY_ZONES_FILE = process.cwd() + '/data/delivery-zones.json';

function readDeliveryZones() {
  if (process.env.DELIVERY_ZONES_JSON) {
    try { return JSON.parse(process.env.DELIVERY_ZONES_JSON); } catch (e) {}
  }
  try {
    return JSON.parse(fs.readFileSync(DELIVERY_ZONES_FILE, 'utf8'));
  } catch (e) {
    return [];
  }
}

app.get('/api/delivery-zones', (req, res) => {
  res.json(readDeliveryZones());
});

app.post('/api/delivery-zones', express.json(), (req, res) => {
  const expectedPass = process.env.ADMIN_PASSWORD || 'p07en7ial2026';
  const providedPass = req.headers['x-admin-password'] || (req.body && req.body.password);
  if (providedPass !== expectedPass) {
    return res.status(401).json({ error: 'Invalid admin password' });
  }
  const zones = req.body && req.body.zones;
  if (!Array.isArray(zones)) {
    return res.status(400).json({ error: 'Invalid zones payload' });
  }
  fs.mkdirSync(process.cwd() + '/data', { recursive: true });
  fs.writeFileSync(DELIVERY_ZONES_FILE, JSON.stringify(zones, null, 2));
  res.json({ ok: true, zones });
});
// -----------------------------------------

app.listen(PORT, () => {
  console.log(`P07EN7IAL Atelier & Marketplace running at http://localhost:${PORT}`);
});