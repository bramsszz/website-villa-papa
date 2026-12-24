# Ringkasan Keamanan — Villa Talenta

Dokumen ini menjelaskan apa yang dilindungi, bagaimana, dan apa yang **masih menjadi tanggung jawab Anda** (infrastruktur).

## 1. Model ancaman & mitigasi

| Ancaman | Mitigasi di aplikasi |
|---|---|
| **Tebak password / brute-force** | Hash `scrypt` + salt acak; kunci IP 15 menit setelah 5 kegagalan; batas 8 login/menit/IP; throttle global lintas-IP (>150 gagal/10 mnt menahan semua login); jeda acak pada respons gagal; pesan error seragam (tidak membocorkan "user ada/tidak") |
| **Password lemah / bawaan** | **Tidak ada password bawaan** (Node: acak 18 byte bila kosong; Worker: login nonaktif sampai `ADMIN_PASSWORD` diatur). Wajib ≥12 karakter, huruf besar+kecil+angka |
| **Pencurian sesi** | Cookie `HttpOnly`, `SameSite=Strict`, `Secure` + prefix `__Host-` di HTTPS; ID sesi 256-bit; idle 2 jam / maksimal 8 jam; maks. 20 sesi; ganti password mengeluarkan sesi lain |
| **CSRF** | Token CSRF per sesi (constant-time compare) + validasi `Origin` untuk semua aksi tulis |
| **XSS** | CSP ketat (`script-src 'self'`, tanpa inline script, `object-src 'none'`); sanitasi skema server-side; semua teks admin di-escape saat render |
| **Clickjacking / sniffing** | `X-Frame-Options`, `frame-ancestors`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP |
| **Path traversal / bocor file** | Whitelist direktori (`index.html`, `assets`, `admin`), tolak dotfile & `..`, whitelist ekstensi. `server.js`, `data/`, `.env`, `.git` tidak pernah disajikan |
| **Upload berbahaya** | Hanya JPG/PNG/WebP, cek **magic bytes**, nama file acak, maks. 5 MB & 300 file, SVG ditolak |
| **Host-header attack** | `ALLOWED_HOSTS` (421 untuk host asing) |
| **Spoof IP (`X-Forwarded-For`)** | IP dihitung dari **kanan** sesuai `TRUST_PROXY_HOPS`; entri palsu di kiri diabaikan |
| **DoS ringan / Slowloris** | Timeout header 15 s / request 30 s, batas header, rate limit per IP (260/mnt umum, 25/mnt inquiry), batas ukuran body per endpoint |
| **Kebocoran data** | `data/`, `.env`, `*.bak` di `.gitignore` & `.dockerignore`; riwayat Git sudah diperiksa — tidak ada `admin.json` |
| **Deteksi serangan** | Log baris `[SECURITY] event=login_failed/login_locked/csrf_rejected/password_changed ...` (siap untuk fail2ban/CrowdSec) |
| **Kompromi container** | Non-root, filesystem read-only, `cap_drop: ALL`, `no-new-privileges`, batas memori/CPU/PID, port hanya loopback |
| **Supply chain** | **Nol dependensi npm** (tidak ada `node_modules`), image dasar minimal tanpa npm |

## 2. Yang TIDAK bisa ditutup oleh aplikasi (tanggung jawab infrastruktur)
- Peretasan **OS/host** atau router → ikuti `docs/DEPLOYMENT.md` §4 (VLAN, update, SSH key-only).
- **DDoS volumetrik** → gunakan Cloudflare (jalur A).
- **Phishing/kebocoran kredensial** pengelola → aktifkan Cloudflare Access (OTP email) di `/admin`; jangan bagikan password lewat chat.
- **Domain hijack** → aktifkan 2FA & registrar lock di registrar/Cloudflare.

## 3. Catatan desain yang perlu diketahui
- Sesi disimpan di **memori** (1 instance). Restart server = pengelola harus login ulang. Ini disengaja (tidak ada token yang tersimpan di disk).
- Endpoint publik `/api/inquiry` hanya menambah **penghitung klik** (tanpa data pribadi), dengan rate limit.
- `img-src` mengizinkan `https:` agar foto dari URL eksternal/Unsplash tampil. Setelah semua foto diunggah sendiri, ketatkan menjadi `'self' data:` pada `secHeaders` di `server.js`.
- Satu akun admin. Untuk banyak pengelola, gunakan Cloudflare Access sebagai identitas per-orang di depan dashboard.

## 4. ⚠️ Versi Demo Cloudflare Workers (`*.workers.dev`)
Versi demo sebelumnya memakai password bawaan yang sudah diketahui. Kode sudah diperbaiki (tanpa password bawaan), tetapi **akun yang terlanjur tersimpan di KV tidak berubah otomatis**. Pilih salah satu:

```bash
# Opsi 1 — ganti password akun yang ada (hapus akun lama, atur secret baru, deploy ulang)
npx wrangler kv key delete --binding VILLA_KV "auth:admin" --remote
npx wrangler secret put ADMIN_PASSWORD        # isi password kuat ≥12 karakter
npm run deploy

# Opsi 2 — matikan demo bila sudah pindah ke homelab
npx wrangler delete
```

## 5. Verifikasi
```bash
node scripts/security-smoke.js http://127.0.0.1:3000            # cepat, aman
node scripts/security-smoke.js http://127.0.0.1:3000 --bruteforce   # + uji lockout (mengunci IP Anda 15 menit)
node scripts/security-smoke.js https://villatalenta.co.id        # situs live
```

## 6. Melaporkan kerentanan
Hubungi pemilik sistem secara privat (jangan melalui isu publik).
