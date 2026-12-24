# Panduan Deploy Produksi — Homelab

Panduan ini untuk menayangkan Villa Talenta dari **home server / homelab** dengan keamanan sebagai prioritas.

## 0. Pilih jalur akses (paling penting)

| | **A. Cloudflare Tunnel (DISARANKAN)** | **B. Caddy + port-forward** |
|---|---|---|
| Port router dibuka | **Tidak ada** | 80 & 443 |
| IP rumah | **Tersembunyi** | Terlihat publik |
| Perlindungan DDoS/WAF | **Ya (gratis)** | Tidak |
| HTTPS | Otomatis (Cloudflare) | Otomatis (Let's Encrypt) |
| Bisa dibatasi login SSO ke `/admin` | **Ya (Cloudflare Access)** | Tidak (hanya IP allowlist) |
| Butuh IP publik/non-CGNAT | **Tidak** | Ya |

**Gunakan A** kecuali ada alasan khusus. Rumah/ISP Anda tidak perlu membuka port apa pun, sehingga permukaan serangan ke jaringan rumah hampir nol.

## 1. Persiapan

```bash
git clone https://github.com/bramsszz/website-villa-papa.git villa-talenta
cd villa-talenta
cp .env.example .env
chmod 600 .env
```

Isi `.env` (lihat komentar di dalam file): `ALLOWED_HOSTS`, `DOMAIN`, dan (jalur A) `TUNNEL_TOKEN`.
Biarkan `ADMIN_PASSWORD` kosong → server membuat password acak kuat dan mencetaknya **sekali** di log.

## 2A. Jalur Cloudflare Tunnel

1. Domain `villatalenta.co.id` harus memakai nameserver Cloudflare.
2. Cloudflare **Zero Trust → Networks → Tunnels → Create tunnel** (tipe *Cloudflared*), salin **token** ke `TUNNEL_TOKEN`.
3. Di tab **Public Hostname** tunnel: `villatalenta.co.id` → **HTTP** → `app:3000` (dan `www` bila perlu).
4. Jalankan:
   ```bash
   docker compose --profile tunnel up -d --build
   docker compose logs app | grep -A3 "AKUN ADMIN"     # ambil password awal
   ```
5. `TRUST_PROXY_HOPS=1` (default di `.env.example`).

### Lindungi `/admin` dengan Cloudflare Access (sangat disarankan, gratis ≤ 50 user)
Zero Trust → **Access → Applications → Add → Self-hosted**
- Domain: `villatalenta.co.id`, path: `admin` (tambah juga path `api/admin`, `api/login`, `api/session`, `api/logout`)
- Policy **Allow**: hanya email pengelola (login via kode OTP email).

Hasilnya dua gerbang: Cloudflare Access (email OTP) **lalu** password dashboard. Penyerang tidak bisa menyentuh form login sama sekali.

### Aturan WAF yang disarankan (Cloudflare → Security → WAF)
- **Rate limiting**: path `/api/login` > 10 permintaan / 1 menit / IP → *Block* 10 menit.
- **Rate limiting**: path `/api/inquiry` > 30 / menit / IP → *Managed challenge*.
- **SSL/TLS → Full (strict)**, aktifkan **Always Use HTTPS**, **Min TLS 1.2**, **HSTS**.
- **Security → Bots → Bot Fight Mode**: On.

## 2B. Jalur Caddy langsung (alternatif)

1. Router: forward TCP **80** dan **443** ke server saja. DNS `A`/`AAAA` `villatalenta.co.id` → IP publik (pakai DDNS bila dinamis).
2. `.env`: `DOMAIN=villatalenta.co.id`, `TRUST_PROXY_HOPS=1`.
3. ```bash
   docker compose --profile caddy up -d --build
   ```
4. (Opsional) kunci admin hanya dari LAN/VPN: `ADMIN_ALLOW_IPS=192.168.0.0/16 100.64.0.0/10` lalu `docker compose --profile caddy up -d`.
5. (Opsional) pasang `deploy/fail2ban/*` agar IP penyerang diblokir di firewall host.

> Jika server **tanpa proxy sama sekali** (jarang), set `TRUST_PROXY_HOPS=0` agar header `X-Forwarded-For` palsu tidak dipercaya.

## 3. Alternatif tanpa Docker
- **systemd**: lihat komentar di `deploy/villa-talenta.service` (sudah ter-sandbox).
- **PM2**: `pm2 start ecosystem.config.cjs` di belakang Caddy/Nginx.

## 4. Hardening host/homelab (wajib dibaca)

1. **Isolasi jaringan**: taruh server di **VLAN/DMZ** terpisah; blokir akses dari VLAN itu ke jaringan rumah (NAS, PC, CCTV, dll.). Jika server diretas, penyerang terkurung.
2. **Firewall host** (Linux/ufw): `ufw default deny incoming; ufw allow from 192.168.x.0/24 to any port 22` (SSH hanya dari LAN). Jalur A **tidak** butuh port masuk apa pun selain SSH lokal.
3. **SSH**: hanya kunci publik (`PasswordAuthentication no`, `PermitRootLogin no`). Akses dari luar via **Tailscale/WireGuard**, jangan buka port 22 ke internet.
4. **Update otomatis**: `unattended-upgrades` (Debian/Ubuntu) + `docker compose pull && docker compose up -d --build` berkala (image `node:22-alpine`, `cloudflare/cloudflared`, `caddy`).
5. **Backup 3-2-1**: dashboard → *Foto & Backup → Unduh Backup (.json)* rutin, plus snapshot volume:
   ```bash
   docker run --rm -v villa-talenta_villa_data:/d -v villa-talenta_villa_uploads:/u -v "$PWD":/b alpine \
     tar czf /b/villa-backup-$(date +%F).tgz -C / d u
   ```
   Simpan salinan di luar server (disk eksternal / cloud terenkripsi). **Uji restore.**
6. **Monitoring**: Uptime Kuma pada `https://domain/healthz`. Pantau log keamanan: `docker compose logs -f app | grep SECURITY`.
7. **Disk penuh**: batas unggah foto 5 MB/file dan maks. 300 file (`MAX_UPLOAD_FILES`).

## 5. Checklist sebelum "go-live"

- [ ] `node scripts/security-smoke.js http://127.0.0.1:3000` → semua **PASS**
- [ ] `.env` tidak ada di Git (`git status` bersih dari `.env`), `chmod 600 .env`
- [ ] Login pertama berhasil → **ganti password** (min. 12, huruf besar+kecil+angka) → hapus `ADMIN_PASSWORD` dari `.env`
- [ ] `ALLOWED_HOSTS` berisi domain sebenarnya
- [ ] Cloudflare Access aktif untuk `/admin` (jalur A) atau `ADMIN_ALLOW_IPS` dibatasi (jalur B)
- [ ] Ganti nomor WA, foto asli, link Maps di dashboard
- [ ] Backup pertama diunduh & restore diuji
- [ ] Uji eksternal: https://www.ssllabs.com/ssltest/ (target A/A+) dan https://securityheaders.com/
- [ ] **Worker Cloudflare demo** (`villa-talenta.villatalentademo.workers.dev`) dinonaktifkan atau password-nya diganti (lihat `SECURITY.md` §4)

## 6. Update versi

```bash
git pull
npm run check
docker compose --profile tunnel up -d --build     # atau --profile caddy
node scripts/security-smoke.js https://villatalenta.co.id
```
Data (`data/` dan `assets/uploads/`) tersimpan di volume Docker sehingga aman dari rebuild.

## 7. Pemulihan darurat

- **Lupa password admin**:
  ```bash
  docker compose exec app rm /app/data/admin.json && docker compose restart app
  docker compose logs app | grep -A3 "AKUN ADMIN"
  ```
- **Dicurigai diretas**: matikan (`docker compose down`), putuskan dari jaringan, ganti semua kredensial (Cloudflare, SSH, WA Business), cek `docker compose logs` untuk baris `[SECURITY]`, build ulang dari Git yang bersih, restore data dari backup.
