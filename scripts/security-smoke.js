#!/usr/bin/env node
/* =========================================================================
   Villa Talenta — Smoke Test Keamanan (tanpa dependensi)
   Jalankan SEBELUM push ke produksi:

     node scripts/security-smoke.js                       # server lokal :3000
     node scripts/security-smoke.js https://domain-anda   # situs live (tanpa uji brute-force)
     node scripts/security-smoke.js http://127.0.0.1:3000 --bruteforce

   --bruteforce  : juga menguji lockout login (akan MENGUNCI IP Anda 15 menit).
   ========================================================================= */
'use strict';
const http = require('http');
const https = require('https');

const args = process.argv.slice(2);
const BASE = new URL(args.find((a) => /^https?:/.test(a)) || 'http://127.0.0.1:3000');
const BRUTE = args.includes('--bruteforce');
const lib = BASE.protocol === 'https:' ? https : http;

let pass = 0, fail = 0;
const ok = (name) => { pass++; console.log(`  \x1b[32mPASS\x1b[0m ${name}`); };
const bad = (name, why) => { fail++; console.log(`  \x1b[31mFAIL\x1b[0m ${name} — ${why}`); };
const check = (name, cond, why) => (cond ? ok(name) : bad(name, why || 'kondisi tidak terpenuhi'));

function req(method, path, { headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const r = lib.request({
      hostname: BASE.hostname, port: BASE.port || (BASE.protocol === 'https:' ? 443 : 80),
      path, method, headers, timeout: 15000, agent: false,
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
    });
    r.on('error', reject);
    r.on('timeout', () => r.destroy(new Error('timeout')));
    if (body) r.write(body);
    r.end();
  });
}
const json = (o) => JSON.stringify(o);
const JH = (extra) => Object.assign({ 'Content-Type': 'application/json' }, extra);
const origin = BASE.origin;

(async () => {
  console.log(`\nMenguji ${BASE.origin}\n`);

  console.log('[1] Header keamanan');
  const home = await req('GET', '/');
  check('Halaman utama 200', home.status === 200, `status ${home.status}`);
  const h = home.headers;
  check('Content-Security-Policy', /default-src 'self'/.test(h['content-security-policy'] || ''));
  check('X-Content-Type-Options: nosniff', h['x-content-type-options'] === 'nosniff');
  check('X-Frame-Options', !!h['x-frame-options']);
  check('Referrer-Policy', !!h['referrer-policy']);
  check('Permissions-Policy', !!h['permissions-policy']);
  check('Tidak membocorkan X-Powered-By', !h['x-powered-by']);
  if (BASE.protocol === 'https:') check('HSTS (HTTPS)', /max-age=\d+/.test(h['strict-transport-security'] || ''));

  console.log('\n[2] File sensitif & path traversal tidak boleh bisa diakses');
  const sensitive = [
    '/server.js', '/worker.js', '/package.json', '/wrangler.jsonc', '/.env', '/.git/config', '/.gitignore',
    '/data/admin.json', '/data/site.json', '/data/leads.json', '/data/site.json.bak',
    '/assets/../data/admin.json', '/assets/%2e%2e/data/admin.json', '/%2e%2e/server.js',
    '/admin/../server.js', '/assets/..%2fdata%2fadmin.json', '/..%5cserver.js', '/Dockerfile', '/docker-compose.yml',
  ];
  for (const p of sensitive) {
    const r = await req('GET', p);
    const leaked = r.status === 200 && /scrypt|createServer|"hash"|"salt"|ADMIN_PASSWORD|\[core\]/.test(r.body);
    check(`GET ${p} → ${r.status}`, r.status !== 200 && !leaked, 'file sensitif bisa diakses!');
  }

  console.log('\n[3] Endpoint admin wajib login');
  for (const [m, p] of [['GET', '/api/admin/stats'], ['GET', '/api/admin/backup'], ['GET', '/api/admin/media'],
    ['PUT', '/api/admin/config'], ['POST', '/api/admin/reset'], ['POST', '/api/admin/restore'],
    ['POST', '/api/admin/upload'], ['POST', '/api/admin/password'], ['PATCH', '/api/admin/leads'], ['DELETE', '/api/admin/media']]) {
    const r = await req(m, p, { headers: JH({ Origin: origin }), body: m === 'GET' ? undefined : '{}' });
    check(`${m} ${p} → ${r.status}`, r.status === 401, 'seharusnya 401');
  }

  console.log('\n[4] Login: tanpa password bawaan');
  for (const pw of ['VillaTalenta2026', 'admin', 'password', 'admin123', '12345678']) {
    const r = await req('POST', '/api/login', { headers: JH({ Origin: origin }), body: json({ username: 'admin', password: pw }) });
    check(`Password "${pw}" ditolak (${r.status})`, r.status === 401 || r.status === 429, 'password lemah/bawaan DITERIMA!');
  }
  const csrfLogin = await req('POST', '/api/login', { headers: JH({ Origin: 'https://evil.example' }), body: json({ username: 'admin', password: 'x' }) });
  check(`Login dari Origin asing ditolak (${csrfLogin.status})`, csrfLogin.status === 403 || csrfLogin.status === 429);

  console.log('\n[5] Ketahanan input');
  const badJson = await req('POST', '/api/inquiry', { headers: JH({ Origin: origin }), body: '{not json' });
  check(`JSON rusak → ${badJson.status} tanpa stack trace`, badJson.status === 400 && !/at \w+.*\.js:\d+/.test(badJson.body));
  const big = await req('POST', '/api/inquiry', { headers: JH({ Origin: origin }), body: json({ target: 'x'.repeat(50000) }) });
  check(`Body terlalu besar ditolak (${big.status})`, big.status === 413 || big.status === 400 || big.status === 429);
  const wrongCt = await req('POST', '/api/inquiry', { headers: { 'Content-Type': 'text/plain', Origin: origin }, body: 'x' });
  check(`Content-Type salah ditolak (${wrongCt.status})`, wrongCt.status === 415 || wrongCt.status === 429);
  const noOrigin = await req('POST', '/api/inquiry', { headers: JH(), body: json({ target: 'general' }) });
  check(`POST tanpa Origin ditolak (${noOrigin.status})`, noOrigin.status === 403 || noOrigin.status === 429);
  const meth = await req('TRACE', '/');
  check(`Metode TRACE ditolak (${meth.status})`, meth.status === 405 || meth.status === 400 || meth.status === 404);
  const cfg = await req('GET', '/api/config');
  check('Konfigurasi publik tidak memuat hash/salt', cfg.status === 200 && !/"hash"|"salt"|scrypt/.test(cfg.body));

  if (BRUTE) {
    console.log('\n[6] Brute-force lockout');
    let locked = false;
    for (let i = 0; i < 14; i++) {
      const r = await req('POST', '/api/login', { headers: JH({ Origin: origin }), body: json({ username: 'admin', password: 'salah-' + i }) });
      if (r.status === 429) { locked = true; break; }
    }
    check('Percobaan login beruntun berakhir 429 (terkunci)', locked, 'tidak pernah terkunci');
    const spoof = await req('POST', '/api/login', { headers: JH({ Origin: origin, 'X-Forwarded-For': '198.51.100.77' }), body: json({ username: 'admin', password: 'x' }) });
    if (spoof.status === 429) ok('X-Forwarded-For palsu TIDAK menghindari kunci (aman)');
    else console.log('  \x1b[33mWARN\x1b[0m X-Forwarded-For palsu dipercaya. Jika server terbuka langsung ke internet (tanpa proxy), set TRUST_PROXY_HOPS=0.');
  } else {
    console.log('\n[6] Uji lockout dilewati (tambahkan --bruteforce untuk menjalankan)');
  }

  console.log(`\nHasil: ${pass} lulus, ${fail} gagal\n`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('Gagal terhubung:', e.message); process.exit(2); });
