/* =========================================================================
   VILLA TALENTA — FILE DATA / KONFIGURASI BAWAAN
   -------------------------------------------------------------------------
   Seluruh data ini dapat dikelola langsung dari Dashboard Admin (/admin).
   4 unit villa berdiri sendiri-sendiri (masing-masing punya lokasi & Maps).
   ========================================================================= */

(typeof window !== "undefined" ? window : globalThis).VILLA_CONFIG = {
  brand: {
    name: "Villa Talenta",
    tagline: "Batu, Jawa Timur",
    domain: "villatalenta.co.id",
    email: "halo@villatalenta.co.id",
  },

  whatsapp: "6289678992956",
  whatsappDisplay: "+62 896-7899-2956",
  priceNote: "Harga menyesuaikan weekday, weekend, dan jumlah tamu.",

  checkInTime: "14.00 WIB",
  checkOutTime: "12.00 WIB",

  // Banner Pengumuman / Promo di bagian paling atas (bisa dinyalakan/dimatikan dari Admin)
  promo: {
    enabled: false,
    badge: "Info & Promo",
    text: "Diskon khusus menginap weekday (Senin–Kamis). Hubungi admin untuk cek tanggal kosong!",
    ctaText: "Tanya Promo",
  },

  // Teks Hero Utama (bisa diedit penuh dari Admin)
  hero: {
    eyebrow: "Villa Keluarga · Kota Wisata Batu",
    headline: "Penginapan Nyaman untuk Keluarga & Rombongan di Sejuknya Kota Batu",
    subheadline:
      "Empat pilihan unit villa privat dengan air hangat dan parkir luas, hanya beberapa menit dari destinasi wisata favorit Batu.",
    primaryCta: "Lihat Pilihan Villa",
    secondaryCta: "Cek Ketersediaan",
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=2000&q=75",
    facts: [
      { value: "4", label: "unit villa privat" },
      { value: "6–20", label: "kapasitas tamu / unit" },
      { value: "2–5 km", label: "ke pusat wisata" },
    ],
  },

  // 4 Poin Keunggulan ("Kenapa Villa Talenta?")
  featuresSection: {
    eyebrow: "Keunggulan",
    title: "Kenapa Villa Talenta?",
    lead: "Kami mengutamakan kenyamanan tamu sejak sebelum tiba hingga waktu check-out.",
    items: [
      {
        icon: "parking",
        title: "Akses Mudah & Parkir Luas",
        text: "Jalan menuju setiap unit villa mudah dilalui mobil pribadi maupun rombongan dengan area parkir memadai.",
      },
      {
        icon: "pin",
        title: "Dekat Pusat Wisata Batu",
        text: "Hanya beberapa menit menuju Jatim Park, Museum Angkut, Alun-Alun Kota Batu, hingga Selecta.",
      },
      {
        icon: "hotwater",
        title: "Fasilitas Lengkap & Air Hangat",
        text: "Air hangat di kamar mandi, dapur siap pakai, Wi-Fi, dan perlengkapan menginap yang bersih serta terawat.",
      },
      {
        icon: "shield",
        title: "Pemesanan Mudah & Transparan",
        text: "Cukup konsultasi via WhatsApp. Admin menjelaskan ketersediaan dan rincian harga di awal tanpa biaya tersembunyi.",
      },
    ],
  },

  bookingImage: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=75",

  // Link Google Maps masing-masing untuk 4 unit villa berdiri sendiri
  maps: {
    villa1: "https://maps.google.com/?q=Kota+Batu+Jawa+Timur",
    villa2: "https://maps.google.com/?q=Museum+Angkut+Batu",
    villa3: "https://maps.google.com/?q=Jatim+Park+3+Batu",
    villa4: "https://maps.google.com/?q=Selecta+Kota+Batu",
  },

  social: [
    { name: "Instagram", icon: "instagram", url: "https://instagram.com/villatalenta" },
    { name: "Facebook", icon: "facebook", url: "https://facebook.com/villatalenta" },
    { name: "TikTok", icon: "tiktok", url: "https://tiktok.com/@villatalenta" },
  ],

  // 4 Unit Villa (masing-masing berdiri sendiri / privat)
  villas: [
    {
      id: "villa-1",
      name: "Villa Talenta 1",
      area: "Kawasan Ngaglik, Kota Batu",
      capacity: "15–20 tamu",
      bedrooms: 5,
      bathrooms: 3,
      summary:
        "Villa privat berkapasitas besar dengan ruang keluarga lapang dan taman asri, sangat nyaman untuk liburan keluarga besar.",
      cover: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=75",
      gallery: [
        "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=75",
        "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=75",
        "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=75",
        "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=1400&q=75",
      ],
      facilities: [
        { icon: "bed", label: "5 kamar tidur" },
        { icon: "bath", label: "3 kamar mandi" },
        { icon: "hotwater", label: "Air hangat" },
        { icon: "wifi", label: "Wi-Fi" },
        { icon: "tv", label: "Smart TV" },
        { icon: "kitchen", label: "Dapur lengkap" },
        { icon: "bbq", label: "Area BBQ" },
        { icon: "parking", label: "Parkir 4–5 mobil" },
      ],
      nearby: [
        { name: "Museum Angkut", distance: "± 2 km" },
        { name: "Alun-Alun Kota Batu", distance: "± 2,5 km" },
        { name: "Jatim Park 1", distance: "± 3 km" },
      ],
      mapsKey: "villa1",
    },
    {
      id: "villa-2",
      name: "Villa Talenta 2",
      area: "Kawasan Temas, Kota Batu",
      capacity: "12–15 tamu",
      bedrooms: 4,
      bathrooms: 3,
      summary:
        "Unit tenang dengan balkon pandang pegunungan dan ruang berkumpul hangat, pas untuk keluarga maupun rekan kerja.",
      cover: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=75",
      gallery: [
        "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1400&q=75",
        "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1400&q=75",
        "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1400&q=75",
        "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1400&q=75",
      ],
      facilities: [
        { icon: "bed", label: "4 kamar tidur" },
        { icon: "bath", label: "3 kamar mandi" },
        { icon: "hotwater", label: "Air hangat" },
        { icon: "wifi", label: "Wi-Fi" },
        { icon: "tv", label: "Smart TV" },
        { icon: "kitchen", label: "Dapur lengkap" },
        { icon: "mountain", label: "Teras view gunung" },
        { icon: "parking", label: "Parkir 3–4 mobil" },
      ],
      nearby: [
        { name: "Jatim Park 2", distance: "± 2,5 km" },
        { name: "Eco Green Park", distance: "± 2,5 km" },
        { name: "Alun-Alun Kota Batu", distance: "± 3,5 km" },
      ],
      mapsKey: "villa2",
    },
    {
      id: "villa-3",
      name: "Villa Talenta 3",
      area: "Kawasan Oro-Oro Ombo, Batu",
      capacity: "8–10 tamu",
      bedrooms: 3,
      bathrooms: 2,
      summary:
        "Villa hangat dan privat di koridor wisata utama, hanya beberapa menit dari Jatim Park 3 dan Batu Night Spectacular.",
      cover: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=75",
      gallery: [
        "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1400&q=75",
        "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1400&q=75",
        "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=75",
      ],
      facilities: [
        { icon: "bed", label: "3 kamar tidur" },
        { icon: "bath", label: "2 kamar mandi" },
        { icon: "hotwater", label: "Air hangat" },
        { icon: "wifi", label: "Wi-Fi" },
        { icon: "tv", label: "Smart TV" },
        { icon: "kitchen", label: "Dapur" },
        { icon: "garden", label: "Taman" },
        { icon: "parking", label: "Parkir 2–3 mobil" },
      ],
      nearby: [
        { name: "Batu Night Spectacular", distance: "± 1,8 km" },
        { name: "Jatim Park 3", distance: "± 2,5 km" },
        { name: "Jatim Park 2", distance: "± 2,2 km" },
      ],
      mapsKey: "villa3",
    },
    {
      id: "villa-4",
      name: "Villa Talenta 4",
      area: "Kawasan Bumiaji, Batu",
      capacity: "6–8 tamu",
      bedrooms: 3,
      bathrooms: 2,
      summary:
        "Suasana sejuk khas pegunungan dengan udara segar dan akses dekat ke Selecta serta wisata petik apel Bumiaji.",
      cover: "https://images.unsplash.com/photo-1449844908441-8829872d2607?auto=format&fit=crop&w=1200&q=75",
      gallery: [
        "https://images.unsplash.com/photo-1449844908441-8829872d2607?auto=format&fit=crop&w=1400&q=75",
        "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=75",
        "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1400&q=75",
      ],
      facilities: [
        { icon: "bed", label: "3 kamar tidur" },
        { icon: "bath", label: "2 kamar mandi" },
        { icon: "hotwater", label: "Air hangat" },
        { icon: "wifi", label: "Wi-Fi" },
        { icon: "tv", label: "TV" },
        { icon: "kitchen", label: "Dapur" },
        { icon: "mountain", label: "View pegunungan" },
        { icon: "parking", label: "Parkir 2 mobil" },
      ],
      nearby: [
        { name: "Petik Apel Bumiaji", distance: "± 2 km" },
        { name: "Taman Rekreasi Selecta", distance: "± 4 km" },
        { name: "Alun-Alun Kota Batu", distance: "± 5 km" },
      ],
      mapsKey: "villa4",
    },
  ],

  // Ulasan Tamu (bisa ditambah / diedit / disembunyikan dari Admin)
  testimonials: {
    eyebrow: "Cerita Tamu",
    title: "Kesan Mereka yang Pernah Menginap",
    lead: "Kenyamanan dan kebersihan villa selalu menjadi prioritas utama kami untuk setiap keluarga dan rombongan.",
    items: [
      {
        name: "Keluarga Ibu Ratna",
        origin: "Surabaya · Menginap di Villa Talenta 1",
        quote: "Villanya bersih sekali, ruang keluarganya luas jadi anak-anak dan orang tua bisa kumpul nyaman. Air hangat lancar meski udara Batu malam hari dingin.",
      },
      {
        name: "Bapak Hendra & Rekan",
        origin: "Sidoarjo · Menginap di Villa Talenta 2",
        quote: "Akses jalan mudah, parkiran lega untuk beberapa mobil, dan pemandangan pagi dari terasnya segar sekali. Admin WA juga sangat responsif.",
      },
      {
        name: "Keluarga Mas Dimas",
        origin: "Jakarta · Menginap di Villa Talenta 3",
        quote: "Lokasinya strategis dekat ke Jatim Park dan BNS, tidak habis waktu di jalan. Dapur lengkap jadi mudah menyiapkan sarapan untuk anak-anak.",
      },
    ],
  },

  // Pertanyaan Umum & Tata Tertib Menginap (FAQ)
  faq: {
    eyebrow: "Informasi Menginap",
    title: "Pertanyaan yang Sering Diajukan",
    lead: "Beberapa hal penting seputar pemesanan dan kenyamanan bersama selama menginap di Villa Talenta.",
    items: [
      {
        q: "Bagaimana cara memesan dan mengamankan tanggal menginap?",
        a: "Silakan isi formulir cek ketersediaan atau klik tombol WhatsApp. Admin kami akan mengonfirmasi ketersediaan tanggal dan rincian harga, lalu jadwal dikunci setelah pembayaran tanda jadi (DP) terkonfirmasi.",
      },
      {
        q: "Jam berapa waktu Check-in dan Check-out?",
        a: "Waktu check-in mulai pukul 14.00 WIB dan check-out maksimal pukul 12.00 WIB agar tim kami dapat menyiapkan kebersihan villa secara menyeluruh.",
      },
      {
        q: "Apakah peralatan masak dan air hangat sudah tersedia?",
        a: "Ya, seluruh unit Villa Talenta sudah dilengkapi kamar mandi dengan pemanas air (water heater), dapur, peralatan masak & makan dasar, serta Wi-Fi.",
      },
      {
        q: "Apakah setiap villa disewakan secara privat (satu rumah penuh)?",
        a: "Benar. Setiap unit disewakan satu rumah penuh (private villa) hanya untuk rombongan Anda sendiri, tidak digabung dengan tamu lain.",
      },
    ],
  },

  purposes: ["Keluarga", "Gathering Kantor", "Acara Sekolah"],

  /* Pengaturan tampilan (bisa diubah dari dashboard admin /admin) */
  appearance: {
    preset: "classic",
    colors: { bg: "#faf8f5", sand: "#efeae1", ink: "#2c221e", bronze: "#7a5638", dark: "#2c221e" },
    fontSerif: "Playfair Display",
    fontSans: "Plus Jakarta Sans",
    buttonStyle: "glass",
    radius: "soft",
    heroAlign: "left",
    heroOverlay: 1,
    catalogColumns: 2,
    sections: [
      { id: "hero", visible: true },
      { id: "villa", visible: true },
      { id: "keunggulan", visible: true },
      { id: "ulasan", visible: true },
      { id: "pesan", visible: true },
      { id: "faq", visible: true },
      { id: "lokasi", visible: true },
    ],
  },
};
