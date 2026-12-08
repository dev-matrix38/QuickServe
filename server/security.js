// QuickServe Production Security Engine
// Cryptographic auth tokens, salted scrypt PIN hashing, rate limiting,
// CORS allowlist, HTTP security headers, XSS sanitization & authoritative pricing.

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __secFilename = fileURLToPath(import.meta.url);
const __secDirname = path.dirname(__secFilename);
const SECRET_KEY_FILE = path.join(__secDirname, 'data', '.token_secret');

// Authoritative server-side service catalog prices (mirrors homeServices.ts + store.js)
// Never trust prices or totals sent from browser/client requests.
export const AUTHORITATIVE_SERVICE_PRICES = {
  // Electrician, Motor, Inverter & CCTV
  's-fan': { title: 'Ceiling Fan & Switch Repair', price: 249, duration_mins: 35 },
  's-light-fitting': { title: 'Light Fitting & LED Setup', price: 199, duration_mins: 30 },
  's-mcb-repair': { title: 'MCB Tripping & Short Circuit Fix', price: 499, duration_mins: 45 },
  's-inverter-repair': { title: 'Inverter, Battery & Cooler Setup', price: 299, duration_mins: 40 },
  's-cctv-setup': { title: 'CCTV Camera Install & Repair', price: 499, duration_mins: 60 },

  // Plumber, Water Motor & Tank Cleaning
  's-plumbing-tap': { title: 'Tap Repair & Replacement', price: 299, duration_mins: 35 },
  's-plumbing-pipe': { title: 'Pipe Leakage & Seepage Fix', price: 399, duration_mins: 45 },
  's-plumbing-drain': { title: 'Sink & Drainage Unclog', price: 349, duration_mins: 40 },
  's-water-motor': { title: 'Submersible & Water Motor Repair', price: 349, duration_mins: 45 },
  's-tank-clean': { title: 'Water Tank Cleaning (500L-2000L)', price: 399, duration_mins: 50 },

  // Labour Chowk & Thekedar Workforce Supply
  's-labour-helper': { title: 'Daily Helper / Mazdoor (Full Day)', price: 549, duration_mins: 480 },
  's-labour-mason': { title: 'Raj Mistri / Mason (Brick & Plaster)', price: 799, duration_mins: 480 },
  's-labour-team': { title: 'Thekedar Crew (1 Mistri + 2 Helpers)', price: 1799, duration_mins: 480 },

  // Carpenter & Painter
  's-carpenter-door': { title: 'Door, Lock & Hinge Repair', price: 249, duration_mins: 40 },
  's-carpenter-furniture': { title: 'Bed, Almirah & Furniture Repair', price: 349, duration_mins: 60 },
  's-painter-day': { title: 'House Painter & Wall Putty (Full Day)', price: 649, duration_mins: 480 },

  // AC, Fridge, RO & Appliances
  's-ac-service': { title: 'AC Power Jet Servicing', price: 499, duration_mins: 45 },
  's-ro-service': { title: 'RO Water Purifier Service & Filter', price: 399, duration_mins: 45 },
  's-appliance-repair': { title: 'Washing Machine & Fridge Repair', price: 399, duration_mins: 45 },

  // Moving, Cleaning & Cook
  's-moving-truck': { title: 'Mini Truck / Tempo on Demand', price: 799, duration_mins: 60 },
  's-moving-helpers': { title: 'Moving & Shifting Helpers', price: 499, duration_mins: 60 },
  's-packing': { title: 'Luggage & Box Packing Help', price: 349, duration_mins: 45 },
  's-hourly': { title: 'Hourly House Maid & Helper', price: 199, duration_mins: 60 },
  's-bathroom': { title: 'Bathroom Deep Cleaning', price: 399, duration_mins: 45 },
  's-utensils': { title: 'Utensil Dishwashing & Sink Clean', price: 149, duration_mins: 30 },
  's-sweeping': { title: 'Floor Sweeping & Mopping', price: 149, duration_mins: 35 },
  's-kitchen-prep': { title: 'Kitchen Platform & Slab Clean', price: 249, duration_mins: 40 },
  's-fridge': { title: 'Refrigerator Deep Sanitization', price: 299, duration_mins: 40 },
  's-cook-meal': { title: 'Daily Home Meal Cook', price: 349, duration_mins: 60 },
  's-cook-party': { title: 'Party & Gathering Cook', price: 899, duration_mins: 120 }
};

const ALLOWED_IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp']);

/**
 * Strip HTML angle brackets & control characters to mitigate XSS payloads.
 */
export function sanitizeText(value, maxLen = 500) {
  if (value === undefined || value === null) return '';
  return String(value)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

/**
 * Validate uploaded image Data URIs or URLs. Rejects SVG/HTML payloads and oversized blobs.
 */
export function validateImageValue(value) {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/images/')) {
    return trimmed.slice(0, 300);
  }
  if (/^https:\/\/[^\s"'<>]+$/i.test(trimmed)) {
    return trimmed.slice(0, 800);
  }
  const match = trimmed.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) return '';
  const ext = match[1].toLowerCase().replace('jpeg', 'jpg');
  if (!ALLOWED_IMAGE_EXTS.has(ext)) return '';
  if (match[2].length > 8_500_000) return '';
  return trimmed;
}

/**
 * Salted scrypt hashing for Admin PINs / Passwords.
 */
export function hashPinScrypt(pin, existingSalt = null) {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(pin).trim(), salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPinScrypt(pin, storedHash) {
  if (!pin || !storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(String(pin).trim(), salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/**
 * Load or generate a 256-bit cryptographic secret stored ONLY outside git (env or gitignored file).
 */
function getOrCreateTokenSecret() {
  if (process.env.TOKEN_SECRET || process.env.SESSION_SECRET) {
    return process.env.TOKEN_SECRET || process.env.SESSION_SECRET;
  }
  try {
    if (fs.existsSync(SECRET_KEY_FILE)) {
      const val = fs.readFileSync(SECRET_KEY_FILE, 'utf8').trim();
      if (val && val.length >= 32) return val;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.mkdirSync(path.dirname(SECRET_KEY_FILE), { recursive: true });
    fs.writeFileSync(SECRET_KEY_FILE, generated, { encoding: 'utf8', mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

/**
 * Initialize or load persistent cryptographic secret & salted scrypt admin PIN hashes.
 */
export function initSecurityStore(db) {
  const settings = (db.getSettings && db.getSettings()) || {};
  const existingSec = settings.security || {};
  let changed = Boolean(existingSec.tokenSecret);

  const tokenSecret = getOrCreateTokenSecret();

  let adminPinHashes = Array.isArray(existingSec.adminPinHashes) ? existingSec.adminPinHashes : null;
  if (!adminPinHashes || adminPinHashes.length === 0) {
    const seedPins = process.env.ADMIN_PIN
      ? [process.env.ADMIN_PIN.trim()]
      : ['9570', '151834', '2026'];
    adminPinHashes = seedPins.map(p => hashPinScrypt(p));
    changed = true;
  }

  if (changed && db.updateSettings) {
    // Store ONLY salted scrypt hashes in settings.json — NEVER tokenSecret
    db.updateSettings({
      security: {
        adminPinHashes,
        updatedAt: new Date().toISOString()
      }
    });
  }

  return { tokenSecret, adminPinHashes };
}

/**
 * Create HMAC-SHA256 signed token with expiration.
 */
export function signToken(payload, secret, ttlMs = 12 * 60 * 60 * 1000) {
  const body = {
    ...payload,
    iat: Date.now(),
    exp: Date.now() + ttlMs
  };
  const encoded = Buffer.from(JSON.stringify(body)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

/**
 * Verify HMAC-SHA256 signed token using timing-safe comparison.
 */
export function verifyToken(token, secret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  try {
    const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
    const bufA = Buffer.from(providedSig);
    const bufB = Buffer.from(expectedSig);
    if (bufA.length !== bufB.length) return null;
    if (!crypto.timingSafeEqual(bufA, bufB)) return null;

    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

/**
 * Extract bearer token from Authorization or custom headers.
 */
export function extractTokenFromRequest(req, headerFallback = null) {
  const auth = req.headers?.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  if (headerFallback && req.headers?.[headerFallback]) {
    return String(req.headers[headerFallback]).trim();
  }
  return '';
}

/**
 * Hash a short-lived OTP using HMAC-SHA256 so raw OTPs aren't stored in plain map.
 */
export function hashOtp(phone, otp, secret) {
  return crypto.createHmac('sha256', secret).update(`${phone}:${otp}`).digest('hex');
}

/**
 * Security Headers Middleware (equivalent to core Helmet protections).
 */
export function securityHeadersMiddleware(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(self)');
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

/**
 * Strict CORS Allowlist allowing QuickServe web domains, Render, localhost dev, and Capacitor Android.
 */
export function getCorsOptions() {
  const extraOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  return {
    origin(origin, callback) {
      if (!origin) return callback(null, true);

      const allowedExact = new Set([
        'https://quickserve-3lhk.onrender.com',
        'https://www.quickserve.com',
        'https://quickserve.com',
        'capacitor://localhost',
        'https://localhost',
        'http://localhost',
        ...extraOrigins
      ]);

      if (allowedExact.has(origin)) return callback(null, true);

      if (/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/i.test(origin)) {
        return callback(null, true);
      }

      if (/^https:\/\/[a-z0-9-]+\.onrender\.com$/i.test(origin)) {
        return callback(null, true);
      }

      return callback(new Error('Origin not allowed by QuickServe CORS security policy'), false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-admin-token', 'x-partner-token', 'x-customer-token'],
    credentials: true
  };
}

/**
 * Sliding-window in-memory IP Rate Limiter (protects against brute-force & spam).
 */
export function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 30, message = 'Too many requests. Please wait a few minutes and try again.' } = {}) {
  const hits = new Map();

  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now - entry.windowStart > windowMs) {
        hits.delete(key);
      }
    }
  }, Math.min(windowMs, 10 * 60 * 1000)).unref?.();

  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const record = hits.get(ip);

    if (!record || now - record.windowStart > windowMs) {
      hits.set(ip, { count: 1, windowStart: now });
      return next();
    }

    record.count += 1;
    if (record.count > max) {
      const retryAfterSecs = Math.ceil((windowMs - (now - record.windowStart)) / 1000);
      res.setHeader('Retry-After', String(Math.max(1, retryAfterSecs)));
      return res.status(429).json({ error: message });
    }

    next();
  };
}

/**
 * Strip sensitive PII (Aadhaar, KYC images, financial balance, notifications) for public APIs.
 */
export function sanitizePublicProfessional(pro) {
  if (!pro) return null;
  return {
    id: pro.id,
    name: pro.name,
    avatar: pro.avatar && !pro.avatar.includes('aadhaar') ? pro.avatar : undefined,
    service_id: pro.service_id,
    service_name: pro.service_name,
    primary_zone_id: pro.primary_zone_id,
    zone_name: pro.zone_name,
    locality: pro.locality,
    experience_years: pro.experience_years,
    skills: pro.skills,
    bio: pro.bio,
    verification_state: pro.verification_state,
    is_available: pro.is_available,
    rating: pro.rating,
    completed_jobs_count: pro.completed_jobs_count,
    starting_from: pro.starting_from,
    joined_date: pro.joined_date
  };
}

/**
 * Mask customer sensitive fields when returning open booking leads to partner portal.
 */
export function sanitizeBookingForPartner(b, partnerId) {
  const isOwner = partnerId && b.professional_id === partnerId;
  const copy = { ...b };
  delete copy.service_start_otp;
  delete copy.service_completion_otp;
  delete copy.start_otp;
  delete copy.payment_proof_photo;
  delete copy.upi_utr;
  if (!isOwner && copy.customer_phone) {
    const digits = String(copy.customer_phone).replace(/\D/g, '').slice(-10);
    copy.customer_phone = digits.length === 10 ? `+91 ${digits.slice(0, 2)}******${digits.slice(-2)}` : 'Protected';
  }
  return copy;
}

/**
 * Resolve authoritative service price from categories/catalog on the server.
 */
export function resolveAuthoritativeChorePrice(choreItem, categories, fallbackCategory) {
  if (!choreItem) return 299;

  if (choreItem.id && AUTHORITATIVE_SERVICE_PRICES[choreItem.id]) {
    return AUTHORITATIVE_SERVICE_PRICES[choreItem.id].price;
  }

  const itemTitle = String(choreItem.title || choreItem.name || '').trim().toLowerCase();
  if (itemTitle) {
    for (const entry of Object.values(AUTHORITATIVE_SERVICE_PRICES)) {
      if (entry.title.toLowerCase() === itemTitle) {
        return entry.price;
      }
    }
  }

  if (Array.isArray(categories)) {
    for (const cat of categories) {
      if (Array.isArray(cat.sub_services)) {
        const sub = cat.sub_services.find(
          s => (choreItem.id && s.id === choreItem.id) || (itemTitle && s.name?.toLowerCase() === itemTitle)
        );
        if (sub && Number(sub.price) > 0) {
          return Number(sub.price);
        }
      }
      if (itemTitle && cat.name?.toLowerCase() === itemTitle && Number(cat.starting_price) > 0) {
        return Number(cat.starting_price);
      }
    }
  }

  if (fallbackCategory && Number(fallbackCategory.starting_price) > 0) {
    return Number(fallbackCategory.starting_price);
  }
  return 299;
}
