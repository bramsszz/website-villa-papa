# Villa Talenta — Landing Page & Dashboard Admin

Website akomodasi **Villa Talenta** (Kota Wisata Batu, Jawa Timur) dengan **4 unit villa privat berdiri sendiri**, dilengkapi **Dashboard Admin** aman tanpa ketergantungan paket eksternal (*zero external npm dependencies*).

## Cara Menjalankan

Pastikan **Node.js** (versi 16+) sudah terpasang, lalu jalankan di folder proyek:

```bash
node server.js
```

> **Penting:** Buka selalu melalui alamat server Node (`http://127.0.0.1:3000/` dan `http://127.0.0.1:3000/admin`), **jangan** lewat *Live Server* VS Code (port 5500), karena tombol Simpan, Login, dan Upload membutuhkan API `server.js`.

- **Website Publik:** `http://127.0.0.1:3000/`
- **Dashboard Admin:** `http://127.0.0.1:3000/admin`

### Akun Admin Pertama Kali
Saat pertama kali `node server.js` dijalankan (ketika `data/admin.json` belum ada):
1. Server otomatis membuat akun `admin` dengan **password acak yang kuat** dan menampilkannya **sekali saja di terminal**.
2. Atau tentukan password awal melalui environment variable:
   ```powershell
   $env:ADMIN_USER="admin"; $env:ADMIN_PASSWORD="PasswordKuat123"; node server.js
   ```

---

## Deploy Produksi (Homelab / VPS)

Panduan lengkap, aman, dan siap pakai ada di **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** (Docker + Cloudflare Tunnel / Caddy). Ringkasan keamanan di **[docs/SECURITY.md](docs/SECURITY.md)**. Uji sebelum go-live:

```bash
cp .env.example .env && chmod 600 .env
docker compose --profile tunnel up -d --build
node scripts/security-smoke.js http://127.0.0.1:3000
```

---

## Fitur Dashboard Admin (`/admin`)

1. **Beranda & Rekap Pesanan WhatsApp:**
   - Mencatat otomatis setiap calon tamu yang mengisi formulir pemesanan WA di website (nama, pilihan villa, tanggal check-in/out, jumlah malam, jumlah tamu, keperluan).
   - Mengelola status tindak lanjut (**Baru**, **Dihubungi**, **Deal / DP**, **Batal**), menyimpan catatan admin, mengekspor ke **CSV (Excel)**, serta memantau grafik minat klik WA per unit villa.
2. **Tema & Gaya Tombol (Pratinjau Langsung Skala Desktop 1280px & Mobile 375px):**
   - **Gaya Tombol:** Pilih antara **Statis (Warna Solid)** atau **Liquid Glass** (efek kaca transparan berkilau ala iOS modern).
   - **6 Preset Tema Siap Pakai** + **5 Pemilih Warna Bebas (Custom Hex)**, pasangan font Serif/Sans, dan kelengkungan sudut (*Sharp*, *Soft*, *Round*).
3. **Tata Letak & Urutan Section:**
   - Mengatur perataan Hero, kolom katalog desktop (Grid 2×2 atau 1 Kolom Lebar), kegelapan overlay Hero, serta urutan tampil dan on/off untuk 7 section halaman.
4. **Editor Teks Halaman & Promo:**
   - Mengaktifkan/menonaktifkan **Banner Pengumuman Promo** paling atas.
   - Mengedit seluruh teks **Hero**, **4 Kartu Keunggulan** beserta ikonnya, **Ulasan Tamu (Testimonials)**, dan **FAQ / Informasi Menginap**.
5. **Data 4 Unit Villa Privat & 4 Link Google Maps:**
   - Masing-masing unit berdiri sendiri-sendiri (tidak digabung), lengkap dengan area lokasi, kapasitas, jumlah kamar, foto sampul, galeri geser, fasilitas, wisata terdekat, dan link Google Maps masing-masing.
6. **Manajer Foto & Backup Sekali Klik:**
   - Galeri pengelolaan seluruh foto di `assets/uploads/` (indikator *Sedang Dipakai*, salin link, unggah banyak foto, hapus foto tidak terpakai) serta tombol **Unduh Backup (.json)** dan **Pulihkan dari File Backup (.json)**.
7. **Keamanan Berlapis:**
   - Hashing password `scrypt` + salt acak (*constant-time*), cookie sesi `HttpOnly` + `SameSite=Strict`, token anti-CSRF & cek `Origin`, *brute-force lockout* 15 menit, validasi *magic bytes* gambar, sanitasi skema anti-XSS, dan `Content-Security-Policy` ketat.
