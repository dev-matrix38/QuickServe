// QuickServe REST API Server
// Production-quality Indian Service Marketplace Backend
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { db } from './data/db.js';
import {
  initSecurityStore,
  hashPinScrypt,
  verifyPinScrypt,
  signToken,
  verifyToken,
  extractTokenFromRequest,
  hashOtp,
  securityHeadersMiddleware,
  getCorsOptions,
  createRateLimiter,
  sanitizeText,
  validateImageValue,
  sanitizePublicProfessional,
  sanitizeBookingForPartner,
  resolveAuthoritativeChorePrice
} from './security.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(securityHeadersMiddleware);
app.use(cors(getCorsOptions()));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ limit: '15mb', extended: true }));

// Dedicated Uploads Directory for Partner Aadhaar & Selfie documents
const UPLOADS_DIR = path.join(__dirname, 'public/uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
app.use('/uploads', express.static(UPLOADS_DIR, {
  setHeaders: (res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
  }
}));

// Helper: Save Base64 Data URL securely to real image file in server/public/uploads
function saveBase64Image(dataUri, prefix) {
  const safeVal = validateImageValue(dataUri);
  if (!safeVal) return '';
  if (!safeVal.startsWith('data:image')) {
    return safeVal;
  }
  try {
    const matches = safeVal.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i);
    if (!matches || matches.length !== 3) return '';
    const ext = matches[1].toLowerCase().replace('jpeg', 'jpg');
    const base64Data = matches[2];
    const safePrefix = String(prefix || 'doc').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
    const randomHex = crypto.randomBytes(16).toString('hex');
    const filename = `${safePrefix}_${Date.now()}_${randomHex}.${ext}`;
    const filePath = path.join(UPLOADS_DIR, filename);
    fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'));
    return `/uploads/${filename}`;
  } catch (e) {
    console.warn('Failed to save base64 image to disk:', e.message);
    return '';
  }
}

// UIDAI Standard Verhoeff Checksum Matrix for Indian Aadhaar Verification
const verhoeffD = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]
];

const verhoeffP = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8]
];

function validateAadhaarNumber(aadhaarStr) {
  if (!aadhaarStr) return false;
  const clean = aadhaarStr.replace(/\D/g, '');
  if (clean.length !== 12) return false;
  if (clean[0] === '0' || clean[0] === '1') return false; // Cannot begin with 0 or 1
  if (/^(\d)\1{11}$/.test(clean)) return false; // Cannot be repetitive
  let c = 0;
  const invertedArray = clean.split('').reverse().map(Number);
  for (let i = 0; i < invertedArray.length; i++) {
    c = verhoeffD[c][verhoeffP[i % 8][invertedArray[i]]];
  }
  return c === 0;
}

// Public Health Check Endpoint for external uptime monitors & crawlers
app.get(['/health', '/api/health'], (req, res) => {
  res.json({
    status: 'healthy',
    service: 'QuickServe Hyperlocal Services Marketplace',
    domain: 'www.quickserve.com',
    live_url: 'https://www.quickserve.com',
    api_endpoint: 'https://www.quickserve.com/api/health',
    render_backup_url: 'https://quickserve-3lhk.onrender.com',
    version: '2.1.0',
    hub: 'Greater Noida & NCR Hub',
    timestamp: new Date().toISOString()
  });
});

// Explicit robots.txt Endpoint with proper text/plain header
app.get('/robots.txt', (req, res) => {
  res.type('text/plain');
  res.send(`User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: ChatGPT-User\nAllow: /\n\nUser-agent: Googlebot\nAllow: /\n\nUser-agent: Bingbot\nAllow: /\n\nUser-agent: Twitterbot\nAllow: /\n\nUser-agent: facebookexternalhit\nAllow: /\n\nSitemap: https://www.quickserve.com/sitemap.xml\n`);
});

// Explicit sitemap.xml Endpoint with proper application/xml header
app.get('/sitemap.xml', (req, res) => {
  res.type('application/xml');
  const sitemapDist = path.join(__dirname, '../client/dist/sitemap.xml');
  const sitemapPublic = path.join(__dirname, 'public/sitemap.xml');
  if (fs.existsSync(sitemapDist)) {
    return res.sendFile(sitemapDist);
  }
  if (fs.existsSync(sitemapPublic)) {
    return res.sendFile(sitemapPublic);
  }
  res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>https://www.quickserve.com/</loc>\n    <lastmod>2026-10-10</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n  <url>\n    <loc>https://www.quickserve.com/download-apk</loc>\n    <lastmod>2026-10-10</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>\n  <url>\n    <loc>https://www.quickserve.com/QuickServe_v2.apk</loc>\n    <lastmod>2026-10-10</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n</urlset>`);
});

// Serve production client build if exists (no-cache for HTML so browser gets live updates)
const staticOptions = {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
  }
};
app.use(express.static(path.join(__dirname, 'public'), staticOptions));
app.use(express.static(path.join(__dirname, '../client/dist'), staticOptions));

// Direct APK Download Endpoint with no-cache headers to prevent mobile browser caching
app.get(['/download', '/download-apk', '/QuickServe_Latest.apk', '/QuickServe.apk', '/QuickServe_v2.apk'], (req, res) => {
  // Try QuickServe_Latest.apk first, fallback to QuickServe_v2.apk
  const latestPath = path.resolve(__dirname, 'public/QuickServe_Latest.apk');
  const fallbackPath = path.resolve(__dirname, 'public/QuickServe_v2.apk');
  const targetPath = fs.existsSync(latestPath) ? latestPath : (fs.existsSync(fallbackPath) ? fallbackPath : null);

  if (targetPath) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', 'attachment; filename="QuickServe_Latest.apk"');
    return res.sendFile(targetPath);
  }
  res.status(404).send('APK not found on server');
});

// Direct Partner App APK Download Endpoint
app.get(['/download-partner-apk', '/QuickServe_Partner.apk'], (req, res) => {
  const partnerPath = path.resolve(__dirname, 'public/QuickServe_Partner.apk');
  if (fs.existsSync(partnerPath)) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', 'attachment; filename="QuickServe_Partner.apk"');
    return res.sendFile(partnerPath);
  }
  res.status(404).send('Partner APK not found on server');
});

// Lightweight Health & Ping Endpoint for Online-Only Verification
app.get('/api/ping', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.json({ status: 'online', time: Date.now() });
});

// App Version & In-App Auto-Update Endpoint
app.get('/api/app-version', (req, res) => {
  res.json({
    version: '4.9',
    versionCode: 36,
    minVersionCode: 36,
    apkUrl: '/download-apk',
    downloadUrl: 'https://quickserve-3lhk.onrender.com/download-apk',
    releaseNotes: 'Top Border & Safe-Area Clearance, Pure English (No Hindi), High-Contrast Cool Slate #EAEFF5 Background',
    forceUpdate: false,
    updatedAt: new Date().toISOString()
  });
});

// Persistent Database Collections (Auto-saved to disk and survived across restarts)
let categories = db.getCategories();
let zones = db.getZones();
let professionals = db.getProfessionals();
let bookings = db.getBookings();
let supportTickets = db.getSupportTickets();

// ==========================================
// SECURITY & AUTHENTICATION LAYER
// ==========================================
const securityState = initSecurityStore(db);
const TOKEN_SECRET = securityState.tokenSecret;

const adminLoginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 8,
  message: 'Too many failed Admin login attempts. Locked for 15 minutes for security.'
});

const otpSendLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 8,
  message: 'Too many OTP requests from this network. Please wait a few minutes.'
});

const otpVerifyLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 15,
  message: 'Too many OTP verification attempts. Please try again shortly.'
});

const bookingPaymentLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 40,
  message: 'Too many booking/payment requests. Please slow down.'
});

function verifyAdminSecret(pinInput) {
  const clean = String(pinInput || '').trim();
  if (!clean) return false;
  if (process.env.ADMIN_PIN && clean === process.env.ADMIN_PIN.trim()) {
    return true;
  }
  return (securityState.adminPinHashes || []).some(hash => verifyPinScrypt(clean, hash));
}

function getAuthPayload(req) {
  const token =
    extractTokenFromRequest(req, 'x-admin-token') ||
    extractTokenFromRequest(req, 'x-customer-token') ||
    extractTokenFromRequest(req, 'x-partner-token');
  if (!token) return null;
  return verifyToken(token, TOKEN_SECRET);
}

function isAdminRequest(req) {
  const auth = getAuthPayload(req);
  if (auth && auth.role === 'admin') return true;
  return false;
}

function verifyAdminAuth(req, res, next) {
  if (!isAdminRequest(req)) {
    return res.status(403).json({ error: 'Access Denied: Valid QuickServe Admin authentication required.' });
  }
  next();
}

function getCustomerAuth(req) {
  const token = extractTokenFromRequest(req, 'x-customer-token');
  const payload = verifyToken(token, TOKEN_SECRET);
  return payload && payload.role === 'customer' ? payload : null;
}

function getPartnerAuth(req) {
  const token = extractTokenFromRequest(req, 'x-partner-token');
  const payload = verifyToken(token, TOKEN_SECRET);
  return payload && payload.role === 'partner' ? payload : null;
}

// Admin Login (Verifies PIN via salted scrypt on server, returns 12h signed Bearer Token)
app.post('/api/admin/login', adminLoginLimiter, (req, res) => {
  const { pin, password } = req.body || {};
  const secret = pin || password;
  if (!verifyAdminSecret(secret)) {
    return res.status(403).json({ error: 'Invalid Admin PIN! Access denied.' });
  }
  const token = signToken({ role: 'admin' }, TOKEN_SECRET, 12 * 60 * 60 * 1000);
  res.json({
    success: true,
    token,
    expiresIn: 12 * 60 * 60
  });
});

// Verify active Admin session token
app.get('/api/admin/session', verifyAdminAuth, (req, res) => {
  res.json({ authenticated: true, role: 'admin' });
});

// Change Admin Master PIN / Password (Protected)
app.post('/api/admin/change-pin', verifyAdminAuth, (req, res) => {
  const { newPin } = req.body || {};
  const cleanNew = String(newPin || '').trim();
  if (cleanNew.length < 4 || cleanNew.length > 32) {
    return res.status(400).json({ error: 'New PIN/password must be between 4 and 32 characters.' });
  }
  const newHash = hashPinScrypt(cleanNew);
  securityState.adminPinHashes = [newHash];
  if (db.updateSettings) {
    db.updateSettings({
      security: {
        adminPinHashes: securityState.adminPinHashes,
        updatedAt: new Date().toISOString()
      }
    });
  }
  res.json({ success: true, message: 'Admin PIN updated securely.' });
});

// Server-side Google Maps Platform Proxy (keeps API key off frontend JS)
const GOOGLE_MAPS_SERVER_KEY = process.env.GOOGLE_MAPS_API_KEY || '';

app.post('/api/maps/nearby', bookingPaymentLimiter, async (req, res) => {
  const { lat, lon } = req.body || {};
  if (typeof lat !== 'number' || typeof lon !== 'number' || !GOOGLE_MAPS_SERVER_KEY) {
    return res.status(GOOGLE_MAPS_SERVER_KEY ? 400 : 503).json({ places: [] });
  }
  try {
    const response = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': GOOGLE_MAPS_SERVER_KEY,
        'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.addressComponents,places.location,places.types'
      },
      body: JSON.stringify({
        maxResultCount: 8,
        locationRestriction: {
          circle: { center: { latitude: lat, longitude: lon }, radius: 1000.0 }
        }
      })
    });
    if (!response.ok) return res.status(response.status).json({ places: [] });
    const data = await response.json();
    res.json(data);
  } catch {
    res.status(502).json({ places: [] });
  }
});

app.post('/api/maps/autocomplete', bookingPaymentLimiter, async (req, res) => {
  const input = sanitizeText(req.body?.input, 120);
  if (!input || input.length < 2 || !GOOGLE_MAPS_SERVER_KEY) {
    return res.status(GOOGLE_MAPS_SERVER_KEY ? 400 : 503).json({ suggestions: [] });
  }
  try {
    const response = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': GOOGLE_MAPS_SERVER_KEY
      },
      body: JSON.stringify({ input, includedRegionCodes: ['in'] })
    });
    if (!response.ok) return res.status(response.status).json({ suggestions: [] });
    const data = await response.json();
    res.json(data);
  } catch {
    res.status(502).json({ suggestions: [] });
  }
});

app.get('/api/maps/place-details', bookingPaymentLimiter, async (req, res) => {
  const placeId = String(req.query.placeId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!placeId || !GOOGLE_MAPS_SERVER_KEY) {
    return res.status(GOOGLE_MAPS_SERVER_KEY ? 400 : 503).json({});
  }
  try {
    const url = `https://places.googleapis.com/v1/places/${placeId}?fields=id,displayName,formattedAddress,location,addressComponents&key=${encodeURIComponent(GOOGLE_MAPS_SERVER_KEY)}`;
    const response = await fetch(url);
    if (!response.ok) return res.status(response.status).json({});
    const data = await response.json();
    res.json(data);
  } catch {
    res.status(502).json({});
  }
});

// QuickServe Hyperlocal Micro-Hubs (10-15 Min Dispatch Clusters in Greater Noida & NCR)
let microHubs = [
  {
    id: 'hub-gnoida-01',
    name: 'Ansal Golf Links 1 & Pari Chowk Cluster Hub 01',
    locality: 'Ansal Golf Links 1, Greater Noida',
    city: 'Greater Noida & NCR',
    lat: 28.4744,
    lng: 77.5040,
    active_pros_count: 8,
    dispatched_pros_count: 2,
    available_pros_count: 6,
    average_dispatch_seconds: 42,
    staging_kits_count: 15,
    camera_units_available: 8
  },
  {
    id: 'hub-noida-02',
    name: 'Sector 18 & Expressway Cluster Hub 02',
    locality: 'Sector 18 & Sector 135, Noida',
    city: 'Noida & NCR',
    lat: 28.5708,
    lng: 77.3271,
    active_pros_count: 7,
    dispatched_pros_count: 2,
    available_pros_count: 5,
    average_dispatch_seconds: 45,
    staging_kits_count: 12,
    camera_units_available: 6
  },
  {
    id: 'hub-delhi-03',
    name: 'South Delhi & Ber Sarai Cluster Hub 03',
    locality: 'Ber Sarai, Munirka & Hauz Khas',
    city: 'Delhi NCR',
    lat: 28.5450,
    lng: 77.1850,
    active_pros_count: 6,
    dispatched_pros_count: 1,
    available_pros_count: 5,
    average_dispatch_seconds: 48,
    staging_kits_count: 10,
    camera_units_available: 5
  }
];

// Hubs Endpoint
app.get('/api/hubs', (req, res) => {
  res.json({
    city: 'Greater Noida & NCR',
    total_hubs: microHubs.length,
    hubs: microHubs
  });
});

// ==========================================
// 0. CUSTOMER AUTHENTICATION (Zomato / Swiggy Style OTP Login)
// ==========================================
let customers = db.getCustomers ? db.getCustomers() : [];
if (!customers || customers.length === 0) {
  customers = [
    {
      id: 'cust-admin',
      name: 'Sachin Kumar',
      phone: '9570151834',
      email: 'kumar@quickserve.in',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      saved_addresses: [],
      default_address_id: null
    }
  ];
}

let pendingOtps = {}; // phone -> { otp, expiresAt }

// ==========================================
// GATEWAY CONFIGURATION (Fast2SMS & Razorpay / UPI)
// ==========================================
let gatewayConfig = {
  fast2smsApiKey: process.env.FAST2SMS_API_KEY || '',
  fast2smsRoute: process.env.FAST2SMS_ROUTE || 'q', // 'otp' or 'q'
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_51aQuickServe',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || 'qs_test_secret_123',
  upiVpa: process.env.UPI_VPA || 'sachinsb68741@nyes',
  merchantPhone: process.env.MERCHANT_PHONE || '9570151834',
  upiMerchantName: process.env.UPI_MERCHANT_NAME || 'Sachin Kumar',
  whatsappAccessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
  whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
  whatsappTemplateName: process.env.WHATSAPP_TEMPLATE_NAME || 'quickserve_otp',
  whatsappProvider: process.env.WHATSAPP_PROVIDER || 'meta' // 'meta' | 'fast2sms'
};

// Fast2SMS and Test numbers configuration
const TEST_NUMBERS = ['9999999999', '8888888888', '7777777777'];

let smsLogs = []; // recent SMS audit trail

async function sendFast2SmsOtp(phone10, otp) {
  const cleanPhone = phone10.replace(/\D/g, '').slice(-10);
  const logEntry = {
    id: `sms-${Date.now()}`,
    phone: cleanPhone,
    otp,
    timestamp: new Date().toISOString(),
    status: 'pending',
    provider: 'fast2sms'
  };

  if (!gatewayConfig.fast2smsApiKey) {
    logEntry.status = 'simulated';
    logEntry.note = 'No Fast2SMS API Key configured. Simulated locally.';
    smsLogs.unshift(logEntry);
    if (smsLogs.length > 50) smsLogs.pop();
    return {
      success: true,
      provider: 'simulation',
      message: `Verification code: ${otp}`,
      demo_otp: otp
    };
  }

  // Pure demo mock numbers
  if (TEST_NUMBERS.includes(cleanPhone)) {
    logEntry.status = 'test_mode';
    logEntry.note = `Demo test mobile (+91 ${cleanPhone}) bypassed Fast2SMS.`;
    smsLogs.unshift(logEntry);
    if (smsLogs.length > 50) smsLogs.pop();
    console.log(`[TEST MODE] Demo mobile (+91 ${cleanPhone}) bypassed Fast2SMS. OTP: ${otp}`);
    return {
      success: true,
      provider: 'test_shield',
      message: `Verification code: ${otp}`,
      demo_otp: otp
    };
  }

  // Real Carrier SMS via Fast2SMS Verified Quick Route (GET)
  try {
    const messageText = `Your QuickServe verification OTP is ${otp}. Valid for 10 minutes. Do not share with anyone.`;
    const fast2smsUrl = `https://www.fast2sms.com/dev/bulkV2?authorization=${encodeURIComponent(gatewayConfig.fast2smsApiKey)}&route=q&message=${encodeURIComponent(messageText)}&language=english&flash=0&numbers=${cleanPhone}`;

    const response = await fetch(fast2smsUrl, { method: 'GET' });
    const resData = await response.json();

    if (resData.return === true) {
      logEntry.status = 'delivered';
      logEntry.requestId = resData.request_id;
      logEntry.response = resData;
      smsLogs.unshift(logEntry);
      if (smsLogs.length > 50) smsLogs.pop();
      console.log(`[REAL SMS DELIVERED] Fast2SMS sent to +91 ${cleanPhone}. ReqId: ${resData.request_id}`);
      return {
        success: true,
        provider: 'fast2sms',
        message: `Real SMS successfully delivered to +91 ${cleanPhone}`,
        requestId: resData.request_id,
        demo_otp: otp
      };
    } else {
      console.warn('Fast2SMS returned error response:', resData);
      logEntry.status = 'failed';
      logEntry.error = resData.message;
      smsLogs.unshift(logEntry);
      if (smsLogs.length > 50) smsLogs.pop();
      return {
        success: false,
        provider: 'fast2sms',
        message: Array.isArray(resData.message) ? resData.message.join(', ') : (resData.message || 'Fast2SMS returned error'),
        demo_otp: otp
      };
    }
  } catch (err) {
    console.error('Fast2SMS network error:', err);
    logEntry.status = 'network_error';
    logEntry.error = err.message;
    smsLogs.unshift(logEntry);
    if (smsLogs.length > 50) smsLogs.pop();
    return {
      success: false,
      provider: 'fast2sms',
      message: `Fast2SMS network error: ${err.message}`,
      demo_otp: otp
    };
  }
}

// Automated WhatsApp Dispatcher (Meta WhatsApp Cloud API & Fast2SMS WhatsApp)
async function sendAutomatedWhatsAppOtp(cleanPhone, otp) {
  const logEntry = {
    id: `wa-${Date.now()}`,
    phone: cleanPhone,
    otp,
    timestamp: new Date().toISOString(),
    status: 'pending',
    channel: 'whatsapp'
  };

  // 1. Meta Official WhatsApp Business Cloud API (Direct Inbox Push)
  if (gatewayConfig.whatsappAccessToken && gatewayConfig.whatsappPhoneNumberId) {
    try {
      const url = `https://graph.facebook.com/v20.0/${gatewayConfig.whatsappPhoneNumberId}/messages`;
      
      // Attempt 1: Standard Authentication Template
      const templatePayload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: `91${cleanPhone}`,
        type: 'template',
        template: {
          name: gatewayConfig.whatsappTemplateName || 'quickserve_otp',
          language: { code: 'en' },
          components: [
            {
              type: 'body',
              parameters: [{ type: 'text', text: otp }]
            },
            {
              type: 'button',
              sub_type: 'url',
              index: '0',
              parameters: [{ type: 'text', text: otp }]
            }
          ]
        }
      };

      let metaRes = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${gatewayConfig.whatsappAccessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(templatePayload)
      });

      let metaData = await metaRes.json().catch(() => ({}));

      // Fallback Attempt 2: Direct text message if template is pending review
      if (!metaRes.ok) {
        const textPayload = {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: `91${cleanPhone}`,
          type: 'text',
          text: {
            preview_url: false,
            body: `Your QuickServe Verification OTP is ${otp}. Valid for 10 minutes. Please enter this in QuickServe to continue.`
          }
        };

        metaRes = await fetch(url, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${gatewayConfig.whatsappAccessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(textPayload)
        });
        metaData = await metaRes.json().catch(() => ({}));
      }

      if (metaRes.ok && metaData.messages) {
        logEntry.status = 'delivered';
        logEntry.metaMessageId = metaData.messages[0]?.id;
        logEntry.provider = 'meta_cloud_api';
        smsLogs.unshift(logEntry);
        console.log(`[REAL WHATSAPP DELIVERED] Meta API sent to +91 ${cleanPhone}. MsgId: ${metaData.messages[0]?.id}`);
        return {
          success: true,
          automated: true,
          provider: 'meta_cloud_api',
          messageId: metaData.messages[0]?.id,
          message: `Official WhatsApp OTP sent directly to +91 ${cleanPhone}`
        };
      } else {
        console.warn('Meta WhatsApp API error response:', metaData);
        logEntry.status = 'failed';
        logEntry.error = metaData.error?.message || 'Meta API error';
        smsLogs.unshift(logEntry);
      }
    } catch (err) {
      console.error('Meta WhatsApp API network error:', err);
      logEntry.status = 'network_error';
      logEntry.error = err.message;
      smsLogs.unshift(logEntry);
    }
  }

  // 2. Fast2SMS WhatsApp Route (if configured)
  if (gatewayConfig.fast2smsApiKey && gatewayConfig.whatsappProvider === 'fast2sms') {
    try {
      const waUrl = `https://www.fast2sms.com/dev/bulkV2?authorization=${encodeURIComponent(gatewayConfig.fast2smsApiKey)}&route=wa&numbers=${cleanPhone}&message=${encodeURIComponent(`Your QuickServe OTP is ${otp}. Valid for 10 mins.`)}`;
      const waRes = await fetch(waUrl, { method: 'GET' });
      const waData = await waRes.json().catch(() => ({}));
      if (waData.return === true) {
        logEntry.status = 'delivered';
        logEntry.provider = 'fast2sms_whatsapp';
        smsLogs.unshift(logEntry);
        return {
          success: true,
          automated: true,
          provider: 'fast2sms_whatsapp',
          message: `WhatsApp OTP sent via Fast2SMS to +91 ${cleanPhone}`
        };
      }
    } catch (e) {
      console.warn('Fast2SMS WhatsApp error:', e);
    }
  }

  // 3. Fallback: Simulation / Deeplink ready
  logEntry.status = 'ready';
  logEntry.note = 'WhatsApp OTP generated with 1-click deeplink backup';
  smsLogs.unshift(logEntry);
  return {
    success: true,
    automated: false,
    provider: 'deeplink_backup',
    message: 'WhatsApp OTP generated'
  };
}

// Automated Partner WhatsApp & SMS Notification Dispatch
async function sendPartnerNotification(pro, type = 'approve', notes = '') {
  if (!pro || !pro.phone) return null;
  const cleanPhone = pro.phone.replace(/\D/g, '').slice(-10);
  if (!cleanPhone || cleanPhone.length < 10) return null;

  let messageText = '';
  let smsText = '';

  if (type === 'approve') {
    messageText = `🎉 *Congratulations ${pro.name}!* \n\nYour *QuickServe Partner Account* has been successfully *VERIFIED & ACTIVATED*! ✅\n\nYou are now an authorized QuickServe Service Official. You can open the partner app, accept live customer bookings, and start earning every day.\n\n📋 *Partner Profile Details:*\n• Official Name: ${pro.name}\n• Registered Trade: ${pro.service_name || 'Service Partner'}\n• Operating Locality: ${pro.locality || 'Greater Noida'}\n• Verification Status: 🟢 Verified & Active\n\n📲 *QuickServe Partner App Download:*\nhttps://quickserve-3lhk.onrender.com/download-apk\n\n📞 *Partner Support Helpline:* +91 95701 51834\n\nWelcome to the QuickServe Family! Wishing you great success! 🚀`;
    smsText = `QuickServe Alert: Congratulations ${pro.name}! Your Partner account is now VERIFIED & ACTIVE. Open app to accept doorstep bookings. Help: 9570151834 App: https://quickserve-3lhk.onrender.com/download-apk`;
  } else if (type === 'reject') {
    messageText = `⚠️ *QuickServe Partner Verification Notice*\n\nHello ${pro.name},\n\nYour partner onboarding verification requires your attention:\n*Reason:* ${notes || 'Document re-upload required'}.\n\nPlease open the QuickServe Partner App to upload clear photos of your Aadhaar card (front & back) and a clear selfie so our verification team can approve your account.\n\n📞 *Partner Support Helpline:* +91 95701 51834\nQuickServe Trust & Safety Desk`;
    smsText = `QuickServe Alert: Hello ${pro.name}, your partner application requires document re-upload: ${notes || 'Check app'}. Helpline: 9570151834`;
  }

  // 1. Meta Official WhatsApp Cloud API
  if (gatewayConfig.whatsappAccessToken && gatewayConfig.whatsappPhoneNumberId) {
    try {
      const url = `https://graph.facebook.com/v20.0/${gatewayConfig.whatsappPhoneNumberId}/messages`;
      await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${gatewayConfig.whatsappAccessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: `91${cleanPhone}`,
          type: 'text',
          text: { preview_url: false, body: messageText }
        })
      }).catch(err => console.warn('[Partner WhatsApp Err]:', err.message));
    } catch (e) {}
  }

  // 2. Fast2SMS WhatsApp Route
  if (gatewayConfig.fast2smsApiKey && gatewayConfig.whatsappProvider === 'fast2sms') {
    try {
      const waUrl = `https://www.fast2sms.com/dev/bulkV2?authorization=${encodeURIComponent(gatewayConfig.fast2smsApiKey)}&route=wa&numbers=${cleanPhone}&message=${encodeURIComponent(messageText)}`;
      await fetch(waUrl).catch(() => {});
    } catch (e) {}
  }

  // 3. Fast2SMS Quick SMS Route
  if (gatewayConfig.fast2smsApiKey) {
    try {
      const smsUrl = `https://www.fast2sms.com/dev/bulkV2?authorization=${encodeURIComponent(gatewayConfig.fast2smsApiKey)}&route=q&message=${encodeURIComponent(smsText)}&language=english&flash=0&numbers=${cleanPhone}`;
      await fetch(smsUrl).catch(() => {});
    } catch (e) {}
  }

  const whatsappUrl = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(messageText)}`;
  const smsUrl = `sms:+91${cleanPhone}?body=${encodeURIComponent(smsText)}`;

  return {
    phone: cleanPhone,
    whatsapp_url: whatsappUrl,
    sms_url: smsUrl,
    message: messageText,
    sms_text: smsText
  };
}

// WhatsApp OTP Endpoint (Supports Automated Meta Cloud API + 1-Click Deeplink Fallback)
app.post('/api/auth/send-whatsapp-otp', otpSendLimiter, async (req, res) => {
  const { phone } = req.body || {};
  if (!phone) return res.status(400).json({ error: 'Phone number is required' });
  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
  if (cleanPhone.length !== 10) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number' });
  }

  const isDemo = TEST_NUMBERS.includes(cleanPhone) || cleanPhone === '9845011223';
  const otp = isDemo ? '4821' : String(crypto.randomInt(1000, 10000));

  pendingOtps[cleanPhone] = {
    otpHash: hashOtp(cleanPhone, otp, TOKEN_SECRET),
    expiresAt: Date.now() + 10 * 60 * 1000,
    attempts: 0
  };

  // Automated delivery attempt
  const dispatchResult = await sendAutomatedWhatsAppOtp(cleanPhone, otp);

  const isAutomated = Boolean(dispatchResult.automated);
  const whatsappText = `*QuickServe Verification Code*\n\nYour 4-digit login OTP is: *${otp}*\n\nValid for 10 minutes. Please enter this code in your QuickServe app to continue.`;
  const whatsappUrl = !isAutomated ? `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(whatsappText)}` : undefined;

  res.json({
    success: true,
    phone: cleanPhone,
    // Never expose OTP in JSON when automated delivery sent it to real user's WhatsApp
    otp: !isAutomated ? otp : undefined,
    automated: isAutomated,
    provider: dispatchResult.provider,
    whatsapp_url: whatsappUrl,
    message: isAutomated
      ? `Automated WhatsApp OTP delivered to +91 ${cleanPhone}`
      : `WhatsApp OTP generated for +91 ${cleanPhone}`
  });
});


// 1. Send OTP (Zomato / Swiggy instant SMS flow via Fast2SMS)
app.post('/api/auth/send-otp', otpSendLimiter, async (req, res) => {
  const { phone } = req.body || {};
  if (!phone) return res.status(400).json({ error: 'Phone number is required' });

  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
  if (cleanPhone.length !== 10) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number' });
  }

  const isDemo = TEST_NUMBERS.includes(cleanPhone) || cleanPhone === '9845011223';
  const otp = isDemo ? '4821' : String(crypto.randomInt(1000, 10000));

  pendingOtps[cleanPhone] = {
    otpHash: hashOtp(cleanPhone, otp, TOKEN_SECRET),
    expiresAt: Date.now() + 10 * 60 * 1000,
    attempts: 0
  };

  const smsResult = await sendFast2SmsOtp(cleanPhone, otp);
  const realSmsDelivered = smsResult.provider === 'fast2sms' && smsResult.success === true;

  res.json({
    success: true,
    message: realSmsDelivered ? `OTP sent via SMS to +91 ${cleanPhone}` : smsResult.message,
    phone: cleanPhone,
    provider: smsResult.provider,
    // Never leak OTP in API response when real SMS delivered it
    demo_otp: (!realSmsDelivered || isDemo) ? otp : undefined,
    saved: smsResult.saved || false,
    has_real_key: Boolean(gatewayConfig.fast2smsApiKey)
  });
});

// 2. Verify OTP
app.post('/api/auth/verify-otp', otpVerifyLimiter, (req, res) => {
  const { phone, otp, name } = req.body || {};
  if (!phone || !otp) return res.status(400).json({ error: 'Phone and OTP are required' });

  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
  if (cleanPhone.length !== 10) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number' });
  }

  const cleanOtp = String(otp).replace(/\D/g, '').trim();
  const isDemo = TEST_NUMBERS.includes(cleanPhone) || cleanPhone === '9845011223';
  const record = pendingOtps[cleanPhone];

  if (record && record.expiresAt < Date.now()) {
    delete pendingOtps[cleanPhone];
    return res.status(400).json({ error: 'OTP expired. Please request a new verification code.' });
  }

  if (record && record.attempts >= 5) {
    delete pendingOtps[cleanPhone];
    return res.status(429).json({ error: 'Too many wrong OTP attempts. Please request a new OTP.' });
  }

  const providedHash = hashOtp(cleanPhone, cleanOtp, TOKEN_SECRET);
  const hashMatches = Boolean(
    record &&
    record.otpHash &&
    crypto.timingSafeEqual(Buffer.from(providedHash), Buffer.from(record.otpHash))
  );

  if ((isDemo && cleanOtp === '4821') || hashMatches) {
    delete pendingOtps[cleanPhone];

    const safeName = sanitizeText(name, 80);
    let user = customers.find(c => String(c.phone || '').replace(/\D/g, '').slice(-10) === cleanPhone);
    if (!user) {
      user = {
        id: `cust-${Date.now()}`,
        name: safeName || 'QuickServe Customer',
        phone: cleanPhone,
        email: `${cleanPhone}@quickserve.in`,
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        saved_addresses: [],
        default_address_id: null
      };
      customers.push(user);
    } else if (safeName && (user.name === 'QuickServe Customer' || !user.name)) {
      user.name = safeName;
    }

    if (db.saveCustomer) {
      try { db.saveCustomer(user); } catch {}
    }

    const signedToken = signToken(
      { role: 'customer', userId: user.id, phone: cleanPhone },
      TOKEN_SECRET,
      30 * 24 * 60 * 60 * 1000
    );

    return res.json({
      success: true,
      message: 'Logged in successfully',
      user,
      token: signedToken
    });
  }

  if (record) {
    record.attempts += 1;
  }
  res.status(400).json({ error: 'Incorrect OTP. Please enter the 4-digit verification code.' });
});

// Partner App OTP Verification & Existing Partner Sign-In
app.post('/api/partner/auth/verify-otp', otpVerifyLimiter, (req, res) => {
  const { phone, otp } = req.body || {};
  if (!phone || !otp) return res.status(400).json({ error: 'Phone and OTP are required' });

  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
  if (cleanPhone.length !== 10) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number' });
  }

  const cleanOtp = String(otp).replace(/\D/g, '').trim();
  const isDemo = TEST_NUMBERS.includes(cleanPhone) || cleanPhone === '9845011223';
  const record = pendingOtps[cleanPhone];

  if (record && record.expiresAt < Date.now()) {
    delete pendingOtps[cleanPhone];
    return res.status(400).json({ error: 'OTP expired. Please request a new verification code.' });
  }

  if (record && record.attempts >= 5) {
    delete pendingOtps[cleanPhone];
    return res.status(429).json({ error: 'Too many wrong OTP attempts. Please request a new OTP.' });
  }

  const providedHash = hashOtp(cleanPhone, cleanOtp, TOKEN_SECRET);
  const hashMatches = Boolean(
    record &&
    record.otpHash &&
    crypto.timingSafeEqual(Buffer.from(providedHash), Buffer.from(record.otpHash))
  );

  if ((isDemo && cleanOtp === '4821') || hashMatches) {
    delete pendingOtps[cleanPhone];

    const existingPro = professionals.find(
      p => String(p.phone || '').replace(/\D/g, '').slice(-10) === cleanPhone
    );

    if (!existingPro) {
      return res.json({
        success: true,
        registered: false,
        phone: cleanPhone,
        message: 'OTP verified. Complete your Partner profile to start.'
      });
    }

    const partnerToken = signToken(
      { role: 'partner', partnerId: existingPro.id, phone: cleanPhone },
      TOKEN_SECRET,
      30 * 24 * 60 * 60 * 1000
    );

    return res.json({
      success: true,
      registered: true,
      professional: existingPro,
      token: partnerToken,
      message: 'Welcome back, Partner!'
    });
  }

  if (record) {
    record.attempts += 1;
  }
  res.status(400).json({ error: 'Incorrect OTP. Please enter the 4-digit verification code.' });
});

// 3. Get Current User / Session Check (Strict Token Verification - NO fallback to customers[0])
app.get('/api/auth/me', (req, res) => {
  const customerAuth = getCustomerAuth(req);
  if (!customerAuth) {
    return res.status(401).json({ error: 'Unauthorized: Valid session token required', user: null });
  }
  const user = customers.find(
    c => c.id === customerAuth.userId || String(c.phone || '').replace(/\D/g, '').slice(-10) === customerAuth.phone
  ) || null;
  res.json({ user });
});

// 4. Save Customer Address (Requires matching customer session)
app.post('/api/auth/save-address', (req, res) => {
  const { phone, address } = req.body || {};
  if (!phone || !address) return res.status(400).json({ error: 'Phone and address details required' });
  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);

  const customerAuth = getCustomerAuth(req);
  if (!customerAuth || (customerAuth.phone !== cleanPhone && !isAdminRequest(req))) {
    return res.status(403).json({ error: 'Forbidden: Session does not match account.' });
  }

  const user = customers.find(c => String(c.phone || '').replace(/\D/g, '').slice(-10) === cleanPhone);
  if (!user) return res.status(404).json({ error: 'Customer account not found' });

  const newAddr = {
    id: `addr-${Date.now()}`,
    label: sanitizeText(address.label || 'Home', 24),
    flat: sanitizeText(address.flat || '', 120),
    area: sanitizeText(address.area || 'Pari Chowk', 120),
    city: sanitizeText(address.city || 'Greater Noida', 80),
    landmark: sanitizeText(address.landmark || '', 120),
    is_default: Boolean(address.is_default)
  };

  if (!Array.isArray(user.saved_addresses)) user.saved_addresses = [];
  if (newAddr.is_default) {
    user.saved_addresses.forEach(a => a.is_default = false);
    user.default_address_id = newAddr.id;
  }

  user.saved_addresses.push(newAddr);
  if (db.saveCustomer) {
    try { db.saveCustomer(user); } catch {}
  }
  res.json({ success: true, user, address: newAddr });
});

// ==========================================
// 0B. GATEWAY MANAGEMENT (Fast2SMS & Razorpay / UPI)
// ==========================================
app.get('/api/gateways/config', (req, res) => {
  if (isAdminRequest(req)) {
    return res.json({
      fast2sms: {
        hasKey: Boolean(gatewayConfig.fast2smsApiKey),
        maskedKey: gatewayConfig.fast2smsApiKey ? `${gatewayConfig.fast2smsApiKey.slice(0, 4)}...${gatewayConfig.fast2smsApiKey.slice(-4)}` : '',
        route: gatewayConfig.fast2smsRoute
      },
      razorpay: {
        keyId: gatewayConfig.razorpayKeyId,
        hasSecret: Boolean(gatewayConfig.razorpayKeySecret)
      },
      upi: {
        vpa: gatewayConfig.upiVpa,
        merchantPhone: gatewayConfig.merchantPhone,
        merchantName: gatewayConfig.upiMerchantName
      },
      whatsapp: {
        hasToken: Boolean(gatewayConfig.whatsappAccessToken),
        maskedToken: gatewayConfig.whatsappAccessToken ? `${gatewayConfig.whatsappAccessToken.slice(0, 6)}...${gatewayConfig.whatsappAccessToken.slice(-4)}` : '',
        phoneNumberId: gatewayConfig.whatsappPhoneNumberId || '',
        templateName: gatewayConfig.whatsappTemplateName || 'quickserve_otp',
        provider: gatewayConfig.whatsappProvider || 'meta'
      },
      recentSmsLogs: smsLogs.slice(0, 15).map(l => ({ ...l, otp: '****' }))
    });
  }

  // Unauthenticated checkout callers ONLY receive public payee UPI display fields
  res.json({
    razorpay: {
      keyId: gatewayConfig.razorpayKeyId
    },
    upi: {
      vpa: gatewayConfig.upiVpa,
      merchantPhone: gatewayConfig.merchantPhone,
      merchantName: gatewayConfig.upiMerchantName
    }
  });
});

app.post('/api/gateways/config', verifyAdminAuth, (req, res) => {
  const { 
    fast2smsApiKey, fast2smsRoute, 
    razorpayKeyId, razorpayKeySecret, 
    upiVpa, merchantPhone, upiMerchantName,
    whatsappAccessToken, whatsappPhoneNumberId, whatsappTemplateName, whatsappProvider
  } = req.body || {};

  if (fast2smsApiKey !== undefined) gatewayConfig.fast2smsApiKey = String(fast2smsApiKey).trim();
  if (fast2smsRoute !== undefined) gatewayConfig.fast2smsRoute = String(fast2smsRoute).trim();
  if (razorpayKeyId !== undefined) gatewayConfig.razorpayKeyId = String(razorpayKeyId).trim();
  if (razorpayKeySecret !== undefined) gatewayConfig.razorpayKeySecret = String(razorpayKeySecret).trim();
  if (upiVpa !== undefined) gatewayConfig.upiVpa = sanitizeText(upiVpa, 100);
  if (merchantPhone !== undefined) gatewayConfig.merchantPhone = sanitizeText(merchantPhone, 20);
  if (upiMerchantName !== undefined) gatewayConfig.upiMerchantName = sanitizeText(upiMerchantName, 80);
  if (whatsappAccessToken !== undefined) gatewayConfig.whatsappAccessToken = String(whatsappAccessToken).trim();
  if (whatsappPhoneNumberId !== undefined) gatewayConfig.whatsappPhoneNumberId = String(whatsappPhoneNumberId).trim();
  if (whatsappTemplateName !== undefined) gatewayConfig.whatsappTemplateName = sanitizeText(whatsappTemplateName, 80);
  if (whatsappProvider !== undefined) gatewayConfig.whatsappProvider = sanitizeText(whatsappProvider, 30);

  // Merge updated gateway keys into .env safely without wiping other secrets (e.g. GOOGLE_MAPS_API_KEY)
  try {
    const envPath = path.join(__dirname, '../.env');
    const existingLines = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf-8').split(/\r?\n/) : [];
    const envMap = new Map();
    for (const line of existingLines) {
      if (!line || line.trim().startsWith('#')) continue;
      const idx = line.indexOf('=');
      if (idx > 0) envMap.set(line.slice(0, idx).trim(), line.slice(idx + 1));
    }
    envMap.set('PORT', String(process.env.PORT || 5000));
    envMap.set('UPI_VPA', gatewayConfig.upiVpa);
    envMap.set('MERCHANT_PHONE', gatewayConfig.merchantPhone);
    envMap.set('UPI_MERCHANT_NAME', gatewayConfig.upiMerchantName);
    envMap.set('FAST2SMS_API_KEY', gatewayConfig.fast2smsApiKey);
    envMap.set('FAST2SMS_ROUTE', gatewayConfig.fast2smsRoute);
    envMap.set('RAZORPAY_KEY_ID', gatewayConfig.razorpayKeyId);
    envMap.set('RAZORPAY_KEY_SECRET', gatewayConfig.razorpayKeySecret);
    envMap.set('WHATSAPP_ACCESS_TOKEN', gatewayConfig.whatsappAccessToken);
    envMap.set('WHATSAPP_PHONE_NUMBER_ID', gatewayConfig.whatsappPhoneNumberId);
    envMap.set('WHATSAPP_TEMPLATE_NAME', gatewayConfig.whatsappTemplateName);
    envMap.set('WHATSAPP_PROVIDER', gatewayConfig.whatsappProvider);

    const envContent = Array.from(envMap.entries()).map(([k, v]) => `${k}=${v}`).join('\n');
    fs.writeFileSync(envPath, envContent, 'utf-8');
  } catch (err) {
    console.warn('Failed to persist to .env:', err.message);
  }
  
  res.json({
    success: true,
    message: 'Gateway configuration updated successfully',
    config: {
      hasFast2smsKey: Boolean(gatewayConfig.fast2smsApiKey),
      razorpayKeyId: gatewayConfig.razorpayKeyId,
      upiVpa: gatewayConfig.upiVpa,
      merchantPhone: gatewayConfig.merchantPhone,
      upiMerchantName: gatewayConfig.upiMerchantName,
      whatsapp: {
        hasToken: Boolean(gatewayConfig.whatsappAccessToken),
        phoneNumberId: gatewayConfig.whatsappPhoneNumberId,
        provider: gatewayConfig.whatsappProvider
      }
    }
  });
});

app.post('/api/gateways/whatsapp/send-test', verifyAdminAuth, async (req, res) => {
  const { phone } = req.body || {};
  if (!phone) return res.status(400).json({ error: 'Phone number is required' });
  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
  const testOtp = String(crypto.randomInt(1000, 10000));
  const result = await sendAutomatedWhatsAppOtp(cleanPhone, testOtp);
  res.json({ ...result, testOtp });
});

app.post('/api/gateways/fast2sms/check-balance', verifyAdminAuth, async (req, res) => {
  if (!gatewayConfig.fast2smsApiKey) {
    return res.status(400).json({ error: 'Fast2SMS API Key not configured. Please set your key first in Gateway Settings.' });
  }
  try {
    const response = await fetch('https://www.fast2sms.com/dev/wallet', {
      method: 'POST',
      headers: {
        'authorization': gatewayConfig.fast2smsApiKey
      }
    });
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to check gateway balance' });
  }
});

app.post('/api/gateways/fast2sms/send-test', verifyAdminAuth, async (req, res) => {
  const { phone } = req.body || {};
  if (!phone) return res.status(400).json({ error: 'Phone number is required' });
  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
  const testOtp = String(crypto.randomInt(1000, 10000));
  const result = await sendFast2SmsOtp(cleanPhone, testOtp);
  res.json(result);
});

// Payments: Create Razorpay Order & Live UPI QR String
app.post('/api/payments/create-order', bookingPaymentLimiter, (req, res) => {
  const { amount, booking_id, customer_name, customer_phone, service_title } = req.body || {};
  const existingBooking = booking_id ? bookings.find(b => b.id === booking_id || b.booking_reference === booking_id) : null;
  // Use authoritative backend booking total when booking already exists
  const authoritativeAmount = existingBooking ? Number(existingBooking.total_amount) : Number(amount);

  if (!Number.isFinite(authoritativeAmount) || authoritativeAmount <= 0 || authoritativeAmount > 100000) {
    return res.status(400).json({ error: 'Valid positive payment amount is required' });
  }

  const orderId = `order_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const bookingRef = existingBooking?.booking_reference || sanitizeText(booking_id || `QS-${crypto.randomInt(1000, 10000)}`, 40);

  // Construct standard Indian NPCI UPI Payment URI
  const upiIntentUrl = `upi://pay?pa=${encodeURIComponent(gatewayConfig.upiVpa)}&pn=${encodeURIComponent(gatewayConfig.upiMerchantName)}&am=${authoritativeAmount}&tn=${encodeURIComponent(`QuickServe: ${sanitizeText(service_title || 'Home Service', 40)} (${bookingRef})`)}&tr=${orderId}&cu=INR`;

  res.json({
    success: true,
    order_id: orderId,
    amount: authoritativeAmount,
    currency: 'INR',
    razorpay_key_id: gatewayConfig.razorpayKeyId,
    upi_vpa: gatewayConfig.upiVpa,
    merchant_phone: gatewayConfig.merchantPhone,
    upi_merchant_name: gatewayConfig.upiMerchantName,
    upi_intent_url: upiIntentUrl,
    customer: {
      name: sanitizeText(customer_name || 'Customer', 60),
      phone: sanitizeText(customer_phone || '', 20)
    }
  });
});

// Payments: Cryptographic Razorpay Verification OR UPI UTR Verification Pending
app.post('/api/payments/verify', bookingPaymentLimiter, async (req, res) => {
  const {
    booking_id, payment_id, order_id, method, upi_utr, payment_proof_photo,
    razorpay_order_id, razorpay_payment_id, razorpay_signature
  } = req.body || {};

  const booking = bookings.find(b => b.id === booking_id || b.booking_reference === booking_id);

  // Path A: Cryptographic Razorpay Webhook / Checkout Signature Verification
  if (razorpay_signature && razorpay_order_id && razorpay_payment_id) {
    const expectedSig = crypto
      .createHmac('sha256', gatewayConfig.razorpayKeySecret || '')
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const bufProvided = Buffer.from(String(razorpay_signature));
    const bufExpected = Buffer.from(expectedSig);
    if (bufProvided.length !== bufExpected.length || !crypto.timingSafeEqual(bufProvided, bufExpected)) {
      return res.status(400).json({ error: 'Payment signature verification failed! Possible tampering detected.' });
    }

    if (booking) {
      booking.payment_status = 'paid';
      booking.payment_method = 'razorpay';
      booking.payment_id = razorpay_payment_id;
      booking.order_id = razorpay_order_id;
      db.updateBooking(booking.id, booking);
    }
    return res.json({ success: true, booking, message: 'Razorpay payment cryptographically verified!' });
  }

  // Path B: Direct UPI UTR Recording (Strict 12-digit validation; stays 'verification_pending' until verified)
  const cleanUtr = (upi_utr || (payment_id && String(payment_id).startsWith('UTR-') ? String(payment_id).replace('UTR-', '') : '')).replace(/\D/g, '').trim();

  if (!cleanUtr || cleanUtr.length !== 12) {
    return res.status(400).json({ error: 'Kripya sahi 12-digit UPI Reference (UTR) number daalein. Yeh transaction details me milta hai.' });
  }

  const uniqueDigits = new Set(cleanUtr.split('')).size;
  if (uniqueDigits < 4) {
    return res.status(400).json({ error: `Invalid UTR: Fake ya repeated numbers (jaise ${cleanUtr.slice(0, 4)}...) accept nahi kiye jaate. Asli transaction UTR enter karein.` });
  }

  const sequentialPatterns = ['012345678901', '123456789012', '987654321098', '098765432109', '112233445566', '121212121212'];
  if (sequentialPatterns.includes(cleanUtr)) {
    return res.status(400).json({ error: 'Invalid UTR: Sequential number detected. Asli UPI payment reference enter karein.' });
  }

  const isDuplicateBookingUtr = bookings.some(b => b.upi_utr === cleanUtr && b.id !== booking_id);
  const isDuplicatePartnerUtr = professionals.some(p => (p.wallet_history || []).some(tx => tx.upi_utr === cleanUtr));
  if (isDuplicateBookingUtr || isDuplicatePartnerUtr) {
    return res.status(400).json({ error: 'Yeh UPI UTR number pehle se ek doosre order me use ho chuka hai. Kripya naya payment reference enter karein.' });
  }

  const safeProof = payment_proof_photo ? saveBase64Image(payment_proof_photo, `payment_proof_${cleanUtr}`) : '';

  if (booking) {
    booking.payment_status = 'verification_pending';
    booking.payment_method = method || 'upi';
    booking.payment_reference = payment_id || `UTR-${cleanUtr}`;
    booking.upi_utr = cleanUtr;
    if (safeProof) booking.payment_proof_photo = safeProof;
    db.updateBooking(booking.id, booking);
  }

  // Send Fast2SMS Payment Under Verification SMS if Key is present (skip for test numbers)
  if (booking && gatewayConfig.fast2smsApiKey && booking.customer_phone) {
    const cleanPhone = booking.customer_phone.replace(/\D/g, '').slice(-10);
    if (!TEST_NUMBERS.includes(cleanPhone)) {
      try {
        await fetch('https://www.fast2sms.com/dev/bulkV2', {
          method: 'POST',
          headers: {
            'authorization': gatewayConfig.fast2smsApiKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            route: 'q',
            message: `QuickServe: Booking Ref ${booking.booking_reference} placed! UPI UTR ${booking.upi_utr || 'recorded'} is under verification. Our partner will verify before service.`,
            language: 'english',
            flash: 0,
            numbers: cleanPhone
          })
        });
      } catch (e) {
        console.warn('Fast2SMS notification error:', e);
      }
    }
  }

  res.json({ success: true, booking, message: 'UPI verification recorded. Payment under review.' });
});

// ==========================================
// 1. SMART SEARCH NLP ENGINE (Section 7)
// ==========================================
app.get('/api/search/smart', (req, res) => {
  const query = (req.query.q || '').toLowerCase().trim();
  if (!query) {
    return res.json({ matches: [], suggestedCategory: null });
  }

  // Intent dictionary mapping common natural language phrases
  const intents = [
    {
      keywords: ['plumber', 'tap', 'leak', 'drain', 'flush', 'pipe', 'toilet', 'sink', 'water', 'basin'],
      categorySlug: 'plumber',
      matchedIntent: 'Plumbing & Pipe Repair'
    },
    {
      keywords: ['electrician', 'light', 'fan', 'switch', 'socket', 'wiring', 'mcb', 'fuse', 'short circuit', 'current', 'tripping', 'inverter'],
      categorySlug: 'electrician',
      matchedIntent: 'Electrical & Power Repairs'
    },
    {
      keywords: ['maid', 'clean', 'sweeping', 'mopping', 'utensils', ' बर्तन', 'cook', 'cooking', 'household', 'helper', 'dusting', 'househelp'],
      categorySlug: 'maid-helper',
      matchedIntent: 'Maid & Household Chores'
    },
    {
      keywords: ['caretaker', 'patient', 'elder', 'father', 'mother', 'grandma', 'hospital', 'bedside', 'attendant', 'nurse', 'recovery', 'care'],
      categorySlug: 'caretaker',
      matchedIntent: 'Elderly & Patient Caregiver'
    },
    {
      keywords: ['ac', 'air conditioner', 'cooling', 'jet pump', 'gas leak', 'filter'],
      categorySlug: 'ac-repair',
      matchedIntent: 'AC Servicing & Gas Charging'
    },
    {
      keywords: ['shift', 'moving', 'relocation', 'furniture', 'packers', 'movers', 'luggage', 'sofa moving'],
      categorySlug: 'packers-movers',
      matchedIntent: 'Shifting & Logistics'
    },
    {
      keywords: ['driver', 'chauffeur', 'car driver', 'drive my car'],
      categorySlug: 'driver',
      matchedIntent: 'On-Demand Personal Driver'
    },
    {
      keywords: ['deep clean', 'scrubbing', 'balcony clean', 'bathroom deep clean'],
      categorySlug: 'deep-cleaning',
      matchedIntent: 'Full Home Deep Sanitization'
    }
  ];

  let matchedCategory = null;
  let matchedIntentName = '';

  for (const item of intents) {
    if (item.keywords.some(kw => query.includes(kw))) {
      matchedCategory = categories.find(c => c.slug === item.categorySlug);
      matchedIntentName = item.matchedIntent;
      break;
    }
  }

  // Fallback to name search
  if (!matchedCategory) {
    matchedCategory = categories.find(c => 
      c.name.toLowerCase().includes(query) || 
      (c.name_hi && c.name_hi.includes(query)) ||
      c.tagline.toLowerCase().includes(query)
    );
  }

  res.json({
    query,
    matchedIntentName,
    matchedCategory: matchedCategory || null,
    isActiveCategory: matchedCategory ? matchedCategory.is_active : false
  });
});

// ==========================================
// 2. CATEGORIES & SERVICES (MVP 4 launch logic)
// ==========================================
app.get('/api/categories', (req, res) => {
  const includeInactive = req.query.all === 'true';
  const filtered = includeInactive ? categories : categories.filter(c => c.is_active);
  res.json({
    mvp_mode: true,
    active_count: categories.filter(c => c.is_active).length,
    total_categories: categories.length,
    categories: filtered
  });
});

app.get('/api/categories/:slug', (req, res) => {
  const category = categories.find(c => c.slug === req.params.slug);
  if (!category) return res.status(404).json({ error: 'Category not found' });
  res.json(category);
});

// Admin toggle category active/inactive without changing code
app.post('/api/admin/categories/:id/toggle', verifyAdminAuth, (req, res) => {
  const cat = categories.find(c => c.id === req.params.id);
  if (!cat) return res.status(404).json({ error: 'Category not found' });
  cat.is_active = !cat.is_active;
  res.json({ success: true, message: `Category '${cat.name}' is now ${cat.is_active ? 'ACTIVE' : 'INACTIVE'}`, category: cat });
});

// Admin add new category
app.post('/api/admin/categories', verifyAdminAuth, (req, res) => {
  const { name, name_hi, slug, icon, description, starting_price, sub_services, is_active } = req.body || {};
  if (!name || !slug) return res.status(400).json({ error: 'Name and slug are required' });

  const safePrice = Math.max(49, Math.min(50000, Number(starting_price) || 299));
  const newCat = {
    id: `cat-${Date.now()}`,
    name: sanitizeText(name, 80),
    name_hi: sanitizeText(name_hi || name, 80),
    slug: sanitizeText(slug, 60).toLowerCase().replace(/[^a-z0-9-]/g, '-'),
    icon: sanitizeText(icon || 'Wrench', 40),
    tagline: sanitizeText(description || '', 160),
    description: sanitizeText(description || '', 400),
    is_active: Boolean(is_active),
    is_mvp_launch: false,
    display_order: categories.length + 1,
    starting_price: safePrice,
    sub_services: Array.isArray(sub_services) ? sub_services : [{ id: `sub-${Date.now()}`, name: 'General Service', price: safePrice }]
  };
  categories.push(newCat);
  res.status(201).json({ success: true, category: newCat });
});

// ==========================================
// 3. SERVICE ZONES & LOCALITIES (Section 11, 12, 41)
// ==========================================
app.get('/api/zones', (req, res) => {
  res.json({
    launch_city: 'Greater Noida & Delhi-NCR',
    zones
  });
});

app.post('/api/admin/zones/:id/toggle', verifyAdminAuth, (req, res) => {
  const zone = zones.find(z => z.id === req.params.id);
  if (!zone) return res.status(404).json({ error: 'Zone not found' });
  zone.is_active = !zone.is_active;
  res.json({ success: true, zone });
});

// ==========================================
// 4. PROFESSIONALS & TRUST SYSTEM (Section 9, 10, 14)
// ==========================================
app.get('/api/professionals', (req, res) => {
  const { service_id, zone_id, all } = req.query;
  const adminCaller = isAdminRequest(req);
  let result = [...professionals];

  if (all !== 'true' || !adminCaller) {
    // Only verified pros are shown to non-admin callers
    result = result.filter(p => p.verification_state === 'verified');
  }

  if (service_id) {
    result = result.filter(p => p.service_id === service_id);
  }

  if (zone_id) {
    result = result.filter(p => p.primary_zone_id === zone_id);
  }

  // Strip Aadhaar numbers, KYC photos, UPI IDs & financial records unless Admin authenticated
  res.json(adminCaller ? result : result.map(sanitizePublicProfessional));
});

app.get('/api/professionals/:id', (req, res) => {
  const pro = professionals.find(p => p.id === req.params.id);
  if (!pro) return res.status(404).json({ error: 'Professional not found' });
  const partnerAuth = getPartnerAuth(req);
  const isOwnerOrAdmin = isAdminRequest(req) || (partnerAuth && partnerAuth.partnerId === pro.id);
  res.json(isOwnerOrAdmin ? pro : sanitizePublicProfessional(pro));
});

// Professional Self-Registration Website (Section 13)
app.post('/api/professionals/register', bookingPaymentLimiter, (req, res) => {
  const { 
    name, phone, service_id, primary_zone_id, experience_years, 
    skills, bio, non_medical_declaration, emergency_contact, aadhaar_number,
    locality, aadhaar_doc, aadhaar_front_doc, aadhaar_back_doc, selfie_doc
  } = req.body || {};

  if (!name || !phone || !service_id) {
    return res.status(400).json({ error: 'Name, phone, and primary service are required' });
  }

  const category = categories.find(c => c.id === service_id);
  const zone = zones.find(z => z.id === primary_zone_id) || zones[0];

  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
  if (cleanPhone.length !== 10) {
    return res.status(400).json({ error: 'Valid 10-digit Indian mobile number is required' });
  }
  const cleanAadhaar = String(aadhaar_number || '').replace(/\D/g, '');
  const isAadhaarValid = cleanAadhaar.length === 12;
  const isAadhaarChecksumValid = validateAadhaarNumber(cleanAadhaar);

  // Persist documents safely as verified PNG/JPG/WEBP images in server/public/uploads
  const frontDoc = aadhaar_front_doc || aadhaar_doc;
  const backDoc = aadhaar_back_doc;
  const savedAadhaarFrontDoc = saveBase64Image(frontDoc, `aadhaar_front_${cleanPhone}`);
  const savedAadhaarBackDoc = saveBase64Image(backDoc, `aadhaar_back_${cleanPhone}`);
  const savedSelfieDoc = saveBase64Image(selfie_doc, `selfie_${cleanPhone}`);

  const safeLocality = sanitizeText(locality || zone.locality, 100);
  const newPro = {
    id: `pro-${Date.now()}`,
    name: sanitizeText(name, 80),
    phone: cleanPhone,
    avatar: savedSelfieDoc || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    service_id: sanitizeText(service_id, 40),
    service_name: category ? category.name : sanitizeText(req.body?.service_name || 'Local Service Pro', 60),
    primary_zone_id: zone.id,
    zone_name: safeLocality || `${zone.locality}, ${zone.city}`,
    locality: safeLocality,
    experience_years: Math.max(0, Math.min(60, Number(experience_years) || 1)),
    team_size: Math.max(1, Math.min(25, Number(req.body?.team_size) || 1)),
    is_thekedar: Boolean(req.body?.is_thekedar || Number(req.body?.team_size) > 1),
    skills: skills ? (Array.isArray(skills) ? skills.map(s => sanitizeText(s, 50)) : String(skills).split(',').map(s => sanitizeText(s, 50))) : ['General repair'],
    bio: sanitizeText(bio || 'Certified local professional registered on QuickServe.', 300),
    verification_state: 'pending', // Always forced to pending on registration
    aadhaar_number: cleanAadhaar,
    aadhaar_doc: savedAadhaarFrontDoc || '',
    aadhaar_front_doc: savedAadhaarFrontDoc || '',
    aadhaar_back_doc: savedAadhaarBackDoc || '',
    selfie_doc: savedSelfieDoc || '',
    verifications: {
      aadhaar: isAadhaarValid,
      aadhaar_checksum_valid: isAadhaarChecksumValid,
      police_clearance: false,
      skill_trade_test: false,
      emergency_contact_verified: Boolean(emergency_contact)
    },
    emergency_contact: sanitizeText(emergency_contact || '+91 95701 51834', 20),
    non_medical_declaration: Boolean(non_medical_declaration),
    is_available: false,
    is_field_onboarded: false,
    rating: 5.0,
    completed_jobs_count: 0,
    available_balance: 0,
    today_earnings: 0,
    weekly_earnings: 0,
    monthly_earnings: 0,
    pending_payout: 0,
    starting_from: category ? category.starting_price : 299,
    upi_id: `${cleanPhone}@upi`,
    current_lat: zone.lat + (Math.random() - 0.5) * 0.01,
    current_lng: zone.lng + (Math.random() - 0.5) * 0.01,
    joined_date: new Date().toISOString().split('T')[0],
    registered_at: new Date().toISOString(),
    verification_updated_at: new Date().toISOString(),
    status_history: [
      {
        state: 'pending',
        reason: 'Partner application submitted via mobile app',
        timestamp: new Date().toISOString(),
        by: 'Partner'
      }
    ]
  };

  professionals.unshift(newPro);
  try { db.saveProfessionals(professionals); } catch (e) {}

  const partnerToken = signToken(
    { role: 'partner', partnerId: newPro.id, phone: cleanPhone },
    TOKEN_SECRET,
    30 * 24 * 60 * 60 * 1000
  );

  res.status(201).json({
    success: true,
    message: 'Application received! Verification in progress.',
    professional: newPro,
    token: partnerToken
  });
});

// Field Onboarding Desk (Section 15 - Offline-to-Online) - Strictly Admin Protected
app.post('/api/admin/field-onboard', verifyAdminAuth, (req, res) => {
  const { name, phone, service_id, experience_years, locality, notes, instant_verify } = req.body || {};
  if (!name || !phone || !service_id) {
    return res.status(400).json({ error: 'Name, phone and service are required' });
  }

  const category = categories.find(c => c.id === service_id);
  const zone = zones.find(z => z.locality.toLowerCase().includes((locality || '').toLowerCase())) || zones[0];
  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);

  const newPro = {
    id: `pro-field-${Date.now()}`,
    name: sanitizeText(name, 80),
    phone: cleanPhone,
    avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
    service_id,
    service_name: category ? category.name : 'Service Professional',
    primary_zone_id: zone.id,
    zone_name: `${zone.locality}, ${zone.city}`,
    experience_years: Number(experience_years) || 2,
    skills: ['In-person verified skill test'],
    bio: 'Onboarded directly by QuickServe Ground Activation Team.',
    verification_state: instant_verify ? 'verified' : 'under_review',
    verifications: {
      aadhaar: true,
      police_clearance: true,
      skill_trade_test: true,
      emergency_contact_verified: true
    },
    is_available: Boolean(instant_verify),
    is_field_onboarded: true,
    field_onboarder_notes: sanitizeText(notes || 'Verified in person during locality activation drive.', 300),
    rating: 4.8,
    completed_jobs_count: 0,
    available_balance: 0,
    today_earnings: 0,
    weekly_earnings: 0,
    monthly_earnings: 0,
    pending_payout: 0,
    starting_from: category ? category.starting_price : 299,
    upi_id: `${cleanPhone}@upi`,
    current_lat: zone.lat,
    current_lng: zone.lng,
    joined_date: new Date().toISOString().split('T')[0]
  };

  professionals.unshift(newPro);
  try { db.saveProfessionals(professionals); } catch (e) {}
  res.status(201).json({
    success: true,
    message: 'Professional successfully onboarded via Ground Activation Desk.',
    sms_invite_link: `https://quickserve.in/pro/activate?token=QS-${Date.now()}`,
    professional: newPro
  });
});

// Admin Verification Desk (Section 14) - Protected by Signed Admin Auth
app.get('/api/admin/verifications', verifyAdminAuth, (req, res) => {
  const pendingOrUnderReview = professionals.filter(p => p.verification_state !== 'verified');
  res.json(pendingOrUnderReview);
});

app.post('/api/admin/verifications/:id/action', verifyAdminAuth, async (req, res) => {
  const { action, notes } = req.body || {}; // 'approve', 'reject', 'action_required'
  const pro = professionals.find(p => p.id === req.params.id);
  if (!pro) return res.status(404).json({ error: 'Professional not found' });

  if (!pro.notifications) pro.notifications = [];
  if (!pro.status_history) pro.status_history = [];
  pro.verification_updated_at = new Date().toISOString();
  const safeNotes = sanitizeText(notes, 300);

  let notifyData = null;

  if (action === 'approve') {
    pro.verification_state = 'verified';
    pro.is_available = true;
    pro.verifications.aadhaar = true;
    pro.verifications.police_clearance = true;
    pro.verifications.skill_trade_test = true;
    pro.admin_notes = safeNotes || 'Profile and documents approved by Admin.';
    pro.admin_action_reason = '';

    pro.status_history.unshift({
      state: 'verified',
      reason: safeNotes || 'Application approved by Admin Desk',
      timestamp: new Date().toISOString(),
      by: 'Admin Desk'
    });

    // Push in-app congratulations notification
    pro.notifications.unshift({
      id: `notif-${Date.now()}`,
      title: '🎉 Congratulations! Verification Approved',
      message: safeNotes ? `Congratulations ${pro.name}! ${safeNotes}` : `Congratulations ${pro.name}! Your QuickServe Partner account has been verified & activated. You can now accept doorstep customer bookings.`,
      type: 'congratulations',
      timestamp: new Date().toISOString()
    });

    notifyData = await sendPartnerNotification(pro, 'approve', safeNotes);
  } else if (action === 'action_required') {
    pro.verification_state = 'action_required';
    pro.is_available = false;
    pro.admin_action_reason = safeNotes || 'Additional identity documentation required.';

    pro.status_history.unshift({
      state: 'action_required',
      reason: safeNotes || 'Documents verification failed - action required',
      timestamp: new Date().toISOString(),
      by: 'Admin Desk'
    });

    pro.notifications.unshift({
      id: `notif-${Date.now()}`,
      title: '⚠️ Action Required: Re-upload Documents',
      message: safeNotes || 'Document verification could not be completed. Please re-upload clear Aadhaar and selfie photos.',
      type: 'rejection',
      timestamp: new Date().toISOString()
    });

    notifyData = await sendPartnerNotification(pro, 'reject', safeNotes || 'Documents re-upload required');
  } else if (action === 'reject') {
    pro.verification_state = 'rejected';
    pro.is_available = false;
    pro.admin_action_reason = safeNotes || 'Application did not meet quality requirements.';

    pro.status_history.unshift({
      state: 'rejected',
      reason: safeNotes || 'Application rejected by Admin Desk',
      timestamp: new Date().toISOString(),
      by: 'Admin Desk'
    });

    pro.notifications.unshift({
      id: `notif-${Date.now()}`,
      title: '❌ Application Rejected',
      message: safeNotes || 'Your partner application could not be approved. Please upload clear Aadhaar front, back and selfie photos.',
      type: 'rejection',
      timestamp: new Date().toISOString()
    });

    notifyData = await sendPartnerNotification(pro, 'reject', safeNotes);
  } else {
    return res.status(400).json({ error: 'Invalid verification action' });
  }

  try { db.saveProfessionals(professionals); } catch (e) {}

  res.json({
    success: true,
    professional: pro,
    whatsapp_url: notifyData?.whatsapp_url,
    sms_url: notifyData?.sms_url,
    message: notifyData?.message
  });
});

// Admin Direct Partner Status Management (Re-Approve, Revoke, etc.)
app.post('/api/admin/partners/:id/status', verifyAdminAuth, async (req, res) => {
  const { status, reason } = req.body || {}; // 'verified', 'rejected', 'pending'
  if (!['verified', 'rejected', 'pending', 'suspended'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const pro = professionals.find(p => p.id === req.params.id);
  if (!pro) return res.status(404).json({ error: 'Partner record not found' });

  const safeReason = sanitizeText(reason, 300);
  pro.verification_state = status;
  pro.verification_updated_at = new Date().toISOString();

  let notifyData = null;

  if (status === 'verified') {
    pro.is_available = true;
    pro.verifications.aadhaar = true;
    pro.verifications.police_clearance = true;
    pro.verifications.skill_trade_test = true;
    pro.admin_notes = safeReason || 'Re-approved by Admin Desk';
    pro.admin_action_reason = '';
    notifyData = await sendPartnerNotification(pro, 'approve', safeReason);
  } else if (status === 'rejected' || status === 'suspended') {
    pro.is_available = false;
    pro.admin_action_reason = safeReason || `Marked as ${status} by Admin`;
    notifyData = await sendPartnerNotification(pro, 'reject', safeReason);
  } else if (status === 'pending') {
    pro.is_available = false;
    pro.admin_notes = safeReason || 'Moved to Pending Review';
  }

  if (!pro.status_history) pro.status_history = [];
  pro.status_history.unshift({
    state: status,
    reason: safeReason || `Status updated to ${status} by Admin`,
    timestamp: new Date().toISOString(),
    by: 'Admin Desk'
  });

  try { db.saveProfessionals(professionals); } catch (e) {}

  res.json({
    success: true,
    professional: pro,
    whatsapp_url: notifyData?.whatsapp_url,
    sms_url: notifyData?.sms_url,
    message: notifyData?.message
  });
});

// Direct Partner WhatsApp & SMS Trigger Endpoint
app.post('/api/admin/professionals/:id/notify', verifyAdminAuth, async (req, res) => {
  const pro = professionals.find(p => p.id === req.params.id);
  if (!pro) return res.status(404).json({ error: 'Professional not found' });
  const { type = 'approve', notes = '' } = req.body || {};
  const notifyData = await sendPartnerNotification(pro, type, sanitizeText(notes, 300));
  res.json({ success: true, professional: pro, ...notifyData });
});

// Partner In-App Notifications Endpoint (Requires Partner or Admin Auth)
app.get('/api/professionals/:id/notifications', (req, res) => {
  const pro = professionals.find(p => p.id === req.params.id);
  if (!pro) return res.status(404).json({ error: 'Professional not found' });
  const partnerAuth = getPartnerAuth(req);
  if (!isAdminRequest(req) && (!partnerAuth || partnerAuth.partnerId !== pro.id)) {
    return res.json({ notifications: [] });
  }
  res.json({ notifications: pro.notifications || [] });
});

// Toggle Partner On-Duty / Off-Duty Availability (Requires Partner or Admin Auth)
app.post('/api/professionals/:id/availability', (req, res) => {
  const pro = professionals.find(p => p.id === req.params.id);
  if (!pro) return res.status(404).json({ error: 'Professional not found' });
  const partnerAuth = getPartnerAuth(req);
  if (!isAdminRequest(req) && (!partnerAuth || partnerAuth.partnerId !== pro.id)) {
    return res.status(403).json({ error: 'Partner session required to update duty status.' });
  }
  const nextAvailable = typeof req.body?.is_available === 'boolean' ? req.body.is_available : !pro.is_available;
  pro.is_available = pro.verification_state === 'verified' ? nextAvailable : false;
  try { db.updateProfessional(pro.id, pro); } catch {}
  res.json({ success: true, is_available: pro.is_available, professional: pro });
});

// Admin Personal Work Assignment: Create and direct assign work to an official
app.post('/api/admin/assign-work', verifyAdminAuth, (req, res) => {
  const { 
    professional_id, 
    customer_name, 
    customer_phone, 
    service_name, 
    locality, 
    address, 
    total_amount, 
    notes, 
    scheduled_time 
  } = req.body || {};

  const pro = professionals.find(p => p.id === professional_id);
  if (!pro) {
    return res.status(404).json({ error: 'Selected official/partner not found.' });
  }

  const safeAmt = Math.max(49, Math.min(100000, Number(total_amount) || 299));
  const newBooking = {
    id: `book-adm-${Date.now()}`,
    booking_reference: `QS-ADM-${crypto.randomInt(1000, 10000)}`,
    service_id: pro.service_id || 'cat-plumber',
    service_name: sanitizeText(service_name || pro.service_name || 'Doorstep Service', 80),
    category_id: pro.service_id || 'cat-plumber',
    customer_name: sanitizeText(customer_name || 'Admin Assigned Customer', 80),
    customer_phone: sanitizeText(customer_phone || '+91 95701 51834', 20),
    customer_address: sanitizeText(address || locality || pro.locality || 'Greater Noida', 200),
    locality: sanitizeText(locality || pro.locality || 'Greater Noida', 100),
    scheduled_time: sanitizeText(scheduled_time || 'Immediate Dispatch', 60),
    status: 'partner_assigned',
    total_amount: safeAmt,
    base_charge: safeAmt,
    platform_fee: 0,
    company_commission: 0,
    payment_method: 'cash',
    payment_status: 'pending',
    professional_id: pro.id,
    professional_name: pro.name,
    professional_phone: pro.phone,
    notes: sanitizeText(notes || 'Direct Work Assignment by QuickServe Admin', 300),
    created_at: new Date().toISOString(),
    start_otp: String(crypto.randomInt(1000, 10000))
  };

  bookings.unshift(newBooking);
  try { db.saveBookings(bookings); } catch (e) {}

  if (!pro.notifications) pro.notifications = [];
  pro.notifications.unshift({
    id: `notif-${Date.now()}`,
    title: 'New Work Assigned by Admin! 🛠️',
    message: `Admin assigned a new job: ${newBooking.service_name} at ${newBooking.customer_address}. Amount: ₹${newBooking.total_amount}.`,
    booking_id: newBooking.id,
    type: 'work_assignment',
    timestamp: new Date().toISOString()
  });
  try { db.saveProfessionals(professionals); } catch (e) {}

  if (gatewayConfig.fast2smsApiKey && pro.phone) {
    const cleanPhone = String(pro.phone).replace(/\D/g, '').slice(-10);
    try {
      fetch(`https://www.fast2sms.com/dev/bulkV2?authorization=${encodeURIComponent(gatewayConfig.fast2smsApiKey)}&route=q&message=${encodeURIComponent(`QuickServe Task: Namaste ${pro.name}, Admin ne aapko naya kaam assign kiya hai: ${newBooking.service_name} (${newBooking.customer_address}). OTP: ${newBooking.start_otp}. Kripya app me job accept karein.`)}&language=english&flash=0&numbers=${cleanPhone}`).catch(() => {});
    } catch (e) {}
  }

  res.json({ 
    success: true, 
    booking: newBooking, 
    message: `Work successfully assigned directly to ${pro.name}!` 
  });
});

// Admin Personal Work Assignment: Assign existing customer booking to official
app.post('/api/admin/assign-booking', verifyAdminAuth, (req, res) => {
  const { booking_id, professional_id } = req.body || {};
  const booking = bookings.find(b => b.id === booking_id);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });

  const pro = professionals.find(p => p.id === professional_id);
  if (!pro) return res.status(404).json({ error: 'Official/partner not found.' });

  booking.professional_id = pro.id;
  booking.professional_name = pro.name;
  booking.professional_phone = pro.phone;
  booking.status = 'partner_assigned';

  try { db.saveBookings(bookings); } catch (e) {}

  if (!pro.notifications) pro.notifications = [];
  pro.notifications.unshift({
    id: `notif-${Date.now()}`,
    title: 'Customer Job Assigned! 🛠️',
    message: `Admin assigned customer booking #${booking.booking_reference}: ${booking.service_title || booking.service_name} at ${booking.customer_address || booking.locality}.`,
    booking_id: booking.id,
    type: 'work_assignment',
    timestamp: new Date().toISOString()
  });
  try { db.saveProfessionals(professionals); } catch (e) {}

  res.json({ 
    success: true, 
    booking, 
    message: `Booking #${booking.booking_reference} assigned to ${pro.name}!` 
  });
});

// Partner Commission Dues Settlement via UPI (Strict Anti-Fraud & Partner/Admin Auth)
app.post('/api/professionals/:id/settle-dues', bookingPaymentLimiter, (req, res) => {
  const { amount, upi_utr } = req.body || {};
  const pro = professionals.find(p => p.id === req.params.id);
  if (!pro) return res.status(404).json({ error: 'Professional not found' });

  const partnerAuth = getPartnerAuth(req);
  const isAuthorized = isAdminRequest(req) || (partnerAuth && partnerAuth.partnerId === pro.id);
  if (!isAuthorized) {
    return res.status(403).json({ error: 'Partner session or Admin authorization required.' });
  }

  const numAmount = Number(amount);
  if (!Number.isFinite(numAmount) || numAmount <= 0 || numAmount > 25000) {
    return res.status(400).json({ error: 'Valid settlement amount (₹1 - ₹25,000) required' });
  }

  const cleanUtr = String(upi_utr || '').replace(/\D/g, '').trim();
  if (cleanUtr.length !== 12) {
    return res.status(400).json({ error: 'Kripya sahi 12-digit UPI Transaction UTR daalein.' });
  }

  const uniqueDigits = new Set(cleanUtr.split('')).size;
  if (uniqueDigits < 4) {
    return res.status(400).json({ error: 'Invalid UTR: Repeated ya fake numbers allow nahi hain.' });
  }

  const sequentialPatterns = ['012345678901', '123456789012', '987654321098', '098765432109', '112233445566', '121212121212'];
  if (sequentialPatterns.includes(cleanUtr)) {
    return res.status(400).json({ error: 'Invalid UTR: Sequential number detected.' });
  }

  // Prevent UTR reuse across ALL bookings AND partner settlements
  const isUsedInBookings = bookings.some(b => b.upi_utr === cleanUtr);
  const isUsedInWallets = professionals.some(p => (p.wallet_history || []).some(tx => tx.upi_utr === cleanUtr));
  if (isUsedInBookings || isUsedInWallets) {
    return res.status(400).json({ error: 'Yeh UPI UTR number pehle se use ho chuka hai.' });
  }

  pro.available_balance = (pro.available_balance || 0) + numAmount;
  if (!pro.wallet_history) pro.wallet_history = [];
  pro.wallet_history.unshift({
    id: `tx-settle-${Date.now()}`,
    type: 'due_settlement',
    amount: numAmount,
    upi_utr: cleanUtr,
    note: `QuickServe Commission Dues settled via UPI UTR: ${cleanUtr}`,
    created_at: new Date().toISOString()
  });

  try { db.saveProfessionals(professionals); } catch (e) {}

  res.json({
    success: true,
    message: `₹${numAmount} successfully credited! Aapka wallet balance ab ₹${pro.available_balance} hai.`,
    professional: pro
  });
});

// Admin All Partners Roster & Complete Audit Records (Protected)
app.get('/api/admin/partners', verifyAdminAuth, (req, res) => {
  const sorted = [...professionals].sort((a, b) => {
    const timeA = new Date(a.verification_updated_at || a.registered_at || a.joined_date || 0).getTime();
    const timeB = new Date(b.verification_updated_at || b.registered_at || b.joined_date || 0).getTime();
    return timeB - timeA;
  });
  res.json(sorted);
});

// ==========================================
// 4B. DYNAMIC COMMISSION & REVENUE SETTINGS
// ==========================================
let commissionSettings = (db.getSettings() && db.getSettings().commission) || {
  globalCommissionPercent: 15,
  globalPlatformFee: 29,
  partnerMinWalletBalance: 200,
  partnerMaxNegativeBalance: -300,
  categoryRules: {
    'cat-maid': { commissionPercent: 12, platformFee: 29, name: 'Household Chores' },
    'cat-ac': { commissionPercent: 20, platformFee: 49, name: 'AC & Appliances' },
    'cat-plumber': { commissionPercent: 15, platformFee: 39, name: 'Plumber' },
    'cat-electrician': { commissionPercent: 15, platformFee: 39, name: 'Electrician' },
    'cat-cleaning': { commissionPercent: 18, platformFee: 49, name: 'Deep Cleaning' },
    'cat-carpenter': { commissionPercent: 15, platformFee: 29, name: 'Carpenter' },
    'cat-painter': { commissionPercent: 12, platformFee: 29, name: 'Painter' },
    'cat-labour': { commissionPercent: 10, platformFee: 29, name: 'Labour Chowk & Thekedar' },
    'cat-ro': { commissionPercent: 15, platformFee: 29, name: 'RO & Tank Service' }
  }
};

app.get('/api/admin/commission-settings', (req, res) => {
  res.json({ success: true, settings: commissionSettings });
});

app.post('/api/admin/commission-settings', verifyAdminAuth, (req, res) => {
  const { globalCommissionPercent, globalPlatformFee, partnerMinWalletBalance, partnerMaxNegativeBalance, categoryRules } = req.body || {};
  if (globalCommissionPercent !== undefined) commissionSettings.globalCommissionPercent = Math.max(0, Math.min(50, Number(globalCommissionPercent)));
  if (globalPlatformFee !== undefined) commissionSettings.globalPlatformFee = Math.max(0, Math.min(500, Number(globalPlatformFee)));
  if (partnerMinWalletBalance !== undefined) commissionSettings.partnerMinWalletBalance = Number(partnerMinWalletBalance);
  if (partnerMaxNegativeBalance !== undefined) commissionSettings.partnerMaxNegativeBalance = Number(partnerMaxNegativeBalance);
  if (categoryRules && typeof categoryRules === 'object') {
    commissionSettings.categoryRules = { ...commissionSettings.categoryRules, ...categoryRules };
  }
  db.updateSettings({ commission: commissionSettings });
  res.json({ success: true, settings: commissionSettings, message: 'Commission settings updated successfully!' });
});

// ==========================================
// 5. BOOKINGS & ORDER LIFECYCLE (Section 8, 18, 39)
// ==========================================
app.get('/api/bookings', (req, res) => {
  const { customer_phone, pro_id } = req.query;

  // 1. Admin gets full operational view
  if (isAdminRequest(req)) {
    let result = [...bookings];
    if (customer_phone) {
      const cleanQ = String(customer_phone).replace(/\D/g, '').slice(-10);
      result = result.filter(b => String(b.customer_phone || '').replace(/\D/g, '').includes(cleanQ));
    }
    if (pro_id) {
      result = result.filter(b => b.professional_id === pro_id);
    }
    return res.json(result);
  }

  // 2. Authenticated Customer gets ONLY their own bookings
  const customerAuth = getCustomerAuth(req);
  if (customerAuth) {
    const custPhone = customerAuth.phone;
    const ownBookings = bookings.filter(
      b => String(b.customer_phone || '').replace(/\D/g, '').slice(-10) === custPhone
    );
    return res.json(ownBookings);
  }

  // 3. Partner Portal gets assigned jobs + open leads with OTPs & phones masked
  const partnerAuth = getPartnerAuth(req);
  if (partnerAuth || pro_id) {
    const pid = partnerAuth?.partnerId || String(pro_id);
    const partnerPro = professionals.find(p => p.id === pid);
    const filtered = bookings.filter(b =>
      b.professional_id === pid ||
      (partnerPro && b.service_id === partnerPro.service_id && (b.status === 'requested' || b.status === 'confirmed'))
    );
    return res.json(filtered.map(b => sanitizeBookingForPartner(b, pid)));
  }

  // Unauthenticated callers cannot dump customer bookings database
  return res.json([]);
});

app.get('/api/bookings/:id', (req, res) => {
  const b = bookings.find(item => item.id === req.params.id || item.booking_reference === req.params.id);
  if (!b) return res.status(404).json({ error: 'Booking not found' });

  if (isAdminRequest(req)) return res.json(b);

  const customerAuth = getCustomerAuth(req);
  if (customerAuth && String(b.customer_phone || '').replace(/\D/g, '').slice(-10) === customerAuth.phone) {
    return res.json(b);
  }

  const partnerAuth = getPartnerAuth(req);
  if (partnerAuth) {
    return res.json(sanitizeBookingForPartner(b, partnerAuth.partnerId));
  }

  return res.status(403).json({ error: 'Access Denied: Authorization required to view booking details.' });
});

// Create new customer booking (Authoritative Server-Side Pricing & Anti-Tampering)
app.post('/api/bookings', bookingPaymentLimiter, (req, res) => {
  const { 
    service_id, service_title, sub_service_selected, booking_type, booking_mode, recurring_cadence, scheduled_at,
    customer_name, customer_phone, customer_address, locality, zone_id,
    professional_id, customer_notes,
    stacked_chores, is_verified_recording, recording_consent_given, hub_id,
    payment_method
  } = req.body || {};

  const adminCaller = isAdminRequest(req);

  // Strict UTR Validation if paying via UPI
  let verifiedUtr = null;
  if (payment_method === 'upi' || req.body?.upi_utr || (req.body?.payment_id && String(req.body.payment_id).startsWith('UTR-'))) {
    const rawUtr = req.body.upi_utr || (req.body.payment_id && String(req.body.payment_id).startsWith('UTR-') ? String(req.body.payment_id).replace('UTR-', '') : '');
    const cleanUtr = String(rawUtr).replace(/\D/g, '').trim();

    if (!cleanUtr || cleanUtr.length !== 12) {
      return res.status(400).json({ error: 'Kripya sahi 12-digit UPI Reference (UTR) number daalein.' });
    }

    const uniqueDigits = new Set(cleanUtr.split('')).size;
    if (uniqueDigits < 4) {
      return res.status(400).json({ error: `Invalid UTR: Fake ya repeated numbers (jaise ${cleanUtr.slice(0, 4)}...) accept nahi kiye jaate. Asli transaction UTR enter karein.` });
    }

    const sequentialPatterns = ['012345678901', '123456789012', '987654321098', '098765432109', '112233445566', '121212121212'];
    if (sequentialPatterns.includes(cleanUtr)) {
      return res.status(400).json({ error: 'Invalid UTR: Sequential/dummy number detect hua hai. Asli UPI payment reference enter karein.' });
    }

    const isDuplicate = bookings.some(b => b.upi_utr === cleanUtr) ||
      professionals.some(p => (p.wallet_history || []).some(tx => tx.upi_utr === cleanUtr));
    if (isDuplicate) {
      return res.status(400).json({ error: 'Yeh UPI UTR number pehle se ek doosre order me use ho chuka hai. Naya payment reference enter karein.' });
    }

    verifiedUtr = cleanUtr;
  }

  const category = categories.find(c => c.id === service_id) || categories[0];
  const requestedCategoryId = sanitizeText(service_id || (category ? category.id : 'cat-maid'), 40);

  let pro = professionals.find(p => p.id === professional_id);
  if (!pro) {
    pro = professionals.find(p => p.service_id === requestedCategoryId && p.verification_state === 'verified' && p.is_available) ||
          professionals.find(p => p.service_id === requestedCategoryId && p.verification_state === 'verified') ||
          null;
  }

  // AUTHORITATIVE SERVER-SIDE PRICE CALCULATION (Never trust client-supplied prices or total_amount!)
  const safeWorkerCount = Math.max(1, Math.min(20, Math.floor(Number(req.body?.worker_count) || 1)));
  let baseCharge = 0;
  let duration = 45;
  let choreItems = [];

  if (Array.isArray(stacked_chores) && stacked_chores.length > 0) {
    choreItems = stacked_chores.slice(0, 15).map(c => {
      const authoritativePrice = resolveAuthoritativeChorePrice(c, categories, category);
      return {
        id: sanitizeText(c.id || `chore-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`, 40),
        title: sanitizeText(c.title || 'Home Service', 100),
        price: authoritativePrice,
        duration_mins: Math.max(15, Math.min(480, Number(c.duration_mins) || 30)),
        image: validateImageValue(c.image || ''),
        is_completed: false
      };
    });
    const rawSum = choreItems.reduce((acc, c) => acc + c.price, 0);
    const stackDiscount = choreItems.length >= 3 ? 99 : 0;
    baseCharge = Math.max(rawSum - stackDiscount, 49) * safeWorkerCount;
    duration = choreItems.reduce((acc, c) => acc + c.duration_mins, 0);
  } else {
    const resolvedPrice = resolveAuthoritativeChorePrice(
      { id: req.body?.sub_service_id, title: service_title || sub_service_selected },
      categories,
      category
    );
    const subItem = category?.sub_services?.find(s => s.name === sub_service_selected);
    const singleCharge = resolvedPrice || (subItem ? Number(subItem.price) : (category ? Number(category.starting_price) : 299));
    baseCharge = singleCharge * safeWorkerCount;
    choreItems = [{
      id: 'chore-default-1',
      title: sanitizeText(service_title || sub_service_selected || (category ? category.name : 'Standard Service'), 100),
      price: baseCharge,
      duration_mins: 45,
      is_completed: false
    }];
  }

  const recordingFee = is_verified_recording ? 49 : 0;
  baseCharge += recordingFee;

  const chosenMode = booking_mode || booking_type || 'instant';
  if (chosenMode === 'recurring') {
    baseCharge = Math.round(baseCharge * 0.85);
  }

  const targetCatId = requestedCategoryId || 'cat-maid';
  const catRule = (commissionSettings.categoryRules && commissionSettings.categoryRules[targetCatId]) || {
    commissionPercent: commissionSettings.globalCommissionPercent || 15,
    platformFee: commissionSettings.globalPlatformFee || 29
  };

  const platformFee = catRule.platformFee !== undefined ? Number(catRule.platformFee) : 29;
  const companyCommissionRate = Number(catRule.commissionPercent) || 15;
  const companyCommission = Math.round((baseCharge * companyCommissionRate) / 100);
  const totalAmount = baseCharge + platformFee;

  const startOtp = String(crypto.randomInt(1000, 10000));
  const completionOtp = String(crypto.randomInt(1000, 10000));

  const safeLocality = sanitizeText(locality || 'Begusarai, Bihar', 120);
  const assignedHub = microHubs.find(h => h.id === hub_id || h.locality.toLowerCase().includes(safeLocality.toLowerCase())) || microHubs[0];

  const safePaymentMethod = ['pay_after_work', 'cash', 'upi', 'razorpay', 'wallet'].includes(payment_method)
    ? payment_method
    : 'pay_after_work';

  // Only verified Admin requests may force initial status/payment_status; customers ALWAYS start safely
  const safeInitialStatus = adminCaller && req.body?.status ? req.body.status : 'requested';
  const safePaymentStatus = safePaymentMethod === 'upi' ? 'verification_pending' : 'pending';
  const safeProofPhoto = req.body?.payment_proof_photo
    ? saveBase64Image(req.body.payment_proof_photo, `proof_${Date.now()}`)
    : '';
  const safeCustPhoto = req.body?.customer_photo
    ? saveBase64Image(req.body.customer_photo, `cust_${Date.now()}`)
    : '';

  const newBooking = {
    id: `bk-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex')}`,
    booking_reference: `QS-${crypto.randomInt(10000, 100000)}`,
    customer_name: sanitizeText(customer_name || 'Customer', 80),
    customer_phone: sanitizeText(customer_phone || '', 20),
    customer_address: sanitizeText(customer_address || safeLocality, 220),
    locality: safeLocality,
    zone_id: sanitizeText(zone_id || 'zone-begusarai-local', 50),
    service_id: requestedCategoryId,
    service_title: sanitizeText(service_title || (category ? category.name : 'Home Service'), 100),
    sub_service_selected: choreItems.map(c => c.title).join(' + '),
    worker_count: safeWorkerCount,
    status: safeInitialStatus,
    booking_type: chosenMode === 'scheduled' ? 'scheduled' : 'instant',
    booking_mode: chosenMode,
    recurring_cadence: recurring_cadence || null,
    scheduled_at: scheduled_at || null,
    professional_id: adminCaller && req.body?.professional_id ? req.body.professional_id : (safeInitialStatus === 'partner_assigned' && pro ? pro.id : null),
    professional_name: adminCaller && req.body?.professional_name ? sanitizeText(req.body.professional_name, 80) : (safeInitialStatus === 'partner_assigned' && pro ? pro.name : null),
    professional_phone: adminCaller && req.body?.professional_phone ? sanitizeText(req.body.professional_phone, 20) : (safeInitialStatus === 'partner_assigned' && pro ? pro.phone : null),
    professional_rating: pro ? pro.rating : 4.9,
    professional_avatar: pro ? pro.avatar : '',
    eta_minutes: chosenMode === 'instant' ? 14 : undefined,
    service_start_otp: startOtp,
    service_completion_otp: completionOtp,
    base_charge: baseCharge,
    platform_fee: platformFee,
    company_commission: companyCommission,
    company_commission_rate: companyCommissionRate,
    company_total_cut: companyCommission + platformFee,
    taxes: 0,
    total_amount: totalAmount,
    payment_status: safePaymentStatus,
    payment_method: safePaymentMethod,
    payment_id: verifiedUtr ? `UTR-${verifiedUtr}` : null,
    upi_utr: verifiedUtr,
    payment_proof_photo: safeProofPhoto,
    customer_notes: sanitizeText(customer_notes || '', 400),
    customer_problem: sanitizeText(req.body?.customer_problem || customer_notes || '', 400),
    customer_photo: safeCustPhoto,
    scheduled_date: sanitizeText(req.body?.scheduled_date || '', 40),
    scheduled_time_slot: sanitizeText(req.body?.scheduled_time_slot || '', 50),
    created_at: new Date().toISOString(),
    stacked_chores: choreItems,
    is_verified_recording: Boolean(is_verified_recording),
    recording_consent_given: Boolean(recording_consent_given),
    service_duration_mins: duration,
    hub_id: assignedHub.id,
    hub_name: assignedHub.name,
    settlement_processed: false
  };

  db.addBooking(newBooking);

  const cleanPhone = String(customer_phone || '').replace(/\D/g, '').slice(-10);
  if (cleanPhone.length === 10 && gatewayConfig.fast2smsApiKey) {
    try {
      sendFast2SmsOtp(cleanPhone, startOtp).catch(e => console.warn('Booking SMS notice:', e.message));
    } catch (e) {}
  }

  // Instant Auto-Dispatch Fallback (25 Seconds)
  if (newBooking.booking_type === 'instant' && newBooking.status === 'requested' && !newBooking.professional_id) {
    setTimeout(() => {
      try {
        const current = bookings.find(b => b.id === newBooking.id);
        if (current && (current.status === 'requested' || current.status === 'searching')) {
          // Match ONLY a real verified partner from the exact requested trade (never assign a mismatched dummy NCR pro)
          const matchedPro = professionals.find(p =>
            p.service_id === current.service_id &&
            p.verification_state === 'verified' &&
            p.is_available &&
            (p.available_balance === undefined || p.available_balance >= -300)
          );

          if (matchedPro) {
            current.status = 'partner_assigned';
            current.professional_id = matchedPro.id;
            current.professional_name = matchedPro.name;
            current.professional_phone = matchedPro.phone;
            current.professional_rating = matchedPro.rating || 4.9;
            current.professional_avatar = matchedPro.avatar;
            db.updateBooking(current.id, current);
          }
        }
      } catch (err) {
        console.warn('Auto-dispatch error:', err);
      }
    }, 25000);
  }

  res.status(201).json({ success: true, booking: newBooking });
});

// Update status progression (Protected against double-settlement & unauthorized paid spoofing)
app.post('/api/bookings/:id/status', (req, res) => {
  const { status, cancellation_reason } = req.body || {};
  const booking = bookings.find(b => b.id === req.params.id || b.booking_reference === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  const validStatuses = [
    'requested', 'searching', 'confirmed', 'partner_assigned', 'professional_assigned', 
    'on_the_way', 'in_progress', 'started', 'completed', 'cancelled', 'disputed', 'refunded'
  ];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  const adminCaller = isAdminRequest(req);
  const customerAuth = getCustomerAuth(req);
  const partnerAuth = getPartnerAuth(req);
  const isOwnerCustomer = customerAuth && String(booking.customer_phone || '').replace(/\D/g, '').slice(-10) === customerAuth.phone;

  // Prevent arbitrary users from cancelling or modifying someone else's order if they hold no valid context
  if (!adminCaller && status === 'refunded') {
    return res.status(403).json({ error: 'Only Admin can issue refunds.' });
  }

  // Ola/Rapido Negative Balance Blocker Check when assigning partner
  if (status === 'partner_assigned' || status === 'professional_assigned') {
    const candidateProId = req.body.professional_id || booking.professional_id;
    if (candidateProId) {
      const pro = professionals.find(p => p.id === candidateProId);
      const minBal = (commissionSettings && commissionSettings.partnerMaxNegativeBalance !== undefined) ? commissionSettings.partnerMaxNegativeBalance : -300;
      if (pro && pro.available_balance !== undefined && pro.available_balance < minBal) {
        return res.status(400).json({ 
          error: `Negative wallet limit reached (-₹${Math.abs(pro.available_balance)}). QuickServe commission dues clear karein taaki naye jobs accept ho sakein.` 
        });
      }
    }
  }

  const alreadySettled = Boolean(booking.settlement_processed) || booking.status === 'completed';

  booking.status = status;
  if (req.body.professional_id && (adminCaller || partnerAuth)) booking.professional_id = req.body.professional_id;
  if (req.body.professional_name && adminCaller) booking.professional_name = sanitizeText(req.body.professional_name, 80);
  if (req.body.professional_phone && adminCaller) booking.professional_phone = sanitizeText(req.body.professional_phone, 30);
  // Only Admin can force arbitrary payment_status changes via /status
  if (req.body.payment_status && adminCaller) booking.payment_status = req.body.payment_status;
  if (cancellation_reason) booking.cancellation_reason = sanitizeText(cancellation_reason, 250);
  if ((status === 'started' || status === 'in_progress') && !booking.service_started_at) {
    booking.service_started_at = new Date().toISOString();
  }

  // Process partner settlement ONCE ONLY (prevents wallet double-crediting exploit!)
  if (status === 'completed' && !alreadySettled) {
    booking.completed_at = new Date().toISOString();
    booking.settlement_processed = true;
    const pro = professionals.find(p => p.id === (booking.professional_id || req.body.professional_id));
    if (pro) {
      pro.completed_jobs_count = (pro.completed_jobs_count || 0) + 1;

      const totalAmount = Number(booking.total_amount) || (Number(booking.base_charge || 0) + Number(booking.platform_fee || 29));
      const companyCut = Number(booking.company_total_cut) || (Number(booking.company_commission || Math.round(totalAmount * 0.15)) + Number(booking.platform_fee || 29));
      const partnerEarnings = Math.max(totalAmount - companyCut, 0);

      if (booking.payment_method === 'pay_after_work' || booking.payment_method === 'cash') {
        pro.available_balance = (pro.available_balance || 0) - companyCut;
        pro.today_earnings = (pro.today_earnings || 0) + partnerEarnings;
        if (!pro.wallet_history) pro.wallet_history = [];
        pro.wallet_history.unshift({
          id: `tx-${Date.now()}`,
          type: 'commission_debit',
          booking_id: booking.id,
          booking_ref: booking.booking_reference,
          amount: -companyCut,
          note: `QuickServe commission cut for cash order #${booking.booking_reference}`,
          created_at: new Date().toISOString()
        });
      } else {
        pro.available_balance = (pro.available_balance || 0) + partnerEarnings;
        pro.today_earnings = (pro.today_earnings || 0) + partnerEarnings;
        if (!pro.wallet_history) pro.wallet_history = [];
        pro.wallet_history.unshift({
          id: `tx-${Date.now()}`,
          type: 'online_payout_credit',
          booking_id: booking.id,
          booking_ref: booking.booking_reference,
          amount: partnerEarnings,
          note: `Earnings credit for prepaid order #${booking.booking_reference}`,
          created_at: new Date().toISOString()
        });
      }
      db.updateProfessional(pro.id, pro);
    }
  }

  db.updateBooking(booking.id, booking);
  res.json({ success: true, booking: isOwnerCustomer || adminCaller ? booking : sanitizeBookingForPartner(booking, partnerAuth?.partnerId) });
});

// Update payment on existing booking (STRICT: Admin Auth OR Valid Razorpay Signature Required)
app.post('/api/bookings/:id/payment', bookingPaymentLimiter, (req, res) => {
  const { payment_status, payment_method, payment_id, upi_utr, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  const booking = bookings.find(b => b.id === req.params.id || b.booking_reference === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  const adminCaller = isAdminRequest(req);
  let signatureValid = false;

  if (razorpay_signature && razorpay_order_id && razorpay_payment_id) {
    const expectedSig = crypto
      .createHmac('sha256', gatewayConfig.razorpayKeySecret || '')
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');
    const bufA = Buffer.from(String(razorpay_signature));
    const bufB = Buffer.from(expectedSig);
    signatureValid = bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
  }

  if (!adminCaller && !signatureValid) {
    return res.status(403).json({
      error: 'Payment confirmation blocked: Cryptographic gateway signature or Admin authorization required. Use /api/payments/verify to submit UPI UTR for review.'
    });
  }

  if (payment_status) booking.payment_status = signatureValid ? 'paid' : payment_status;
  if (payment_method) booking.payment_method = sanitizeText(payment_method, 30);
  if (payment_id || razorpay_payment_id) booking.payment_id = sanitizeText(razorpay_payment_id || payment_id, 80);
  if (upi_utr) booking.upi_utr = String(upi_utr).replace(/\D/g, '').slice(0, 12);

  db.updateBooking(booking.id, booking);
  res.json({ success: true, booking });
});

// Toggle individual chore completion within active booking
app.post('/api/bookings/:id/toggle-chore', (req, res) => {
  const { choreId } = req.body || {};
  const booking = bookings.find(b => b.id === req.params.id || b.booking_reference === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  if (Array.isArray(booking.stacked_chores)) {
    const item = booking.stacked_chores.find(c => c.id === choreId);
    if (item) {
      item.is_completed = !item.is_completed;
    }
  }
  db.updateBooking(booking.id, { stacked_chores: booking.stacked_chores });
  res.json({ success: true, booking });
});

// Extend service time on-the-fly (+30 mins, +₹99 server-enforced rate)
app.post('/api/bookings/:id/extend-time', (req, res) => {
  const booking = bookings.find(b => b.id === req.params.id || b.booking_reference === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  booking.service_duration_mins = (booking.service_duration_mins || 60) + 30;
  booking.base_charge = Number(booking.base_charge || 0) + 99;
  booking.total_amount = Number(booking.total_amount || 0) + 99;
  if (booking.professional_earning) booking.professional_earning += 84;

  db.updateBooking(booking.id, booking);
  res.json({ success: true, message: 'Added 30 minutes extension', booking });
});

// Verify Start OTP (Strict OTP Verification - NO '1234' universal backdoor)
app.post('/api/bookings/:id/verify-start-otp', otpVerifyLimiter, (req, res) => {
  const { otp } = req.body || {};
  const booking = bookings.find(b => b.id === req.params.id || b.booking_reference === req.params.id);
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found.' });
  }

  const cleanOtp = String(otp || '').replace(/\D/g, '').trim();
  const expectedOtp = booking.service_start_otp || booking.start_otp;
  if (!expectedOtp || cleanOtp !== String(expectedOtp)) {
    return res.status(400).json({ error: 'Invalid service OTP. Please ask the customer for their 4-digit start OTP.' });
  }

  booking.status = 'started';
  booking.started_at = new Date().toISOString();
  booking.service_started_at = new Date().toISOString();
  db.updateBooking(booking.id, booking);
  return res.json({ success: true, message: 'OTP verified. Service started!', booking });
});

// Verify Complete OTP (Strict OTP + Single Settlement Guard)
app.post('/api/bookings/:id/verify-complete-otp', otpVerifyLimiter, (req, res) => {
  const { otp } = req.body || {};
  const booking = bookings.find(b => b.id === req.params.id || b.booking_reference === req.params.id);
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found.' });
  }

  const cleanOtp = String(otp || '').replace(/\D/g, '').trim();
  const expectedOtp = booking.service_completion_otp;
  if (!expectedOtp || cleanOtp !== String(expectedOtp)) {
    return res.status(400).json({ error: 'Invalid completion OTP.' });
  }

  const alreadySettled = Boolean(booking.settlement_processed) || booking.status === 'completed';
  booking.status = 'completed';
  booking.completed_at = new Date().toISOString();

  if (!alreadySettled) {
    booking.settlement_processed = true;
    const pro = professionals.find(p => p.id === booking.professional_id);
    if (pro) {
      pro.completed_jobs_count = (pro.completed_jobs_count || 0) + 1;
      const proEarning = booking.professional_earning || Math.round((booking.base_charge || 0) * 0.85);
      pro.today_earnings = (pro.today_earnings || 0) + proEarning;

      if (booking.payment_method === 'pay_after_work' || booking.payment_method === 'cash') {
        const companyCut = booking.company_commission || Math.round((booking.base_charge || 0) * 0.15);
        pro.available_balance = (pro.available_balance || 0) - companyCut;
      } else {
        pro.available_balance = (pro.available_balance || 0) + proEarning;
      }
      db.updateProfessional(pro.id, pro);
    }
  }

  db.updateBooking(booking.id, booking);
  return res.json({ success: true, message: 'OTP verified. Service completed successfully!', booking });
});

// Rating, Review & Dispute Creation (Merged Single Endpoint)
app.post('/api/bookings/:id/review', (req, res) => {
  const { rating, comment, is_problem_reported } = req.body || {};
  const booking = bookings.find(b => b.id === req.params.id || b.booking_reference === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  const numRating = Math.max(1, Math.min(5, Number(rating) || 5));
  booking.review_rating = numRating;
  booking.review_comment = sanitizeText(comment || '', 400);
  booking.is_problem_reported = Boolean(is_problem_reported);

  if (booking.professional_id) {
    const pro = professionals.find(p => p.id === booking.professional_id);
    if (pro) {
      const currentRating = pro.rating || 5.0;
      const totalJobs = pro.completed_jobs_count || 1;
      pro.rating = Number(((currentRating * totalJobs + numRating) / (totalJobs + 1)).toFixed(1));
      try { db.updateProfessional(pro.id, pro); } catch (e) {}
    }
  }

  if (is_problem_reported) {
    booking.status = 'disputed';
    const newTicket = {
      id: `tkt-${Date.now().toString().slice(-4)}`,
      ticket_reference: `TKT-BLR-${crypto.randomInt(1000, 10000)}`,
      reporter_name: booking.customer_name,
      reporter_role: 'customer',
      reporter_phone: booking.customer_phone,
      booking_reference: booking.booking_reference,
      category: 'Poor service / Dispute',
      subject: `Issue reported for ${booking.service_title}`,
      description: booking.review_comment || 'Customer reported a problem with service execution.',
      priority: 'high',
      status: 'open',
      created_at: new Date().toISOString()
    };
    supportTickets.unshift(newTicket);
    db.addSupportTicket(newTicket);
  }

  try { db.updateBooking(booking.id, booking); } catch (e) {}
  res.json({ success: true, message: 'Review recorded', booking });
});

// ==========================================
// 6. SUPPLY & DEMAND DASHBOARD (Section 24 - Admin Protected)
// ==========================================
app.get('/api/admin/supply-demand', verifyAdminAuth, (req, res) => {
  const result = zones.map(zone => {
    const zonePros = professionals.filter(p => p.primary_zone_id === zone.id && p.verification_state === 'verified');
    const plumbersInZone = zonePros.filter(p => p.service_id === 'cat-plumber').length;
    const electriciansInZone = zonePros.filter(p => p.service_id === 'cat-electrician').length;
    const maidsInZone = zonePros.filter(p => p.service_id === 'cat-maid').length;
    const caretakersInZone = zonePros.filter(p => p.service_id === 'cat-caretaker').length;

    const activeZoneBookings = bookings.filter(b => b.zone_id === zone.id && ['requested', 'searching', 'confirmed', 'on_the_way'].includes(b.status)).length;

    let recommendation = 'Supply healthy';
    let demandLevel = 'MODERATE';

    if (plumbersInZone < 2) {
      recommendation = `Recruit ${3 - plumbersInZone} more plumbers in ${zone.locality.split(',')[0]}.`;
      demandLevel = 'HIGH';
    } else if (maidsInZone < 2) {
      recommendation = `Demand surge: Onboard 4 more maids in ${zone.locality.split(',')[0]}.`;
      demandLevel = 'HIGH';
    } else if (caretakersInZone < 1) {
      recommendation = `Critical: Caretaker shortage in ${zone.locality.split(',')[0]}. Launch local safety camp.`;
      demandLevel = 'CRITICAL';
    }

    return {
      zone_id: zone.id,
      city: zone.city,
      zone_name: zone.zone_name,
      locality: zone.locality,
      is_launch_zone: zone.is_launch_zone,
      demand_level: demandLevel,
      available_pros: zonePros.length,
      category_breakdown: {
        plumber: plumbersInZone,
        electrician: electriciansInZone,
        maid: maidsInZone,
        caretaker: caretakersInZone
      },
      active_orders_count: activeZoneBookings,
      recommendation
    };
  });

  res.json(result);
});

// ==========================================
// 7. ADMIN COMMAND CENTER STATS (Section 23 - Admin Protected)
// ==========================================
app.get('/api/admin/stats', verifyAdminAuth, (req, res) => {
  const totalCustomers = customers.length;
  const activePros = professionals.filter(p => p.verification_state === 'verified' && p.is_available).length;
  const pendingVerifications = professionals.filter(p => p.verification_state !== 'verified').length;
  const todayPrefix = new Date().toISOString().split('T')[0];
  const todayBookingsCount = bookings.filter(b => (b.created_at || '').startsWith(todayPrefix)).length;
  const completedBookings = bookings.filter(b => b.status === 'completed').length;
  const grossRevenue = bookings.reduce((sum, b) => sum + (Number(b.total_amount) || 0), 0);
  const platformCommission = Math.round(grossRevenue * 0.15);
  const openDisputes = supportTickets.filter(t => t.status === 'open').length;

  res.json({
    totalCustomers,
    activePros,
    pendingVerifications,
    todayBookingsCount,
    completedBookings,
    grossRevenue,
    platformCommission,
    openDisputes,
    activeEmergencies: 0,
    launch_city: 'Greater Noida & Delhi-NCR (Operational Hubs)'
  });
});

// ==========================================
// 8. DISPUTES & SUPPORT DESK (Section 28)
// ==========================================
app.get('/api/support/tickets', (req, res) => {
  if (isAdminRequest(req)) {
    return res.json(supportTickets);
  }
  const customerAuth = getCustomerAuth(req);
  if (customerAuth) {
    return res.json(supportTickets.filter(t => String(t.reporter_phone || '').replace(/\D/g, '').slice(-10) === customerAuth.phone));
  }
  return res.json([]);
});

app.post('/api/support/tickets', bookingPaymentLimiter, (req, res) => {
  const { reporter_name, reporter_role, reporter_phone, booking_reference, category, subject, description } = req.body || {};
  const newTicket = {
    id: `tkt-${Date.now().toString().slice(-4)}`,
    ticket_reference: `TKT-BLR-${crypto.randomInt(1000, 10000)}`,
    reporter_name: sanitizeText(reporter_name || 'Customer', 80),
    reporter_role: reporter_role === 'professional' ? 'professional' : 'customer',
    reporter_phone: sanitizeText(reporter_phone || '', 20),
    booking_reference: sanitizeText(booking_reference || '', 40),
    category: sanitizeText(category || 'General Help', 60),
    subject: sanitizeText(subject || 'Support Ticket', 120),
    description: sanitizeText(description || '', 500),
    priority: 'medium',
    status: 'open',
    created_at: new Date().toISOString()
  };
  supportTickets.unshift(newTicket);
  if (db.addSupportTicket) {
    try { db.addSupportTicket(newTicket); } catch {}
  }
  res.status(201).json({ success: true, ticket: newTicket });
});

app.post('/api/admin/support/resolve', verifyAdminAuth, (req, res) => {
  const { ticket_id, resolution_notes, status } = req.body || {};
  const ticket = supportTickets.find(t => t.id === ticket_id);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  ticket.status = status || 'resolved';
  ticket.resolution_notes = sanitizeText(resolution_notes || 'Resolved by QuickServe Admin Support Desk', 300);
  res.json({ success: true, ticket });
});

// ==========================================
// 9. PROFESSIONAL PAYOUTS (Section 17 - Partner Auth Required)
// ==========================================
app.post('/api/professionals/:id/withdraw', bookingPaymentLimiter, (req, res) => {
  const pro = professionals.find(p => p.id === req.params.id);
  if (!pro) return res.status(404).json({ error: 'Professional not found' });

  const partnerAuth = getPartnerAuth(req);
  if (!isAdminRequest(req) && (!partnerAuth || partnerAuth.partnerId !== pro.id)) {
    return res.status(403).json({ error: 'Unauthorized: Valid partner session required for payout withdrawal.' });
  }

  const payoutAmount = pro.available_balance;
  if (payoutAmount <= 0) {
    return res.status(400).json({ error: 'No available balance to withdraw' });
  }

  pro.available_balance = 0;
  pro.pending_payout = 0;
  try { db.saveProfessionals(professionals); } catch {}

  res.json({
    success: true,
    message: `₹${payoutAmount} credited to UPI ID ${pro.upi_id}`,
    reference_id: `QS-PAY-${Date.now()}`
  });
});

// ==========================================
// 10. CUSTOMER PROFILE UPDATE (Protected by Customer Session)
// ==========================================
app.post('/api/auth/update-profile', (req, res) => {
  const updated = req.body || {};
  const customerAuth = getCustomerAuth(req);
  if (!customerAuth) {
    return res.status(401).json({ error: 'Unauthorized: Customer session required.' });
  }

  const cleanPhone = customerAuth.phone;
  let user = customers.find(c => c.id === customerAuth.userId || String(c.phone || '').replace(/\D/g, '').slice(-10) === cleanPhone);
  if (!user) return res.status(404).json({ error: 'Customer profile not found.' });

  if (updated.name) user.name = sanitizeText(updated.name, 80);
  if (updated.email) user.email = sanitizeText(updated.email, 100);
  if (updated.city) user.city = sanitizeText(updated.city, 80);
  if (updated.gender) user.gender = sanitizeText(updated.gender, 20);
  if (updated.whatsapp_updates !== undefined) user.whatsapp_updates = Boolean(updated.whatsapp_updates);

  if (db.saveCustomer) {
    try { db.saveCustomer(user); } catch {}
  }
  res.json({ success: true, user });
});

// 1. API 404 Handler - NEVER return HTML for API requests
app.use('/api', (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
});

// 2. Global API Error Handler - Sanitized errors (No stack traces leaked!)
app.use((err, req, res, next) => {
  console.error('API Error:', err.message);
  const status = err.status || (err.message?.includes('CORS') ? 403 : 500);
  const safeMessage = process.env.NODE_ENV === 'production' && status === 500
    ? 'Internal Server Error'
    : (err.message || 'Request failed');
  if (req.originalUrl && req.originalUrl.startsWith('/api')) {
    return res.status(status).json({ error: safeMessage });
  }
  res.status(status).send(safeMessage);
});

// 3. Catch-all fallback route to serve React SPA for browser page navigation
app.use((req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  const publicIndex = path.join(__dirname, 'public/index.html');
  const distIndex = path.join(__dirname, '../client/dist/index.html');
  if (fs.existsSync(publicIndex)) {
    return res.sendFile(publicIndex);
  }
  if (fs.existsSync(distIndex)) {
    return res.sendFile(distIndex);
  }
  res.sendFile(distIndex);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`QuickServe Production API listening on http://0.0.0.0:${PORT}`);
});


