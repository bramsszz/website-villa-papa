/* =========================================================================
   VILLA TALENTA — SERVER (Node.js, tanpa dependensi eksternal)
   - Menyajikan website publik + dashboard admin
   - API konfigurasi, pencatatan calon tamu WA (leads & klik), manajer media,
     serta ekspor/impor backup satu klik
   - Keamanan: scrypt, sesi HttpOnly, CSRF token, cek Origin, rate-limit login,
     lockout, validasi/sanitasi skema, validasi upload (magic bytes), CSP, dll.
   Jalankan:  node server.js
   ========================================================================= */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const UP_DIR = path.join(ROOT, 'assets', 'uploads');
const SITE_FILE = path.join(DATA_DIR, 'site.json');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');
const LEADS_FILE = path.join(DATA_DIR, 'leads.json');
const IS_PROD = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;
// Aman secara default: hanya mendengarkan loopback. Di Docker set HOST=0.0.0.0 (jaringan internal container).
const HOST = process.env.HOST || '127.0.0.1';
// Jumlah reverse-proxy tepercaya di depan aplikasi (0 = langsung ke internet / tanpa proxy).
// Contoh: Cloudflare Tunnel atau Caddy saja = 1. Cloudflare -> Caddy -> app = 2.
const PROXY_HOPS = Math.max(0, parseInt(process.env.TRUST_PROXY_HOPS || (process.env.TRUST_PROXY === '1' ? '1' : '0'), 10) || 0);
const TRUST_PROXY = PROXY_HOPS > 0;
const SECURE_COOKIE = process.env.COOKIE_SECURE === '1' || IS_PROD;
// Daftar domain yang diizinkan (anti Host-header attack). Contoh: villatalenta.co.id,www.villatalenta.co.id
const ALLOWED_HOSTS = new Set(String(process.env.ALLOWED_HOSTS || '').split(',').map((h) => h.trim().toLowerCase()).filter(Boolean));
const MAX_UPLOAD_FILES = Number(process.env.MAX_UPLOAD_FILES) || 300;
const MIN_PASSWORD_LEN = 12;

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UP_DIR, { recursive: true });

/* ------------------------------ DEFAULT DATA ------------------------------ */
function loadDefaults() {
  const sb = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/js/data.js'), 'utf8'), sb, { timeout: 1000 });
  return JSON.parse(JSON.stringify(sb.window.VILLA_CONFIG));
}
const DEFAULTS = loadDefaults();

/* ------------------------------- SANITASI -------------------------------- */
const URLKEY = /image|cover|gallery|url|maps/i;
const HEX = /^#[0-9a-f]{6}$/i;
const FONTS_SERIF = ['Playfair Display', 'Cormorant Garamond', 'Lora', 'Libre Baskerville'];
const FONTS_SANS = ['Plus Jakarta Sans', 'Inter', 'DM Sans', 'Poppins'];
const SECTION_IDS = ['hero', 'villa', 'keunggulan', 'ulasan', 'faq', 'lokasi'];

function cleanStr(s, max = 200) {
  return String(s ?? '').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, max);
}
function safeUrl(s) {
  s = s.trim();
  if (/^https?:\/\//i.test(s)) {
    try { const u = new URL(s); return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : null; } catch { return null; }
  }
  if (/^assets\/[A-Za-z0-9_\-./]+$/.test(s) && !s.includes('..')) return s;
  return null;
}
function clean(tpl, val, urlCtx, key) {
  if (Array.isArray(tpl)) {
    if (!Array.isArray(val)) return tpl;
    if (key === 'villas') {
      return tpl.map((t, i) => {
        const v = val[i] && typeof val[i] === 'object' ? val[i] : {};
        const o = clean(t, v, false, 'villa');
        o.id = t.id;
        o.mapsKey = t.mapsKey;
        return o;
      });
    }
    if (key === 'social') {
      return tpl.map((t, i) => {
        const o = clean(t, val[i] && typeof val[i] === 'object' ? val[i] : {}, false, 'social');
        o.name = t.name;
        o.icon = t.icon;
        return o;
      });
    }
    if (key === 'facts') {
      return tpl.map((t, i) => clean(t, val[i] && typeof val[i] === 'object' ? val[i] : {}, false, 'fact'));
    }
    const el = tpl[0];
    const maxItems = key === 'items' ? 20 : 30;
    const out = val.slice(0, maxItems).map((v) => clean(el, v, urlCtx, key));
    const filtered = typeof el === 'string' ? out.filter(Boolean) : out;
    // Izinkan array testimoni / faq kosong jika admin memang menghapus semua, selain itu pakai fallback
    if (!filtered.length && (key === 'items')) return [];
    return filtered.length ? filtered : tpl;
  }
  if (tpl && typeof tpl === 'object') {
    const out = {};
    for (const k of Object.keys(tpl)) {
      out[k] = clean(tpl[k], val && typeof val === 'object' ? val[k] : undefined, urlCtx || URLKEY.test(k), k);
    }
    return out;
  }
  if (typeof tpl === 'string') {
    if (typeof val !== 'string') return tpl;
    if (urlCtx) {
      const s = cleanStr(val, 2000);
      if (s === '') return tpl;
      return safeUrl(s) || tpl;
    }
    if (key === 'whatsapp') { const d = val.replace(/\D/g, ''); return /^\d{8,16}$/.test(d) ? d : tpl; }
    if (key === 'icon') return /^[a-z]{2,20}$/.test(val) ? val : 'link';
    if (key === 'email') return /^[^\s@<>"']{1,64}@[^\s@<>"']{1,200}$/.test(val) ? val : tpl;
    const longKey = /summary|subheadline|lead|text|quote|a|q/i.test(key);
    return cleanStr(val, longKey ? 700 : 220);
  }
  if (typeof tpl === 'number') {
    const n = Number(val);
    return Number.isFinite(n) ? Math.max(0, Math.min(1000, Math.round(n))) : tpl;
  }
  if (typeof tpl === 'boolean') return typeof val === 'boolean' ? val : tpl;
  return tpl;
}
function cleanAppearance(v, d) {
  v = v && typeof v === 'object' ? v : {};
  const out = {};
  out.preset = cleanStr(v.preset || d.preset, 20).replace(/[^a-z]/g, '') || 'classic';
  out.colors = {};
  for (const k of Object.keys(d.colors)) {
    const c = v.colors && v.colors[k];
    out.colors[k] = typeof c === 'string' && HEX.test(c) ? c.toLowerCase() : d.colors[k];
  }
  out.fontSerif = FONTS_SERIF.includes(v.fontSerif) ? v.fontSerif : d.fontSerif;
  out.fontSans = FONTS_SANS.includes(v.fontSans) ? v.fontSans : d.fontSans;
  out.buttonStyle = ['solid', 'glass'].includes(v.buttonStyle) ? v.buttonStyle : d.buttonStyle;
  out.radius = ['soft', 'sharp', 'round'].includes(v.radius) ? v.radius : d.radius;
  out.heroAlign = ['left', 'center'].includes(v.heroAlign) ? v.heroAlign : d.heroAlign;
  out.catalogColumns = [1, 2].includes(Number(v.catalogColumns)) ? Number(v.catalogColumns) : d.catalogColumns;
  const ov = Number(v.heroOverlay);
  out.heroOverlay = Number.isFinite(ov) ? Math.max(0.3, Math.min(1.6, ov)) : d.heroOverlay;
  const seen = new Set(); const secs = [];
  (Array.isArray(v.sections) ? v.sections : []).forEach((s) => {
    if (s && SECTION_IDS.includes(s.id) && !seen.has(s.id)) {
      seen.add(s.id); secs.push({ id: s.id, visible: s.id === 'hero' ? true : s.visible !== false });
    }
  });
  d.sections.forEach((s) => { if (!seen.has(s.id)) secs.push({ id: s.id, visible: true }); });
  out.sections = secs;
  return out;
}
function sanitizeConfig(input) {
  input = input && typeof input === 'object' ? input : {};
  const def = JSON.parse(JSON.stringify(DEFAULTS));
  const { appearance: dApp, ...dRest } = def;
  const { appearance: iApp, ...iRest } = input;
  const out = clean(dRest, iRest, false, '');
  out.appearance = cleanAppearance(iApp, dApp);
  return out;
}

/* --------------------------- PENYIMPANAN KONFIG --------------------------- */
function atomicWrite(file, content, mode) {
  const tmp = file + '.' + crypto.randomBytes(4).toString('hex') + '.tmp';
  fs.writeFileSync(tmp, content, { mode: mode || 0o644 });
  fs.renameSync(tmp, file);
}
function readSite() {
  try { return sanitizeConfig(JSON.parse(fs.readFileSync(SITE_FILE, 'utf8'))); } catch { return sanitizeConfig({}); }
}
function writeSite(cfg) {
  if (fs.existsSync(SITE_FILE)) { try { fs.copyFileSync(SITE_FILE, SITE_FILE + '.bak'); } catch {} }
  atomicWrite(SITE_FILE, JSON.stringify(cfg, null, 2));
}

/* --------------------- REKAP PESANAN WA & STATISTIK ---------------------- */
function defaultLeadsData() {
  return {
    clicks: { general: 0, promo: 0, 'villa-1': 0, 'villa-2': 0, 'villa-3': 0, 'villa-4': 0, form: 0 },
    items: [],
  };
}
function readLeads() {
  try {
    const raw = JSON.parse(fs.readFileSync(LEADS_FILE, 'utf8'));
    const base = defaultLeadsData();
    if (raw && typeof raw.clicks === 'object') {
      for (const k of Object.keys(base.clicks)) {
        const n = Number(raw.clicks[k]);
        base.clicks[k] = Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
      }
    }
    if (raw && Array.isArray(raw.items)) base.items = raw.items.slice(0, 500);
    return base;
  } catch {
    return defaultLeadsData();
  }
}
function writeLeads(data) {
  atomicWrite(LEADS_FILE, JSON.stringify(data, null, 2), 0o600);
}

/* ------------------------------ AKUN ADMIN -------------------------------- */
let admin;
const hashPw = (pw, salt) => crypto.scryptSync(String(pw).slice(0, 200), salt, 64, { N: 16384, r: 8, p: 1 });
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
function initAdmin() {
  if (fs.existsSync(ADMIN_FILE)) { admin = JSON.parse(fs.readFileSync(ADMIN_FILE, 'utf8')); return; }
  const user = process.env.ADMIN_USER || 'admin';
  let pw = process.env.ADMIN_PASSWORD; let generated = false;
  if (pw && pw.length < MIN_PASSWORD_LEN) {
    console.warn(`[SECURITY] ADMIN_PASSWORD terlalu pendek (minimal ${MIN_PASSWORD_LEN} karakter) — diabaikan, password acak dibuat.`);
    pw = '';
  }
  if (!pw) { pw = crypto.randomBytes(18).toString('base64url'); generated = true; }
  const salt = crypto.randomBytes(16);
  admin = { user, salt: salt.toString('hex'), hash: hashPw(pw, salt).toString('hex') };
  atomicWrite(ADMIN_FILE, JSON.stringify(admin), 0o600);
  if (generated) {
    console.log('\n==================== AKUN ADMIN (tampil sekali) ====================');
    console.log('  Username : ' + user + '\n  Password : ' + pw);
    console.log('  Segera login di /admin lalu ganti password Anda.');
    console.log('====================================================================\n');
  }
}
function checkCreds(user, pw) {
  const h = hashPw(pw, Buffer.from(admin.salt, 'hex'));
  const okPw = crypto.timingSafeEqual(h, Buffer.from(admin.hash, 'hex'));
  const okUser = crypto.timingSafeEqual(sha(user), sha(admin.user));
  return okPw && okUser;
}
function setPassword(pw) {
  const salt = crypto.randomBytes(16);
  admin.salt = salt.toString('hex'); admin.hash = hashPw(pw, salt).toString('hex');
  atomicWrite(ADMIN_FILE, JSON.stringify(admin), 0o600);
}

/* -------------------------------- SESI ----------------------------------- */
const sessions = new Map();
const IDLE_MS = 2 * 3600e3, ABS_MS = 8 * 3600e3;
function parseCookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach((p) => {
    const i = p.indexOf('='); if (i > 0) out[p.slice(0, i).trim()] = p.slice(i + 1).trim();
  });
  return out;
}
function getSession(req) {
  const id = parseCookies(req)[sidName(req)];
  if (!id || !/^[a-f0-9]{64}$/.test(id)) return null;
  const s = sessions.get(id); if (!s) return null;
  const now = Date.now();
  if (now - s.last > IDLE_MS || now - s.created > ABS_MS) { sessions.delete(id); return null; }
  s.last = now; s.id = id; return s;
}
setInterval(() => {
  const now = Date.now();
  for (const [id, s] of sessions) if (now - s.last > IDLE_MS || now - s.created > ABS_MS) sessions.delete(id);
  for (const [ip, f] of fails) if (f.until < now && now - f.t > 3600e3) fails.delete(ip);
  for (const [ip, r] of rate) if (now - r.t > 60e3) rate.delete(ip);
  for (const [ip, r] of leadRate) if (now - r.t > 60e3) leadRate.delete(ip);
  for (const [ip, r] of loginRate) if (now - r.t > 60e3) loginRate.delete(ip);
}, 60e3).unref();

/* ---------------------------- RATE LIMITING ------------------------------ */
const fails = new Map(); const rate = new Map(); const leadRate = new Map(); const loginRate = new Map();
let globalFail = { n: 0, t: 0 };
// IP klien dihitung dari KANAN daftar X-Forwarded-For sesuai jumlah proxy tepercaya,
// sehingga entri palsu yang disisipkan penyerang di sisi kiri diabaikan.
const clientIp = (req) => {
  if (TRUST_PROXY && req.headers['x-forwarded-for']) {
    const parts = String(req.headers['x-forwarded-for']).split(',').map((p) => p.trim()).filter(Boolean);
    const ip = parts[Math.max(0, parts.length - PROXY_HOPS)];
    if (ip && /^[0-9a-fA-F:.]{3,45}$/.test(ip)) return ip;
  }
  return req.socket.remoteAddress || 'unknown';
};
function audit(event, req, extra) {
  // Format satu baris agar mudah dibaca fail2ban / CrowdSec / journalctl
  console.log(`[SECURITY] ${new Date().toISOString()} event=${event} ip=${clientIp(req)}${extra ? ' ' + extra : ''}`);
}
function lockedFor(ip) { const f = fails.get(ip); return f && f.until > Date.now() ? Math.ceil((f.until - Date.now()) / 1000) : 0; }
function recordFail(ip) {
  const f = fails.get(ip) || { n: 0, until: 0, t: 0 };
  f.n++; f.t = Date.now();
  if (f.n >= 5) { f.until = Date.now() + 15 * 60e3; f.n = 0; }
  fails.set(ip, f);
}
function overBucket(map, ip, max) {
  const now = Date.now(); let r = map.get(ip);
  if (!r || now - r.t > 60e3) r = { n: 0, t: now };
  r.n++; map.set(ip, r); return r.n > max;
}

/* ------------------------------ HTTP HELPERS ----------------------------- */
const isSecure = (req) => SECURE_COOKIE || req.socket.encrypted || (TRUST_PROXY && req.headers['x-forwarded-proto'] === 'https');
function secHeaders(req, res) {
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; style-src-attr 'unsafe-inline'; font-src https://fonts.gstatic.com; " +
    "img-src 'self' data: https:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  if (isSecure(req)) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Server', 'villa');
}
function send(res, status, obj, headers) {
  const body = JSON.stringify(obj);
  res.writeHead(status, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, headers));
  res.end(body);
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0, tooBig = false; const chunks = [];
    req.on('data', (c) => { if (tooBig) return; size += c.length; if (size > limit) { tooBig = true; reject(Object.assign(new Error('Terlalu besar'), { status: 413 })); return; } chunks.push(c); });
    req.on('end', () => { if (!tooBig) resolve(Buffer.concat(chunks)); });
    req.on('error', reject);
  });
}
async function readJson(req, limit) {
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) throw Object.assign(new Error('Content-Type harus JSON'), { status: 415 });
  try { return JSON.parse((await readBody(req, limit)).toString('utf8')); }
  catch (e) { throw e.status ? e : Object.assign(new Error('JSON tidak valid'), { status: 400 }); }
}
const sameOrigin = (req) => {
  try {
    const oHost = new URL(req.headers.origin).host;
    const fHost = TRUST_PROXY ? String(req.headers['x-forwarded-host'] || '').split(',')[0].trim() : '';
    return oHost === req.headers.host || (Boolean(fHost) && oHost === fHost);
  } catch { return false; }
};
function requireAuth(req, res) {
  const s = getSession(req);
  if (!s) { send(res, 401, { error: 'Sesi login berakhir, silakan masuk kembali.' }); return null; }
  if (req.method !== 'GET') {
    const t = String(req.headers['x-csrf-token'] || '');
    const ok = t.length === s.csrf.length && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(s.csrf));
    if (!sameOrigin(req) || !ok) { audit('csrf_rejected', req, `path=${req.url}`); send(res, 403, { error: 'Permintaan ditolak (CSRF/Origin tidak cocok).' }); return null; }
  }
  return s;
}
// Di HTTPS memakai prefix __Host- (wajib Secure, Path=/, tanpa Domain) sehingga cookie tidak bisa ditimpa subdomain.
const sidName = (req) => (isSecure(req) ? '__Host-vt_sid' : 'vt_sid');
const cookie = (req, id, maxAge) =>
  `${sidName(req)}=${id}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}` + (isSecure(req) ? '; Secure' : '');

/* ------------------------------ MEDIA HELPER ----------------------------- */
function collectUsedImages(cfg) {
  const used = new Set();
  const add = (u) => { if (typeof u === 'string' && u.startsWith('assets/uploads/')) used.add(u); };
  add(cfg.hero && cfg.hero.image);
  add(cfg.bookingImage);
  (cfg.villas || []).forEach((v) => {
    add(v.cover);
    (v.gallery || []).forEach(add);
  });
  return used;
}

/* --------------------------------- API ----------------------------------- */
const IMG_TYPES = {
  'image/jpeg': { ext: 'jpg', ok: (b) => b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF },
  'image/png': { ext: 'png', ok: (b) => b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])) },
  'image/webp': { ext: 'webp', ok: (b) => b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' },
};

async function handleApi(req, res, pathname) {
  const ip = clientIp(req);
  if (overBucket(rate, ip, 260)) return send(res, 429, { error: 'Terlalu banyak permintaan' });

  // Konfigurasi publik
  if (pathname === '/api/config' && req.method === 'GET') return send(res, 200, readSite(), { 'Cache-Control': 'no-cache' });

  // Pencatatan klik WA & form pemesanan dari pengunjung
  if (pathname === '/api/inquiry' && req.method === 'POST') {
    if (!sameOrigin(req)) return send(res, 403, { error: 'Origin tidak valid' });
    if (overBucket(leadRate, ip, 25)) return send(res, 429, { error: 'Terlalu sering' });
    const b = await readJson(req, 8192);
    const leads = readLeads();
    const target = cleanStr(b.target || 'general', 20);
    if (Object.prototype.hasOwnProperty.call(leads.clicks, target)) {
      leads.clicks[target] += 1;
    } else {
      leads.clicks.general += 1;
    }
    if (b.type === 'form') {
      leads.clicks.form += 1;
      const entry = {
        id: crypto.randomBytes(6).toString('hex'),
        createdAt: new Date().toISOString(),
        villa: cleanStr(b.villa, 80),
        villaId: cleanStr(b.villaId, 30),
        name: cleanStr(b.name, 80),
        checkin: /^\d{4}-\d{2}-\d{2}$/.test(String(b.checkin || '')) ? String(b.checkin) : '',
        checkout: /^\d{4}-\d{2}-\d{2}$/.test(String(b.checkout || '')) ? String(b.checkout) : '',
        nights: Math.max(1, Math.min(90, Number(b.nights) || 1)),
        guests: Math.max(1, Math.min(300, Number(b.guests) || 1)),
        purpose: cleanStr(b.purpose, 60),
        status: 'baru', // baru | dihubungi | deal | batal
        note: '',
      };
      if (entry.name) {
        leads.items.unshift(entry);
        leads.items = leads.items.slice(0, 500);
      }
    }
    writeLeads(leads);
    return send(res, 200, { ok: true });
  }

  // Cek sesi & heartbeat koneksi admin
  if (pathname === '/api/session' && req.method === 'GET') {
    const s = getSession(req);
    return send(res, 200, s ? { authenticated: true, csrf: s.csrf, user: admin.user } : { authenticated: false });
  }

  if (pathname === '/api/login' && req.method === 'POST') {
    if (!sameOrigin(req)) return send(res, 403, { error: 'Origin tidak valid' });
    // Batas khusus login (melindungi CPU dari hashing scrypt berulang) + kunci per-IP
    if (overBucket(loginRate, ip, 8)) return send(res, 429, { error: 'Terlalu banyak percobaan login. Tunggu sebentar.' });
    // Batas global lintas-IP: menahan serangan terdistribusi / IP palsu. >150 kegagalan dalam 10 menit
    // = semua login ditahan sampai jendela waktu habis (password kuat 12+ karakter tidak bisa ditebak dalam batas ini).
    if (Date.now() - globalFail.t <= 10 * 60e3 && globalFail.n > 150) {
      audit('login_global_throttle', req);
      return send(res, 429, { error: 'Login sementara dibatasi karena aktivitas mencurigakan. Coba lagi beberapa menit lagi.' });
    }
    const wait = lockedFor(ip);
    if (wait) { audit('login_locked', req); return send(res, 429, { error: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(wait / 60)} menit.` }); }
    const b = await readJson(req, 4096);
    const ok = checkCreds(String(b.username || '').slice(0, 100), String(b.password || ''));
    if (!ok) {
      recordFail(ip);
      // Perlambat global bila ada serangan terdistribusi (banyak IP berbeda)
      const now = Date.now();
      globalFail = (now - globalFail.t > 10 * 60e3) ? { n: 1, t: now } : { n: globalFail.n + 1, t: globalFail.t };
      const extra = globalFail.n > 30 ? 2500 : 0;
      audit('login_failed', req, `user=${JSON.stringify(cleanStr(b.username, 40))}`);
      await new Promise((r) => setTimeout(r, 600 + Math.random() * 400 + extra));
      return send(res, 401, { error: 'Username atau password salah' });
    }
    fails.delete(ip);
    audit('login_ok', req);
    const id = crypto.randomBytes(32).toString('hex');
    const s = { csrf: crypto.randomBytes(24).toString('hex'), created: Date.now(), last: Date.now() };
    if (sessions.size >= 20) sessions.delete(sessions.keys().next().value); // batasi jumlah sesi aktif
    sessions.set(id, s);
    return send(res, 200, { ok: true, csrf: s.csrf, user: admin.user }, { 'Set-Cookie': cookie(req, id, ABS_MS / 1000) });
  }

  if (pathname === '/api/logout' && req.method === 'POST') {
    const s = requireAuth(req, res); if (!s) return;
    sessions.delete(s.id);
    return send(res, 200, { ok: true }, { 'Set-Cookie': cookie(req, '', 0) });
  }

  // Simpan & reset konfigurasi
  if (pathname === '/api/admin/config' && req.method === 'PUT') {
    const s = requireAuth(req, res); if (!s) return;
    const cfg = sanitizeConfig(await readJson(req, 400 * 1024));
    writeSite(cfg);
    return send(res, 200, { ok: true, config: cfg });
  }

  if (pathname === '/api/admin/reset' && req.method === 'POST') {
    const s = requireAuth(req, res); if (!s) return;
    const cfg = sanitizeConfig({}); writeSite(cfg);
    return send(res, 200, { ok: true, config: cfg });
  }

  // Statistik & Rekap Calon Tamu (Leads)
  if (pathname === '/api/admin/stats' && req.method === 'GET') {
    const s = requireAuth(req, res); if (!s) return;
    return send(res, 200, readLeads());
  }

  if (pathname === '/api/admin/leads' && req.method === 'PATCH') {
    const s = requireAuth(req, res); if (!s) return;
    const b = await readJson(req, 16 * 1024);
    const leads = readLeads();
    if (b.action === 'clear_all') {
      leads.items = [];
    } else if (b.action === 'reset_clicks') {
      leads.clicks = defaultLeadsData().clicks;
    } else if (b.action === 'delete' && b.id) {
      leads.items = leads.items.filter((x) => x.id !== b.id);
    } else if (b.action === 'update' && b.id) {
      const it = leads.items.find((x) => x.id === b.id);
      if (it) {
        if (['baru', 'dihubungi', 'deal', 'batal'].includes(b.status)) it.status = b.status;
        if (typeof b.note === 'string') it.note = cleanStr(b.note, 240);
      }
    }
    writeLeads(leads);
    return send(res, 200, { ok: true, leads });
  }

  // Manajer Media Foto Unggahan
  if (pathname === '/api/admin/media' && req.method === 'GET') {
    const s = requireAuth(req, res); if (!s) return;
    const used = collectUsedImages(readSite());
    const files = fs.readdirSync(UP_DIR)
      .filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f) && !f.startsWith('.'))
      .map((name) => {
        const st = fs.statSync(path.join(UP_DIR, name));
        const url = 'assets/uploads/' + name;
        return { name, url, size: st.size, mtime: st.mtimeMs, inUse: used.has(url) };
      })
      .sort((a, b) => b.mtime - a.mtime);
    return send(res, 200, { files });
  }

  if (pathname === '/api/admin/media' && req.method === 'DELETE') {
    const s = requireAuth(req, res); if (!s) return;
    const b = await readJson(req, 4096);
    const name = String(b.name || '');
    if (!/^[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(name) || name.includes('..')) {
      return send(res, 400, { error: 'Nama file tidak valid' });
    }
    const target = path.join(UP_DIR, name);
    if (!target.startsWith(UP_DIR + path.sep) || !fs.existsSync(target)) {
      return send(res, 404, { error: 'File tidak ditemukan' });
    }
    fs.unlinkSync(target);
    return send(res, 200, { ok: true });
  }

  // Backup & Restore JSON Sekali Klik
  if (pathname === '/api/admin/backup' && req.method === 'GET') {
    const s = requireAuth(req, res); if (!s) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 2,
      config: readSite(),
      leads: readLeads(),
    };
    const stamp = new Date().toISOString().slice(0, 10);
    return send(res, 200, payload, {
      'Content-Disposition': `attachment; filename="villa-talenta-backup-${stamp}.json"`,
    });
  }

  if (pathname === '/api/admin/restore' && req.method === 'POST') {
    const s = requireAuth(req, res); if (!s) return;
    const b = await readJson(req, 600 * 1024);
    const rawCfg = b && b.config && typeof b.config === 'object' ? b.config : b;
    if (!rawCfg || !Array.isArray(rawCfg.villas)) {
      return send(res, 400, { error: 'Format file backup tidak dikenali' });
    }
    const cfg = sanitizeConfig(rawCfg);
    writeSite(cfg);
    audit('backup_restored', req);
    return send(res, 200, { ok: true, config: cfg });
  }

  // Ganti password
  if (pathname === '/api/admin/password' && req.method === 'POST') {
    const s = requireAuth(req, res); if (!s) return;
    const b = await readJson(req, 4096);
    if (!checkCreds(admin.user, String(b.current || ''))) return send(res, 400, { error: 'Password saat ini salah' });
    const n = String(b.next || '');
    if (n.length < MIN_PASSWORD_LEN || n.length > 128 || !/[a-z]/.test(n) || !/[A-Z]/.test(n) || !/\d/.test(n)) {
      return send(res, 400, { error: `Password baru minimal ${MIN_PASSWORD_LEN} karakter dan mengandung huruf besar, huruf kecil, serta angka` });
    }
    if (n.toLowerCase().includes(String(admin.user).toLowerCase())) return send(res, 400, { error: 'Password tidak boleh mengandung username' });
    setPassword(n);
    audit('password_changed', req);
    for (const [id] of sessions) if (id !== s.id) sessions.delete(id);
    return send(res, 200, { ok: true });
  }

  // Upload foto
  if (pathname === '/api/admin/upload' && req.method === 'POST') {
    const s = requireAuth(req, res); if (!s) return;
    const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const spec = IMG_TYPES[type];
    if (!spec) return send(res, 415, { error: 'Hanya JPG, PNG, atau WebP' });
    const buf = await readBody(req, 5 * 1024 * 1024);
    if (!buf.length || !spec.ok(buf)) return send(res, 400, { error: 'Isi file bukan gambar yang valid' });
    if (fs.readdirSync(UP_DIR).length >= MAX_UPLOAD_FILES) return send(res, 507, { error: 'Penyimpanan foto penuh. Hapus foto yang tidak terpakai di Manajer Foto.' });
    const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${spec.ext}`;
    fs.writeFileSync(path.join(UP_DIR, name), buf, { mode: 0o644 });
    return send(res, 200, { ok: true, url: 'assets/uploads/' + name });
  }

  return send(res, 404, { error: 'Tidak ditemukan' });
}

/* ------------------------------ FILE STATIS ------------------------------ */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};
const PUBLIC_TOP = new Set(['index.html', 'assets', 'admin']);
function serveStatic(req, res, pathname) {
  const notFound = () => { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('404 Tidak ditemukan'); };
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end(); }
  if (pathname === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); }
  if (pathname === '/robots.txt') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('User-agent: *\nDisallow: /admin\nDisallow: /api/\n'); }
  if (pathname === '/') pathname = '/index.html';
  if (pathname === '/admin' || pathname === '/admin/') pathname = '/admin/index.html';
  let p; try { p = decodeURIComponent(pathname); } catch { return notFound(); }
  if (p.includes('\0') || p.includes('\\')) return notFound();
  const rel = path.normalize(p).replace(/^[\\/]+/, '');
  const full = path.join(ROOT, rel);
  if (!full.startsWith(ROOT + path.sep)) return notFound();
  const parts = rel.split(path.sep);
  if (!PUBLIC_TOP.has(parts[0]) || parts.some((x) => x.startsWith('.'))) return notFound();
  const mime = MIME[path.extname(full).toLowerCase()];
  if (!mime) return notFound();
  fs.stat(full, (err, st) => {
    if (err || !st.isFile()) return notFound();
    const h = { 'Content-Type': mime, 'Content-Length': st.size };
    if (parts[0] === 'admin') { h['Cache-Control'] = 'no-store'; h['X-Robots-Tag'] = 'noindex'; }
    else if (parts[1] === 'uploads') h['Cache-Control'] = 'public, max-age=31536000, immutable';
    else h['Cache-Control'] = 'no-cache';
    res.writeHead(200, h);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(full).pipe(res);
  });
}

/* -------------------------------- SERVER --------------------------------- */
initAdmin();
const server = http.createServer(async (req, res) => {
  secHeaders(req, res);
  const pathname = (req.url || '/').split('?')[0];
  if (ALLOWED_HOSTS.size && pathname !== '/healthz') {
    const host = String(req.headers.host || '').toLowerCase().replace(/:\d+$/, '');
    if (!ALLOWED_HOSTS.has(host)) { res.writeHead(421, { 'Content-Type': 'text/plain' }); return res.end('Misdirected Request'); }
  }
  if (!/^[\x20-\x7E]*$/.test(req.url || '')) { res.writeHead(400); return res.end(); }
  try {
    if (pathname.startsWith('/api/')) await handleApi(req, res, pathname);
    else serveStatic(req, res, pathname);
  } catch (e) {
    const status = e.status || 500;
    if (status === 500) console.error(e);
    if (!res.headersSent) send(res, status, { error: status === 500 ? 'Kesalahan server' : e.message });
  }
});
// Perlindungan Slowloris / koneksi menggantung
server.headersTimeout = 15e3; server.requestTimeout = 30e3;
server.keepAliveTimeout = 5e3; server.maxHeadersCount = 60; server.maxRequestsPerSocket = 200;
server.listen(PORT, HOST, () => {
  console.log(`Villa Talenta berjalan di http://${HOST}:${PORT}  (admin: /admin)`);
  console.log(`[CONFIG] proxy_hops=${PROXY_HOPS} secure_cookie=${SECURE_COOKIE} allowed_hosts=${ALLOWED_HOSTS.size ? [...ALLOWED_HOSTS].join(',') : '(semua)'}`);
  if (IS_PROD && !ALLOWED_HOSTS.size) console.warn('[SECURITY] ALLOWED_HOSTS belum diatur — disarankan diisi dengan domain Anda.');
});

// Jangan crash diam-diam; catat lalu biarkan supervisor (Docker/systemd) me-restart.
process.on('unhandledRejection', (e) => { console.error('[FATAL] unhandledRejection', e); });
process.on('uncaughtException', (e) => { console.error('[FATAL] uncaughtException', e); process.exit(1); });
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, () => {
    console.log(`[INFO] ${sig} diterima, menutup server...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 8e3).unref();
  });
}
