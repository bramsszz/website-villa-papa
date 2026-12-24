/* =========================================================================
   VILLA TALENTA — CLOUDFLARE WORKER (Full-Stack Edge Backend + KV Storage)
   - Menyajikan website publik, dashboard admin (/admin), API, & foto unggahan
   - Penyimpanan permanen di Cloudflare KV (binding: VILLA_KV) — 100% Gratis
   - Keamanan: PBKDF2-SHA256 (100k iterasi) + constant-time verify,
     sesi HttpOnly/Secure/SameSite=Strict, CSRF token, Origin check,
     brute-force lockout per IP, validasi magic bytes gambar, & CSP ketat.
   ========================================================================= */

import "./assets/js/data.js";

const DEFAULTS = JSON.parse(JSON.stringify(globalThis.VILLA_CONFIG));

const URLKEY = /image|cover|gallery|url|maps/i;
const HEX = /^#[0-9a-f]{6}$/i;
const FONTS_SERIF = ["Playfair Display", "Cormorant Garamond", "Lora", "Libre Baskerville"];
const FONTS_SANS = ["Plus Jakarta Sans", "Inter", "DM Sans", "Poppins"];
const SECTION_IDS = ["hero", "villa", "keunggulan", "ulasan", "faq", "lokasi"];
const SESSION_TTL = 8 * 3600; // 8 jam

/* ------------------------------- SANITASI -------------------------------- */
function cleanStr(s, max = 200) {
  return String(s ?? "").replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").trim().slice(0, max);
}
function safeUrl(s) {
  s = s.trim();
  if (/^https?:\/\//i.test(s)) {
    try {
      const u = new URL(s);
      return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
    } catch { return null; }
  }
  if (/^assets\/[A-Za-z0-9_\-./]+$/.test(s) && !s.includes("..")) return s;
  return null;
}
function clean(tpl, val, urlCtx, key) {
  if (Array.isArray(tpl)) {
    if (!Array.isArray(val)) return tpl;
    if (key === "villas") {
      return tpl.map((t, i) => {
        const v = val[i] && typeof val[i] === "object" ? val[i] : {};
        const o = clean(t, v, false, "villa");
        o.id = t.id;
        o.mapsKey = t.mapsKey;
        return o;
      });
    }
    if (key === "social") {
      return tpl.map((t, i) => {
        const o = clean(t, val[i] && typeof val[i] === "object" ? val[i] : {}, false, "social");
        o.name = t.name;
        o.icon = t.icon;
        return o;
      });
    }
    if (key === "facts") {
      return tpl.map((t, i) => clean(t, val[i] && typeof val[i] === "object" ? val[i] : {}, false, "fact"));
    }
    const el = tpl[0];
    const maxItems = key === "items" ? 20 : 30;
    const out = val.slice(0, maxItems).map((v) => clean(el, v, urlCtx, key));
    const filtered = typeof el === "string" ? out.filter(Boolean) : out;
    if (!filtered.length && key === "items") return [];
    return filtered.length ? filtered : tpl;
  }
  if (tpl && typeof tpl === "object") {
    const out = {};
    for (const k of Object.keys(tpl)) {
      out[k] = clean(tpl[k], val && typeof val === "object" ? val[k] : undefined, urlCtx || URLKEY.test(k), k);
    }
    return out;
  }
  if (typeof tpl === "string") {
    if (typeof val !== "string") return tpl;
    if (urlCtx) {
      const s = cleanStr(val, 2000);
      return s ? safeUrl(s) || tpl : tpl;
    }
    if (key === "whatsapp") { const d = val.replace(/\D/g, ""); return /^\d{8,16}$/.test(d) ? d : tpl; }
    if (key === "icon") return /^[a-z]{2,20}$/.test(val) ? val : "link";
    if (key === "email") return /^[^\s@<>"']{1,64}@[^\s@<>"']{1,200}$/.test(val) ? val : tpl;
    const longKey = /summary|subheadline|lead|text|quote|a|q/i.test(key);
    return cleanStr(val, longKey ? 700 : 220);
  }
  if (typeof tpl === "number") {
    const n = Number(val);
    return Number.isFinite(n) ? Math.max(0, Math.min(1000, Math.round(n))) : tpl;
  }
  if (typeof tpl === "boolean") return typeof val === "boolean" ? val : tpl;
  return tpl;
}
function cleanAppearance(v, d) {
  v = v && typeof v === "object" ? v : {};
  const out = {};
  out.preset = cleanStr(v.preset || d.preset, 20).replace(/[^a-z]/g, "") || "classic";
  out.colors = {};
  for (const k of Object.keys(d.colors)) {
    const c = v.colors && v.colors[k];
    out.colors[k] = typeof c === "string" && HEX.test(c) ? c.toLowerCase() : d.colors[k];
  }
  out.fontSerif = FONTS_SERIF.includes(v.fontSerif) ? v.fontSerif : d.fontSerif;
  out.fontSans = FONTS_SANS.includes(v.fontSans) ? v.fontSans : d.fontSans;
  out.buttonStyle = ["solid", "glass"].includes(v.buttonStyle) ? v.buttonStyle : d.buttonStyle;
  out.radius = ["soft", "sharp", "round"].includes(v.radius) ? v.radius : d.radius;
  out.heroAlign = ["left", "center"].includes(v.heroAlign) ? v.heroAlign : d.heroAlign;
  out.catalogColumns = [1, 2].includes(Number(v.catalogColumns)) ? Number(v.catalogColumns) : d.catalogColumns;
  const ov = Number(v.heroOverlay);
  out.heroOverlay = Number.isFinite(ov) ? Math.max(0.3, Math.min(1.6, ov)) : d.heroOverlay;
  const seen = new Set();
  const secs = [];
  (Array.isArray(v.sections) ? v.sections : []).forEach((s) => {
    if (s && SECTION_IDS.includes(s.id) && !seen.has(s.id)) {
      seen.add(s.id);
      secs.push({ id: s.id, visible: s.id === "hero" ? true : s.visible !== false });
    }
  });
  d.sections.forEach((s) => { if (!seen.has(s.id)) secs.push({ id: s.id, visible: true }); });
  out.sections = secs;
  return out;
}
function sanitizeConfig(input) {
  input = input && typeof input === "object" ? input : {};
  const def = JSON.parse(JSON.stringify(DEFAULTS));
  const { appearance: dApp, ...dRest } = def;
  const { appearance: iApp, ...iRest } = input;
  const out = clean(dRest, iRest, false, "");
  out.appearance = cleanAppearance(iApp, dApp);
  return out;
}

/* ------------------------ CRYPTO & CONSTANT-TIME ------------------------- */
const enc = new TextEncoder();
const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (hex) => {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < arr.length; i++) arr[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return arr;
};
const randHex = (lenBytes) => {
  const b = new Uint8Array(lenBytes);
  crypto.getRandomValues(b);
  return toHex(b);
};
function timingSafeEqStr(a, b) {
  const ba = enc.encode(String(a));
  const bb = enc.encode(String(b));
  const len = Math.max(ba.length, bb.length);
  let diff = ba.length ^ bb.length;
  for (let i = 0; i < len; i++) diff |= (ba[i] || 0) ^ (bb[i] || 0);
  return diff === 0;
}
async function pbkdf2Hex(password, saltHex) {
  const key = await crypto.subtle.importKey("raw", enc.encode(String(password).slice(0, 200)), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: fromHex(saltHex), iterations: 100000, hash: "SHA-256" },
    key,
    256
  );
  return toHex(new Uint8Array(bits));
}

/* --------------------------- KV STORAGE HELPERS -------------------------- */
async function readSite(kv) {
  const raw = await kv.get("site:config", "json");
  return sanitizeConfig(raw || {});
}
async function writeSite(kv, cfg) {
  const prev = await kv.get("site:config");
  if (prev) await kv.put("site:config:bak", prev);
  await kv.put("site:config", JSON.stringify(cfg));
}
function defaultLeadsData() {
  return {
    clicks: { general: 0, promo: 0, "villa-1": 0, "villa-2": 0, "villa-3": 0, "villa-4": 0, form: 0 },
    items: [],
  };
}
async function readLeads(kv) {
  const raw = await kv.get("site:leads", "json");
  const base = defaultLeadsData();
  if (raw && typeof raw.clicks === "object") {
    for (const k of Object.keys(base.clicks)) {
      const n = Number(raw.clicks[k]);
      base.clicks[k] = Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
    }
  }
  if (raw && Array.isArray(raw.items)) base.items = raw.items.slice(0, 500);
  return base;
}
async function writeLeads(kv, data) {
  await kv.put("site:leads", JSON.stringify(data));
}
async function getAdminAccount(kv, env) {
  let acc = await kv.get("auth:admin", "json");
  if (acc && acc.user && acc.salt && acc.hash) return acc;
  const user = cleanStr(env.ADMIN_USER || "admin", 64) || "admin";
  const initialPw = String(env.ADMIN_PASSWORD || "");
  const salt = randHex(16);
  // Aman secara default: TIDAK ADA password bawaan. Tanpa secret ADMIN_PASSWORD (min. 12 karakter)
  // akun tidak dibuat dan login selalu ditolak. Atur dengan: npx wrangler secret put ADMIN_PASSWORD
  if (initialPw.length < 12) {
    console.error("[SECURITY] ADMIN_PASSWORD belum diatur / terlalu pendek (min. 12). Login admin dinonaktifkan.");
    return { user, salt, hash: randHex(32), unconfigured: true };
  }
  const hash = await pbkdf2Hex(initialPw, salt);
  acc = { user, salt, hash };
  await kv.put("auth:admin", JSON.stringify(acc));
  return acc;
}
async function verifyAdmin(acc, username, password) {
  const computed = await pbkdf2Hex(password, acc.salt);
  const okPw = timingSafeEqStr(computed, acc.hash);
  const okUser = timingSafeEqStr(username, acc.user);
  return okPw && okUser;
}

/* -------------------------- HTTP & AUTH HELPERS -------------------------- */
function securityHeaders(isHttps) {
  const h = new Headers({
    "Content-Security-Policy":
      "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; style-src-attr 'unsafe-inline'; font-src https://fonts.gstatic.com; " +
      "img-src 'self' data: https:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
  });
  if (isHttps) h.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  return h;
}
function withSec(resp, isHttps, extra = {}) {
  const h = new Headers(resp.headers);
  const sec = securityHeaders(isHttps);
  sec.forEach((v, k) => { if (!h.has(k)) h.set(k, v); });
  for (const [k, v] of Object.entries(extra)) h.set(k, v);
  return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: h });
}
function jsonRes(status, obj, isHttps, extra = {}) {
  const h = securityHeaders(isHttps);
  h.set("Content-Type", "application/json; charset=utf-8");
  h.set("Cache-Control", "no-store");
  for (const [k, v] of Object.entries(extra)) h.set(k, v);
  return new Response(JSON.stringify(obj), { status, headers: h });
}
function parseCookies(req) {
  const out = {};
  String(req.headers.get("cookie") || "").split(";").forEach((p) => {
    const i = p.indexOf("=");
    if (i > 0) out[p.slice(0, i).trim()] = p.slice(i + 1).trim();
  });
  return out;
}
function sameOrigin(req, url) {
  const orig = req.headers.get("origin");
  if (!orig) return false;
  try { return new URL(orig).host === url.host; } catch { return false; }
}
async function getSession(req, kv) {
  const sid = parseCookies(req).vt_sid;
  if (!sid || !/^[a-f0-9]{64}$/.test(sid)) return null;
  const s = await kv.get("sess:" + sid, "json");
  if (!s || !s.csrf) return null;
  s.id = sid;
  return s;
}
async function requireAuth(req, url, kv, isHttps) {
  const s = await getSession(req, kv);
  if (!s) return { err: jsonRes(401, { error: "Sesi login berakhir, silakan masuk kembali." }, isHttps) };
  if (req.method !== "GET") {
    const token = String(req.headers.get("x-csrf-token") || "");
    if (!sameOrigin(req, url) || !timingSafeEqStr(token, s.csrf)) {
      return { err: jsonRes(403, { error: "Permintaan ditolak (CSRF/Origin tidak cocok)." }, isHttps) };
    }
  }
  return { session: s };
}
const buildCookie = (sid, maxAge, isHttps) =>
  `vt_sid=${sid}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}` + (isHttps ? "; Secure" : "");

async function readJsonBody(req, maxBytes) {
  const ct = req.headers.get("content-type") || "";
  if (!/^application\/json\b/i.test(ct)) throw Object.assign(new Error("Content-Type harus JSON"), { status: 415 });
  const buf = await req.arrayBuffer();
  if (buf.byteLength > maxBytes) throw Object.assign(new Error("Ukuran data terlalu besar"), { status: 413 });
  try { return JSON.parse(new TextDecoder().decode(buf)); }
  catch { throw Object.assign(new Error("JSON tidak valid"), { status: 400 }); }
}

function collectUsedImages(cfg) {
  const used = new Set();
  const add = (u) => { if (typeof u === "string" && u.startsWith("assets/uploads/")) used.add(u); };
  add(cfg.hero && cfg.hero.image);
  add(cfg.bookingImage);
  (cfg.villas || []).forEach((v) => { add(v.cover); (v.gallery || []).forEach(add); });
  return used;
}

const IMG_TYPES = {
  "image/jpeg": { ext: "jpg", ok: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": {
    ext: "png",
    ok: (b) => b.length > 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v),
  },
  "image/webp": {
    ext: "webp",
    ok: (b) =>
      b.length > 12 &&
      String.fromCharCode(b[0], b[1], b[2], b[3]) === "RIFF" &&
      String.fromCharCode(b[8], b[9], b[10], b[11]) === "WEBP",
  },
};

/* ------------------------------ MAIN WORKER ------------------------------ */
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const isHttps = url.protocol === "https:";
    const kv = env.VILLA_KV;
    let pathname = url.pathname;

    try {
      if (pathname === "/healthz") return withSec(new Response("ok"), isHttps);
      if (pathname === "/robots.txt") {
        return withSec(new Response("User-agent: *\nDisallow: /admin\nDisallow: /api/\n"), isHttps, {
          "Content-Type": "text/plain; charset=utf-8",
        });
      }

      // Layani foto yang diunggah ke Cloudflare KV (/assets/uploads/<name>)
      if (pathname.startsWith("/assets/uploads/") && (req.method === "GET" || req.method === "HEAD")) {
        const name = pathname.slice("/assets/uploads/".length);
        if (!/^[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(name) || !kv) {
          return withSec(new Response("404 Tidak ditemukan", { status: 404 }), isHttps);
        }
        const { value, metadata } = await kv.getWithMetadata("img:" + name, "arrayBuffer");
        if (!value) return withSec(new Response("404 Tidak ditemukan", { status: 404 }), isHttps);
        return withSec(new Response(req.method === "HEAD" ? null : value, { status: 200 }), isHttps, {
          "Content-Type": (metadata && metadata.type) || "image/jpeg",
          "Cache-Control": "public, max-age=31536000, immutable",
        });
      }

      // Seluruh Endpoint API
      if (pathname.startsWith("/api/")) {
        if (!kv) {
          return jsonRes(500, { error: "Binding KV (VILLA_KV) belum terhubung di Cloudflare Worker." }, isHttps);
        }
        return await handleApi(req, url, pathname, kv, env, isHttps);
      }

      // Filter hanya path aset publik yang diizinkan (isolasi keamanan)
      if (pathname === "/") pathname = "/index.html";
      if (pathname === "/admin" || pathname === "/admin/") pathname = "/admin/index.html";

      const allowedStatic =
        pathname === "/index.html" ||
        pathname.startsWith("/admin/") ||
        pathname.startsWith("/assets/css/") ||
        pathname.startsWith("/assets/js/") ||
        pathname.startsWith("/assets/img/");

      if (!allowedStatic || pathname.includes("..")) {
        return withSec(new Response("404 Tidak ditemukan", { status: 404 }), isHttps);
      }

      const assetReq = new Request(new URL(pathname, url.origin), req);
      const assetRes = await env.ASSETS.fetch(assetReq);
      const extra = pathname.startsWith("/admin/")
        ? { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }
        : { "Cache-Control": "no-cache" };
      return withSec(assetRes, isHttps, extra);
    } catch (e) {
      const status = e && e.status ? e.status : 500;
      return jsonRes(status, { error: status === 500 ? "Kesalahan server" : e.message }, isHttps);
    }
  },
};

async function handleApi(req, url, pathname, kv, env, isHttps) {
  const ip = req.headers.get("cf-connecting-ip") || "0.0.0.0";

  if (pathname === "/api/config" && req.method === "GET") {
    return jsonRes(200, await readSite(kv), isHttps, { "Cache-Control": "no-cache" });
  }

  if (pathname === "/api/inquiry" && req.method === "POST") {
    if (!sameOrigin(req, url)) return jsonRes(403, { error: "Origin tidak valid" }, isHttps);
    const b = await readJsonBody(req, 8192);
    const leads = await readLeads(kv);
    const target = cleanStr(b.target || "general", 20);
    if (Object.prototype.hasOwnProperty.call(leads.clicks, target)) leads.clicks[target] += 1;
    else leads.clicks.general += 1;

    if (b.type === "form") {
      leads.clicks.form += 1;
      const entry = {
        id: randHex(6),
        createdAt: new Date().toISOString(),
        villa: cleanStr(b.villa, 80),
        villaId: cleanStr(b.villaId, 30),
        name: cleanStr(b.name, 80),
        checkin: /^\d{4}-\d{2}-\d{2}$/.test(String(b.checkin || "")) ? String(b.checkin) : "",
        checkout: /^\d{4}-\d{2}-\d{2}$/.test(String(b.checkout || "")) ? String(b.checkout) : "",
        nights: Math.max(1, Math.min(90, Number(b.nights) || 1)),
        guests: Math.max(1, Math.min(300, Number(b.guests) || 1)),
        purpose: cleanStr(b.purpose, 60),
        status: "baru",
        note: "",
      };
      if (entry.name) {
        leads.items.unshift(entry);
        leads.items = leads.items.slice(0, 500);
      }
    }
    await writeLeads(kv, leads);
    return jsonRes(200, { ok: true }, isHttps);
  }

  if (pathname === "/api/session" && req.method === "GET") {
    const s = await getSession(req, kv);
    if (!s) return jsonRes(200, { authenticated: false }, isHttps);
    const acc = await getAdminAccount(kv, env);
    return jsonRes(200, { authenticated: true, csrf: s.csrf, user: acc.user }, isHttps);
  }

  if (pathname === "/api/login" && req.method === "POST") {
    if (!sameOrigin(req, url)) return jsonRes(403, { error: "Origin tidak valid" }, isHttps);
    const failKey = "fail:" + ip;
    const failInfo = (await kv.get(failKey, "json")) || { n: 0, locked: false };
    if (failInfo.locked) {
      return jsonRes(429, { error: "Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit." }, isHttps);
    }

    const b = await readJsonBody(req, 4096);
    const acc = await getAdminAccount(kv, env);
    const ok = await verifyAdmin(acc, String(b.username || "").slice(0, 100), String(b.password || ""));
    if (!ok) {
      failInfo.n += 1;
      if (failInfo.n >= 5) failInfo.locked = true;
      await kv.put(failKey, JSON.stringify(failInfo), { expirationTtl: 900 });
      return jsonRes(401, { error: "Username atau password salah" }, isHttps);
    }

    await kv.delete(failKey);
    const sid = randHex(32);
    const csrf = randHex(24);
    await kv.put("sess:" + sid, JSON.stringify({ csrf, created: Date.now() }), { expirationTtl: SESSION_TTL });
    return jsonRes(200, { ok: true, csrf, user: acc.user }, isHttps, {
      "Set-Cookie": buildCookie(sid, SESSION_TTL, isHttps),
    });
  }

  if (pathname === "/api/logout" && req.method === "POST") {
    const auth = await requireAuth(req, url, kv, isHttps);
    if (auth.err) return auth.err;
    await kv.delete("sess:" + auth.session.id);
    return jsonRes(200, { ok: true }, isHttps, { "Set-Cookie": buildCookie("", 0, isHttps) });
  }

  if (pathname === "/api/admin/config" && req.method === "PUT") {
    const auth = await requireAuth(req, url, kv, isHttps);
    if (auth.err) return auth.err;
    const cfg = sanitizeConfig(await readJsonBody(req, 400 * 1024));
    await writeSite(kv, cfg);
    return jsonRes(200, { ok: true, config: cfg }, isHttps);
  }

  if (pathname === "/api/admin/reset" && req.method === "POST") {
    const auth = await requireAuth(req, url, kv, isHttps);
    if (auth.err) return auth.err;
    const cfg = sanitizeConfig({});
    await writeSite(kv, cfg);
    return jsonRes(200, { ok: true, config: cfg }, isHttps);
  }

  if (pathname === "/api/admin/stats" && req.method === "GET") {
    const auth = await requireAuth(req, url, kv, isHttps);
    if (auth.err) return auth.err;
    return jsonRes(200, await readLeads(kv), isHttps);
  }

  if (pathname === "/api/admin/leads" && req.method === "PATCH") {
    const auth = await requireAuth(req, url, kv, isHttps);
    if (auth.err) return auth.err;
    const b = await readJsonBody(req, 16 * 1024);
    const leads = await readLeads(kv);
    if (b.action === "clear_all") leads.items = [];
    else if (b.action === "reset_clicks") leads.clicks = defaultLeadsData().clicks;
    else if (b.action === "delete" && b.id) leads.items = leads.items.filter((x) => x.id !== b.id);
    else if (b.action === "update" && b.id) {
      const it = leads.items.find((x) => x.id === b.id);
      if (it) {
        if (["baru", "dihubungi", "deal", "batal"].includes(b.status)) it.status = b.status;
        if (typeof b.note === "string") it.note = cleanStr(b.note, 240);
      }
    }
    await writeLeads(kv, leads);
    return jsonRes(200, { ok: true, leads }, isHttps);
  }

  if (pathname === "/api/admin/media" && req.method === "GET") {
    const auth = await requireAuth(req, url, kv, isHttps);
    if (auth.err) return auth.err;
    const used = collectUsedImages(await readSite(kv));
    const listed = await kv.list({ prefix: "img:" });
    const files = (listed.keys || [])
      .map((k) => {
        const name = k.name.slice(4);
        const fileUrl = "assets/uploads/" + name;
        const meta = k.metadata || {};
        return {
          name,
          url: fileUrl,
          size: Number(meta.size) || 0,
          mtime: Number(meta.mtime) || 0,
          inUse: used.has(fileUrl),
        };
      })
      .sort((a, b) => b.mtime - a.mtime);
    return jsonRes(200, { files }, isHttps);
  }

  if (pathname === "/api/admin/media" && req.method === "DELETE") {
    const auth = await requireAuth(req, url, kv, isHttps);
    if (auth.err) return auth.err;
    const b = await readJsonBody(req, 4096);
    const name = String(b.name || "");
    if (!/^[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(name) || name.includes("..")) {
      return jsonRes(400, { error: "Nama file tidak valid" }, isHttps);
    }
    await kv.delete("img:" + name);
    return jsonRes(200, { ok: true }, isHttps);
  }

  if (pathname === "/api/admin/upload" && req.method === "POST") {
    const auth = await requireAuth(req, url, kv, isHttps);
    if (auth.err) return auth.err;
    const type = String(req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    const spec = IMG_TYPES[type];
    if (!spec) return jsonRes(415, { error: "Hanya JPG, PNG, atau WebP" }, isHttps);
    const ab = await req.arrayBuffer();
    if (!ab.byteLength || ab.byteLength > 5 * 1024 * 1024) {
      return jsonRes(413, { error: "Ukuran gambar maksimal 5 MB" }, isHttps);
    }
    const bytes = new Uint8Array(ab);
    if (!spec.ok(bytes)) return jsonRes(400, { error: "Isi file bukan gambar yang valid" }, isHttps);
    const name = `${Date.now()}-${randHex(6)}.${spec.ext}`;
    await kv.put("img:" + name, ab, {
      metadata: { type, size: ab.byteLength, mtime: Date.now() },
    });
    return jsonRes(200, { ok: true, url: "assets/uploads/" + name }, isHttps);
  }

  if (pathname === "/api/admin/backup" && req.method === "GET") {
    const auth = await requireAuth(req, url, kv, isHttps);
    if (auth.err) return auth.err;
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 2,
      config: await readSite(kv),
      leads: await readLeads(kv),
    };
    const stamp = new Date().toISOString().slice(0, 10);
    return jsonRes(200, payload, isHttps, {
      "Content-Disposition": `attachment; filename="villa-talenta-backup-${stamp}.json"`,
    });
  }

  if (pathname === "/api/admin/restore" && req.method === "POST") {
    const auth = await requireAuth(req, url, kv, isHttps);
    if (auth.err) return auth.err;
    const b = await readJsonBody(req, 600 * 1024);
    const rawCfg = b && b.config && typeof b.config === "object" ? b.config : b;
    if (!rawCfg || !Array.isArray(rawCfg.villas)) {
      return jsonRes(400, { error: "Format file backup tidak dikenali" }, isHttps);
    }
    const cfg = sanitizeConfig(rawCfg);
    await writeSite(kv, cfg);
    return jsonRes(200, { ok: true, config: cfg }, isHttps);
  }

  if (pathname === "/api/admin/password" && req.method === "POST") {
    const auth = await requireAuth(req, url, kv, isHttps);
    if (auth.err) return auth.err;
    const b = await readJsonBody(req, 4096);
    const acc = await getAdminAccount(kv, env);
    if (!(await verifyAdmin(acc, acc.user, String(b.current || "")))) {
      return jsonRes(400, { error: "Password saat ini salah" }, isHttps);
    }
    const n = String(b.next || "");
    if (n.length < 12 || n.length > 128 || !/[a-z]/.test(n) || !/[A-Z]/.test(n) || !/\d/.test(n)) {
      return jsonRes(400, { error: "Password baru minimal 12 karakter dan mengandung huruf besar, huruf kecil, serta angka" }, isHttps);
    }
    const salt = randHex(16);
    const hash = await pbkdf2Hex(n, salt);
    await kv.put("auth:admin", JSON.stringify({ user: acc.user, salt, hash }));
    return jsonRes(200, { ok: true }, isHttps);
  }

  return jsonRes(404, { error: "Tidak ditemukan" }, isHttps);
}
