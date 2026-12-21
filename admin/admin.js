/* =========================================================================
   VILLA TALENTA — ADMIN DASHBOARD LOGIC (v2.5)
   ========================================================================= */
(function () {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* --------------------------- PRESET TEMA --------------------------- */
  const PRESETS = [
    { id: "classic", name: "warm bronze", desc: "Bawaan(ikut tema poster)", colors: { bg: "#faf8f5", sand: "#efeae1", ink: "#2c221e", bronze: "#7a5638", dark: "#2c221e" } },
    { id: "pine", name: "pinus", desc: "", colors: { bg: "#f6f8f5", sand: "#e6ece4", ink: "#1c2821", bronze: "#355e47", dark: "#18241d" } },
    { id: "terracotta", name: "terracotta", desc: "", colors: { bg: "#fbf7f3", sand: "#f2e6dc", ink: "#2e1f1a", bronze: "#a45136", dark: "#2b1b16" } },
    { id: "royal", name: "Malam Pegunungan", desc: "", colors: { bg: "#f7f8fa", sand: "#e8ecf2", ink: "#192231", bronze: "#2f4d73", dark: "#141c29" } },
    { id: "espresso", name: "malam klasik (gelap)", desc: "", colors: { bg: "#191513", sand: "#251f1c", ink: "#f3ece4", bronze: "#c99b6d", dark: "#100d0c" } },
    { id: "teak", name: "kayu jati jawa", desc: "", colors: { bg: "#f8f4ec", sand: "#ebe2d2", ink: "#281e15", bronze: "#6b4423", dark: "#211810" } },
  ];

  const SECTION_LABELS = {
    hero: "Hero Utama (Selalu Tampil)",
    villa: "Katalog 4 Unit Villa Privat",
    keunggulan: "Keunggulan (Kenapa Villa Talenta?)",
    ulasan: "Ulasan Tamu (Testimonials)",
    faq: "FAQ & Informasi Menginap",
    lokasi: "Kartu 4 Titik Lokasi & Maps",
  };

  const FACILITY_ICONS = [
    ["bed", "Tempat Tidur"], ["bath", "Kamar Mandi"], ["hotwater", "Air Hangat"],
    ["wifi", "Wi-Fi"], ["tv", "TV"], ["kitchen", "Dapur"], ["parking", "Parkir"],
    ["bbq", "BBQ"], ["garden", "Taman"], ["pool", "Kolam Renang"],
    ["karaoke", "Karaoke"], ["family", "Keluarga"], ["mountain", "View Gunung"],
    ["ac", "AC"], ["coffee", "Kopi/Teh"],
    ["pin", "Pin Lokasi"], ["shield", "Perisai Aman"], ["clock", "Jam"], ["tag", "Label Harga"],
  ];

  const TAB_META = {
    overview: ["Beranda & Statistik WA", "Pantau statistik minat klik tombol WhatsApp pengunjung pada masing-masing unit villa."],
    appearance: ["Tema & Gaya Tombol", "Sesuaikan palet warna, tipografi, dan efek tombol (Statis vs Liquid Glass)."],
    layout: ["Tata Letak & Urutan", "Atur perataan hero, kolom katalog, serta urutan dan visibilitas 6 section."],
    content: ["Teks Halaman & Promo", "Edit banner promo atas, teks Hero, 4 poin keunggulan, ulasan tamu, dan FAQ."],
    villas: ["Data 4 Unit Villa", "Ubah nama, kawasan, kapasitas, foto galeri, fasilitas, dan wisata terdekat tiap unit."],
    general: ["Kontak, Foto & Maps", "Nomor WhatsApp admin, jam check-in/out, 4 link Google Maps, dan foto halaman."],
    media: ["Manajer Foto & Backup", "Kelola koleksi foto yang diunggah ke server serta unduh/pulihkan backup JSON."],
    security: ["Keamanan & Akun", "Ganti password pengelola dan kelola pengaturan bawaan sistem."],
  };

  let csrf = "";
  let cfg = null;
  let leadsData = { clicks: {}, items: [] };
  let activeVillaIdx = 0;
  let dirty = false;
  let previewMode = "desktop";

  /* --------------------------- STATUS KONEKSI & API --------------------------- */
  let toastTimer;
  function toast(msg, kind = "") {
    const el = $("#toast");
    el.textContent = msg;
    el.className = "toast" + (kind ? " " + kind : "");
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 4200);
  }

  function setOnlineStatus(online) {
    const pill = $("#connPill");
    if (!pill) return;
    pill.classList.toggle("online", online);
    pill.classList.toggle("offline", !online);
    pill.textContent = online ? "● Server Aktif" : "● Server Terputus";
  }

  function friendlyErr(err) {
    const m = String(err && err.message ? err.message : err);
    if (/failed to fetch|networkerror|load failed/i.test(m)) {
      setOnlineStatus(false);
      return "Koneksi ke server terputus. Pastikan 'node server.js' sedang berjalan di terminal (bukan Live Server VS Code).";
    }
    return m;
  }

  function markDirty(flag = true) {
    dirty = flag;
    $("#dirtyBadge").hidden = !dirty;
    const mobBar = $("#mobileSaveBar");
    if (mobBar) mobBar.hidden = !dirty;
  }

  async function api(url, opts = {}) {
    const headers = Object.assign({}, opts.headers);
    if (csrf && opts.method && opts.method !== "GET") headers["X-CSRF-Token"] = csrf;
    if (opts.json !== undefined) {
      headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(opts.json);
    }
    let res;
    try {
      res = await fetch(url, Object.assign({}, opts, { headers, credentials: "same-origin" }));
      setOnlineStatus(true);
    } catch (netErr) {
      throw new Error(friendlyErr(netErr));
    }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && !url.endsWith("/api/login")) {
      showLogin("Sesi berakhir. Silakan masuk kembali.");
      throw new Error("Sesi berakhir");
    }
    if (!res.ok) throw new Error(data.error || `Permintaan gagal (${res.status})`);
    return data;
  }

  // Heartbeat ringan setiap 20 detik agar tahu bila server mati/nyala kembali
  setInterval(async () => {
    if ($("#appShell").hidden) return;
    try {
      const r = await fetch("/api/session", { credentials: "same-origin", cache: "no-store" });
      setOnlineStatus(r.ok);
    } catch {
      setOnlineStatus(false);
    }
  }, 20000);

  /* --------------------------- AUTH FLOW --------------------------- */
  function showLogin(errMsg) {
    csrf = "";
    $("#appShell").hidden = true;
    $("#loginScreen").hidden = false;
    const err = $("#loginErr");
    if (errMsg) { err.textContent = errMsg; err.hidden = false; } else { err.hidden = true; }
  }

  async function enterDashboard(user) {
    $("#loginScreen").hidden = true;
    $("#appShell").hidden = false;
    $("#adminUserLabel").textContent = user || "admin";
    cfg = await api("/api/config");
    renderAll();
    markDirty(false);
    fitPreviewScale();
    loadStats();
  }

  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#loginBtn");
    const err = $("#loginErr");
    err.hidden = true;
    btn.disabled = true;
    try {
      const r = await api("/api/login", {
        method: "POST",
        json: { username: $("#lUser").value.trim(), password: $("#lPass").value },
      });
      csrf = r.csrf;
      $("#lPass").value = "";
      await enterDashboard(r.user);
    } catch (ex) {
      err.textContent = friendlyErr(ex);
      err.hidden = false;
    } finally {
      btn.disabled = false;
    }
  });

  $("#logoutBtn").addEventListener("click", async () => {
    try { await api("/api/logout", { method: "POST" }); } catch { }
    showLogin();
  });

  /* ------------------- NAVIGATION & MOBILE DRAWER / QUICK-TABS ------------------- */
  const sidebar = $("#sidebar");
  const sidebarBackdrop = $("#sidebarBackdrop");
  const mobileMenuBtn = $("#mobileMenuBtn");

  function setDrawer(open) {
    if (!sidebar) return;
    sidebar.classList.toggle("open", open);
    if (sidebarBackdrop) sidebarBackdrop.hidden = !open;
    document.body.classList.toggle("drawer-lock", open);
    if (mobileMenuBtn) mobileMenuBtn.setAttribute("aria-expanded", String(open));
  }

  if (mobileMenuBtn) mobileMenuBtn.addEventListener("click", () => setDrawer(!sidebar.classList.contains("open")));
  if ($("#sidebarCloseBtn")) $("#sidebarCloseBtn").addEventListener("click", () => setDrawer(false));
  if (sidebarBackdrop) sidebarBackdrop.addEventListener("click", () => setDrawer(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      setDrawer(false);
      $("#previewPane").classList.remove("mob-open");
    }
  });

  function switchTab(tab) {
    if (!TAB_META[tab]) return;
    $$(".nav-item", $("#sideNav")).forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    $$(".qtab", $("#mobileQuickTabs")).forEach((b) => {
      const active = b.dataset.tab === tab;
      b.classList.toggle("active", active);
      if (active && b.offsetParent !== null) {
        b.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }
    });
    $$(".tab-pane").forEach((p) => { p.hidden = p.dataset.pane !== tab; });
    const [t, d] = TAB_META[tab];
    $("#tabTitle").textContent = t;
    $("#tabDesc").textContent = d;
    setDrawer(false);
    if (window.innerWidth <= 860) window.scrollTo({ top: 0, behavior: "smooth" });
    if (tab === "overview") loadStats();
    if (tab === "media") loadMedia();
  }

  $("#sideNav").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tab]");
    if (btn) switchTab(btn.dataset.tab);
  });

  if ($("#mobileQuickTabs")) {
    $("#mobileQuickTabs").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-tab]");
      if (btn) switchTab(btn.dataset.tab);
    });
  }

  /* --------------- PRATINJAU LANGSUNG (TRUE 1280px DESKTOP SCALE) --------------- */
  const frame = $("#previewFrame");
  const stage = $("#previewStage");
  const viewport = $("#previewViewport");

  function fitPreviewScale() {
    if (!stage || !viewport || stage.offsetParent === null) return;
    if (previewMode === "mobile") {
      stage.classList.add("is-mobile");
      viewport.removeAttribute("style");
      frame.removeAttribute("style");
      $("#previewResLabel").textContent = "(375px Mobile)";
      return;
    }
    stage.classList.remove("is-mobile");
    $("#previewResLabel").textContent = "(1280px Desktop)";
    const pad = 24;
    const availW = Math.max(260, stage.clientWidth - pad);
    const availH = Math.max(300, stage.clientHeight - pad);
    const deskW = 1280;
    const scale = Math.min(1, availW / deskW);
    const scaledH = Math.floor(availH / scale);
    viewport.style.width = Math.floor(deskW * scale) + "px";
    viewport.style.height = availH + "px";
    frame.style.width = deskW + "px";
    frame.style.height = scaledH + "px";
    frame.style.transform = `scale(${scale})`;
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(() => fitPreviewScale()).observe(stage);
  } else {
    window.addEventListener("resize", fitPreviewScale);
  }

  function pushAppearancePreview() {
    if (!cfg) return;
    try {
      const w = frame.contentWindow;
      if (w && typeof w.__applyAppearance === "function") {
        w.__applyAppearance(cfg.appearance);
      }
    } catch { }
  }
  frame.addEventListener("load", () => {
    fitPreviewScale();
    pushAppearancePreview();
  });

  function syncPreviewToggleLabel() {
    const isNarrow = window.innerWidth <= 1140;
    const btn = $("#togglePreviewBtn");
    if (!btn) return;
    if (isNarrow) {
      btn.textContent = $("#previewPane").classList.contains("mob-open") ? "Tutup Pratinjau" : "Lihat Pratinjau";
    } else {
      const hidden = $("#contentSplit").classList.contains("no-preview");
      btn.textContent = hidden ? "Tampilkan Pratinjau" : "Sembunyikan Pratinjau";
    }
  }
  window.addEventListener("resize", () => {
    if (window.innerWidth > 860) setDrawer(false);
    if (window.innerWidth > 1140) $("#previewPane").classList.remove("mob-open");
    syncPreviewToggleLabel();
  });
  syncPreviewToggleLabel();

  $("#togglePreviewBtn").addEventListener("click", () => {
    if (window.innerWidth <= 1140) {
      const pane = $("#previewPane");
      const open = !pane.classList.contains("mob-open");
      pane.classList.toggle("mob-open", open);
      if (open && window.innerWidth < 768) {
        previewMode = "mobile";
        $$(".dev-btn[data-dev]").forEach((x) => x.classList.toggle("active", x.dataset.dev === "mobile"));
      }
      syncPreviewToggleLabel();
      if (open) setTimeout(fitPreviewScale, 40);
      return;
    }
    const split = $("#contentSplit");
    const hidden = split.classList.toggle("no-preview");
    syncPreviewToggleLabel();
    if (!hidden) setTimeout(fitPreviewScale, 50);
  });

  if ($("#closePreviewMobileBtn")) {
    $("#closePreviewMobileBtn").addEventListener("click", () => {
      $("#previewPane").classList.remove("mob-open");
      syncPreviewToggleLabel();
    });
  }

  $$(".dev-btn[data-dev]").forEach((b) => {
    b.addEventListener("click", () => {
      $$(".dev-btn[data-dev]").forEach((x) => x.classList.toggle("active", x === b));
      previewMode = b.dataset.dev;
      fitPreviewScale();
    });
  });

  $("#reloadPreviewBtn").addEventListener("click", () => {
    frame.contentWindow.location.reload();
  });

  /* --------------------------- TAB 0: BERANDA & LEADS --------------------------- */
  async function loadStats() {
    try {
      leadsData = await api("/api/admin/stats");
      renderOverview();
    } catch (ex) {
      toast(friendlyErr(ex), "err");
    }
  }

  function renderOverview() {
    const c = leadsData.clicks || {};
    const items = leadsData.items || [];
    const totalClicks = Object.keys(c).filter((k) => k !== "form").reduce((s, k) => s + (Number(c[k]) || 0), 0);
    const newCount = items.filter((x) => x.status === "baru").length;

    $("#kpiClicks").textContent = totalClicks;
    if ($("#kpiLeads")) $("#kpiLeads").textContent = items.length;
    if ($("#kpiNewLeads")) $("#kpiNewLeads").textContent = newCount;

    const pill = $("#newLeadsBadge");
    if (pill) {
      pill.textContent = newCount;
      pill.hidden = true;
    }

    // Cari villa paling diminati
    const vScores = (cfg ? cfg.villas : []).map((v) => ({ name: v.name, id: v.id, n: Number(c[v.id]) || 0 }));
    vScores.sort((a, b) => b.n - a.n);
    if (vScores.length && vScores[0].n > 0) {
      $("#kpiTopVilla").textContent = vScores[0].name;
      $("#kpiTopCount").textContent = `${vScores[0].n} klik minat`;
    } else {
      $("#kpiTopVilla").textContent = "Belum ada data";
      $("#kpiTopCount").textContent = "Menunggu klik pengunjung";
    }

    // Grafik batang
    const rows = [
      ...(cfg ? cfg.villas : []).map((v) => ({ label: v.name, val: Number(c[v.id]) || 0 })),
      { label: "Banner Promo", val: Number(c.promo) || 0 },
      { label: "Tombol WA Umum", val: Number(c.general) || 0 },
    ];
    const maxVal = Math.max(1, ...rows.map((r) => r.val));
    $("#clickChart").innerHTML = rows.map((r) => `
      <div class="bar-row">
        <span>${esc(r.label)}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.round((r.val / maxVal) * 100)}%"></div></div>
        <span class="bar-num">${r.val}</span>
      </div>
    `).join("");

    renderLeadsList();
  }

  function renderLeadsList() {
    const box = $("#leadsContainer");
    if (!box) return;
    const filterEl = $("#leadFilter");
    const filter = filterEl ? filterEl.value : "all";
    const all = leadsData.items || [];
    const list = filter === "all" ? all : all.filter((x) => x.status === filter);

    if (!list.length) {
      box.innerHTML = `<div class="empty-state">Belum ada data calon tamu.</div>`;
      return;
    }

    box.innerHTML = `<div class="lead-list">` + list.map((it) => {
      const dt = it.createdAt ? new Date(it.createdAt).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
      return `
      <div class="lead-item" data-lid="${esc(it.id)}">
        <div class="lead-top">
          <div>
            <span class="lead-name">${esc(it.name)}</span>
            <span class="muted"> · ${esc(dt)}</span>
          </div>
          <select class="status-select st-${esc(it.status)}" data-lead-status="${esc(it.id)}">
            <option value="baru" ${it.status === "baru" ? "selected" : ""}>● Baru</option>
            <option value="dihubungi" ${it.status === "dihubungi" ? "selected" : ""}>● Dihubungi</option>
            <option value="deal" ${it.status === "deal" ? "selected" : ""}>✓ Deal / DP</option>
            <option value="batal" ${it.status === "batal" ? "selected" : ""}>× Batal</option>
          </select>
        </div>
        <div class="lead-meta">
          <span>Unit: <strong>${esc(it.villa)}</strong></span>
          <span>Check-in: <strong>${esc(it.checkin)}</strong> → <strong>${esc(it.checkout)}</strong> (${Number(it.nights)} malam)</span>
          <span>Tamu: <strong>± ${Number(it.guests)} orang</strong></span>
          <span>Keperluan: <strong>${esc(it.purpose)}</strong></span>
        </div>
        <div class="lead-bottom">
          <input type="text" class="lead-note" data-lead-note="${esc(it.id)}" value="${esc(it.note || "")}" placeholder="Tambahkan catatan admin (mis. Nomor HP / nominal DP)…" />
          <button type="button" class="btn btn-outline btn-sm" data-save-note="${esc(it.id)}">Simpan Catatan</button>
          <button type="button" class="icon-btn" data-del-lead="${esc(it.id)}" title="Hapus entri">×</button>
        </div>
      </div>`;
    }).join("") + `</div>`;
  }

  if ($("#leadFilter")) $("#leadFilter").addEventListener("change", renderLeadsList);
  $("#refreshStatsBtn").addEventListener("click", loadStats);
  $("#resetClicksBtn").addEventListener("click", async () => {
    if (!confirm("Reset seluruh angka penghitung klik WA ke 0?")) return;
    try {
      const r = await api("/api/admin/leads", { method: "PATCH", json: { action: "reset_clicks" } });
      leadsData = r.leads;
      renderOverview();
      toast("Statistik klik berhasil direset", "ok");
    } catch (ex) { toast(friendlyErr(ex), "err"); }
  });

  if ($("#leadsContainer")) $("#leadsContainer").addEventListener("change", async (e) => {
    const sel = e.target.closest("[data-lead-status]");
    if (!sel) return;
    try {
      const r = await api("/api/admin/leads", {
        method: "PATCH",
        json: { action: "update", id: sel.dataset.leadStatus, status: sel.value },
      });
      leadsData = r.leads;
      renderOverview();
      toast("Status tamu diperbarui", "ok");
    } catch (ex) { toast(friendlyErr(ex), "err"); }
  });

  if ($("#leadsContainer")) $("#leadsContainer").addEventListener("click", async (e) => {
    const saveBtn = e.target.closest("[data-save-note]");
    if (saveBtn) {
      const id = saveBtn.dataset.saveNote;
      const inp = $(`[data-lead-note="${id}"]`);
      try {
        const r = await api("/api/admin/leads", {
          method: "PATCH",
          json: { action: "update", id, note: inp ? inp.value : "" },
        });
        leadsData = r.leads;
        toast("Catatan tersimpan", "ok");
      } catch (ex) { toast(friendlyErr(ex), "err"); }
      return;
    }
    const delBtn = e.target.closest("[data-del-lead]");
    if (delBtn) {
      if (!confirm("Hapus data calon tamu ini dari rekap?")) return;
      try {
        const r = await api("/api/admin/leads", {
          method: "PATCH",
          json: { action: "delete", id: delBtn.dataset.delLead },
        });
        leadsData = r.leads;
        renderOverview();
        toast("Data dihapus", "ok");
      } catch (ex) { toast(friendlyErr(ex), "err"); }
    }
  });

  if ($("#exportCsvBtn")) $("#exportCsvBtn").addEventListener("click", () => {
    const items = leadsData.items || [];
    if (!items.length) return toast("Belum ada data untuk diekspor", "err");
    const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = ["Waktu", "Nama", "Pilihan Villa", "Check-in", "Check-out", "Malam", "Jumlah Tamu", "Keperluan", "Status", "Catatan"];
    const lines = [header.join(",")].concat(items.map((x) =>
      [x.createdAt, x.name, x.villa, x.checkin, x.checkout, x.nights, x.guests, x.purpose, x.status, x.note].map(q).join(",")
    ));
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `rekap-tamu-villa-talenta-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  /* --------------------------- TAB 1: APPEARANCE --------------------------- */
  function renderPresets() {
    $("#presetGrid").innerHTML = PRESETS.map((p) => `
      <button type="button" class="preset-btn ${cfg.appearance.preset === p.id ? "active" : ""}" data-preset="${esc(p.id)}">
        <div class="swatches">
          <span style="background:${esc(p.colors.bg)}"></span>
          <span style="background:${esc(p.colors.sand)}"></span>
          <span style="background:${esc(p.colors.bronze)}"></span>
          <span style="background:${esc(p.colors.ink)}"></span>
        </div>
        <strong>${esc(p.name)}</strong>
        <small>${esc(p.desc)}</small>
      </button>
    `).join("");
  }

  function syncColorInputs() {
    const cols = cfg.appearance.colors;
    Object.keys(cols).forEach((k) => {
      const picker = $(`[data-color="${k}"]`);
      const txt = $(`[data-color-hex="${k}"]`);
      if (picker) picker.value = cols[k];
      if (txt) txt.value = cols[k];
    });
  }

  function renderAppearanceTab() {
    const a = cfg.appearance;
    $$('input[name="buttonStyle"]').forEach((r) => { r.checked = r.value === a.buttonStyle; });
    $$('input[name="radius"]').forEach((r) => { r.checked = r.value === a.radius; });
    $("#fSerif").value = a.fontSerif;
    $("#fSans").value = a.fontSans;
    renderPresets();
    syncColorInputs();
  }

  $("#presetGrid").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-preset]");
    if (!btn) return;
    const p = PRESETS.find((x) => x.id === btn.dataset.preset);
    if (!p) return;
    cfg.appearance.preset = p.id;
    cfg.appearance.colors = Object.assign({}, p.colors);
    renderPresets(); syncColorInputs(); markDirty(); pushAppearancePreview();
  });

  $$("[data-color]").forEach((inp) => {
    inp.addEventListener("input", () => {
      const k = inp.dataset.color;
      cfg.appearance.colors[k] = inp.value.toLowerCase();
      cfg.appearance.preset = "custom";
      $(`[data-color-hex="${k}"]`).value = inp.value.toLowerCase();
      renderPresets(); markDirty(); pushAppearancePreview();
    });
  });

  $$("[data-color-hex]").forEach((inp) => {
    inp.addEventListener("input", () => {
      const v = inp.value.trim();
      if (/^#[0-9a-f]{6}$/i.test(v)) {
        const k = inp.dataset.colorHex;
        cfg.appearance.colors[k] = v.toLowerCase();
        cfg.appearance.preset = "custom";
        $(`[data-color="${k}"]`).value = v.toLowerCase();
        renderPresets(); markDirty(); pushAppearancePreview();
      }
    });
  });

  $$('input[name="buttonStyle"]').forEach((r) => {
    r.addEventListener("change", () => { if (r.checked) { cfg.appearance.buttonStyle = r.value; markDirty(); pushAppearancePreview(); } });
  });
  $$('input[name="radius"]').forEach((r) => {
    r.addEventListener("change", () => { if (r.checked) { cfg.appearance.radius = r.value; markDirty(); pushAppearancePreview(); } });
  });
  $("#fSerif").addEventListener("change", (e) => { cfg.appearance.fontSerif = e.target.value; markDirty(); pushAppearancePreview(); });
  $("#fSans").addEventListener("change", (e) => { cfg.appearance.fontSans = e.target.value; markDirty(); pushAppearancePreview(); });

  /* --------------------------- TAB 2: LAYOUT --------------------------- */
  function renderSectionSorter() {
    const secs = cfg.appearance.sections;
    $("#sectionSorter").innerHTML = secs.map((s, i) => `
      <li class="sorter-item" data-idx="${i}">
        <div class="sorter-left">
          <span class="sorter-idx">${i + 1}</span>
          <span>${esc(SECTION_LABELS[s.id] || s.id)}</span>
        </div>
        <div class="sorter-controls">
          ${s.id === "hero" ? "" : `
            <label class="vis-toggle">
              <input type="checkbox" data-sec-vis="${i}" ${s.visible !== false ? "checked" : ""} />
              Tampilkan
            </label>
          `}
          <button type="button" class="icon-btn" data-sec-move="-1" data-i="${i}" ${i === 0 ? "disabled" : ""} title="Naikkan">↑</button>
          <button type="button" class="icon-btn" data-sec-move="1" data-i="${i}" ${i === secs.length - 1 ? "disabled" : ""} title="Turunkan">↓</button>
        </div>
      </li>
    `).join("");
  }

  function renderLayoutTab() {
    const a = cfg.appearance;
    $$('input[name="heroAlign"]').forEach((r) => { r.checked = r.value === a.heroAlign; });
    $$('input[name="catalogColumns"]').forEach((r) => { r.checked = Number(r.value) === Number(a.catalogColumns); });
    $("#rOverlay").value = a.heroOverlay;
    $("#overlayVal").textContent = Math.round(a.heroOverlay * 100) + "%";
    renderSectionSorter();
  }

  $$('input[name="heroAlign"]').forEach((r) => {
    r.addEventListener("change", () => { if (r.checked) { cfg.appearance.heroAlign = r.value; markDirty(); pushAppearancePreview(); } });
  });
  $$('input[name="catalogColumns"]').forEach((r) => {
    r.addEventListener("change", () => { if (r.checked) { cfg.appearance.catalogColumns = Number(r.value); markDirty(); pushAppearancePreview(); } });
  });
  $("#rOverlay").addEventListener("input", (e) => {
    cfg.appearance.heroOverlay = Number(e.target.value);
    $("#overlayVal").textContent = Math.round(cfg.appearance.heroOverlay * 100) + "%";
    markDirty(); pushAppearancePreview();
  });

  $("#sectionSorter").addEventListener("click", (e) => {
    const mv = e.target.closest("[data-sec-move]");
    if (!mv) return;
    const i = Number(mv.dataset.i), dir = Number(mv.dataset.secMove);
    const arr = cfg.appearance.sections, j = i + dir;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    renderSectionSorter(); markDirty(); pushAppearancePreview();
  });

  $("#sectionSorter").addEventListener("change", (e) => {
    const cb = e.target.closest("[data-sec-vis]");
    if (!cb) return;
    cfg.appearance.sections[Number(cb.dataset.secVis)].visible = cb.checked;
    markDirty(); pushAppearancePreview();
  });

  /* --------------------- TAB 3: EDITOR TEKS HALAMAN & PROMO --------------------- */
  const iconOptionsHtml = (cur) => FACILITY_ICONS.map(([id, lbl]) =>
    `<option value="${id}" ${cur === id ? "selected" : ""}>${lbl}</option>`).join("");

  function renderContentTab() {
    // Promo
    const pr = cfg.promo || (cfg.promo = { enabled: false, badge: "Promo", text: "", ctaText: "Tanya Promo" });
    $("#prEnabled").checked = !!pr.enabled;
    $("#prBadge").value = pr.badge || "";
    $("#prCta").value = pr.ctaText || "";
    $("#prText").value = pr.text || "";

    // Hero
    const h = cfg.hero || {};
    $("#hEye").value = h.eyebrow || "";
    $("#hHead").value = h.headline || "";
    $("#hSub").value = h.subheadline || "";
    $("#hBtn1").value = h.primaryCta || "";
    $("#hBtn2").value = h.secondaryCta || "";
    $("#heroFactsEditor").innerHTML = (h.facts || []).map((f, i) => `
      <div class="mini-row">
        <input type="text" style="width:110px" data-hfact-val="${i}" value="${esc(f.value)}" placeholder="Angka" />
        <input type="text" class="grow" data-hfact-lbl="${i}" value="${esc(f.label)}" placeholder="Keterangan" />
      </div>
    `).join("");

    // Keunggulan
    const fs = cfg.featuresSection || {};
    $("#ftTitle").value = fs.title || "";
    $("#ftLead").value = fs.lead || "";
    $("#featuresEditor").innerHTML = (fs.items || []).map((it, i) => `
      <div class="subcard">
        <div class="subcard-head"><span>Kartu Keunggulan #${i + 1}</span></div>
        <div class="grid-2">
          <div class="field"><label>Ikon</label><select data-feat-icon="${i}">${iconOptionsHtml(it.icon)}</select></div>
          <div class="field"><label>Judul Poin</label><input type="text" data-feat-title="${i}" value="${esc(it.title)}" /></div>
        </div>
        <div class="field"><label>Penjelasan Singkat</label><input type="text" data-feat-text="${i}" value="${esc(it.text)}" /></div>
      </div>
    `).join("");

    // Testimonials
    const ts = cfg.testimonials || (cfg.testimonials = { eyebrow: "Cerita Tamu", title: "", lead: "", items: [] });
    $("#tsTitle").value = ts.title || "";
    $("#tsLead").value = ts.lead || "";
    renderTestiItems();

    // FAQ
    const fq = cfg.faq || (cfg.faq = { eyebrow: "Informasi Menginap", title: "", lead: "", items: [] });
    $("#fqTitle").value = fq.title || "";
    $("#fqLead").value = fq.lead || "";
    renderFaqItems();
  }

  function renderTestiItems() {
    const items = cfg.testimonials.items || [];
    $("#testiEditor").innerHTML = items.map((t, i) => `
      <div class="subcard">
        <div class="subcard-head">
          <span>Ulasan Tamu #${i + 1}</span>
          <button type="button" class="icon-btn" data-del-testi="${i}" title="Hapus ulasan">×</button>
        </div>
        <div class="grid-2">
          <div class="field"><label>Nama Tamu / Keluarga</label><input type="text" data-ts-name="${i}" value="${esc(t.name)}" /></div>
          <div class="field"><label>Kota Asal &amp; Unit Villa</label><input type="text" data-ts-orig="${i}" value="${esc(t.origin)}" placeholder="Surabaya · Villa Talenta 1" /></div>
        </div>
        <div class="field"><label>Isi Kutipan Ulasan</label><textarea data-ts-quote="${i}">${esc(t.quote)}</textarea></div>
      </div>
    `).join("") || `<div class="empty-state">Belum ada ulasan. Klik "+ Tambah Ulasan" untuk menambahkan.</div>`;
  }

  function renderFaqItems() {
    const items = cfg.faq.items || [];
    $("#faqEditor").innerHTML = items.map((f, i) => `
      <div class="subcard">
        <div class="subcard-head">
          <span>Pertanyaan #${i + 1}</span>
          <button type="button" class="icon-btn" data-del-faq="${i}" title="Hapus pertanyaan">×</button>
        </div>
        <div class="field"><label>Pertanyaan</label><input type="text" data-fq-q="${i}" value="${esc(f.q)}" /></div>
        <div class="field"><label>Jawaban</label><textarea data-fq-a="${i}">${esc(f.a)}</textarea></div>
      </div>
    `).join("") || `<div class="empty-state">Belum ada FAQ. Klik "+ Tambah Tanya Jawab" untuk menambahkan.</div>`;
  }

  $('[data-pane="content"]').addEventListener("input", (e) => {
    const t = e.target;
    cfg.promo.enabled = $("#prEnabled").checked;
    cfg.promo.badge = $("#prBadge").value;
    cfg.promo.ctaText = $("#prCta").value;
    cfg.promo.text = $("#prText").value;

    cfg.hero.eyebrow = $("#hEye").value;
    cfg.hero.headline = $("#hHead").value;
    cfg.hero.subheadline = $("#hSub").value;
    cfg.hero.primaryCta = $("#hBtn1").value;
    cfg.hero.secondaryCta = $("#hBtn2").value;

    cfg.featuresSection.title = $("#ftTitle").value;
    cfg.featuresSection.lead = $("#ftLead").value;

    cfg.testimonials.title = $("#tsTitle").value;
    cfg.testimonials.lead = $("#tsLead").value;

    cfg.faq.title = $("#fqTitle").value;
    cfg.faq.lead = $("#fqLead").value;

    if (t.dataset.hfactVal !== undefined) cfg.hero.facts[Number(t.dataset.hfactVal)].value = t.value;
    if (t.dataset.hfactLbl !== undefined) cfg.hero.facts[Number(t.dataset.hfactLbl)].label = t.value;
    if (t.dataset.featTitle !== undefined) cfg.featuresSection.items[Number(t.dataset.featTitle)].title = t.value;
    if (t.dataset.featText !== undefined) cfg.featuresSection.items[Number(t.dataset.featText)].text = t.value;
    if (t.dataset.tsName !== undefined) cfg.testimonials.items[Number(t.dataset.tsName)].name = t.value;
    if (t.dataset.tsOrig !== undefined) cfg.testimonials.items[Number(t.dataset.tsOrig)].origin = t.value;
    if (t.dataset.tsQuote !== undefined) cfg.testimonials.items[Number(t.dataset.tsQuote)].quote = t.value;
    if (t.dataset.fqQ !== undefined) cfg.faq.items[Number(t.dataset.fqQ)].q = t.value;
    if (t.dataset.fqA !== undefined) cfg.faq.items[Number(t.dataset.fqA)].a = t.value;

    markDirty();
  });

  $('[data-pane="content"]').addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "prEnabled") { cfg.promo.enabled = t.checked; markDirty(); }
    if (t.dataset.featIcon !== undefined) {
      cfg.featuresSection.items[Number(t.dataset.featIcon)].icon = t.value;
      markDirty();
    }
  });

  $('[data-pane="content"]').addEventListener("click", (e) => {
    if (e.target.id === "addTestiBtn") {
      cfg.testimonials.items.push({ name: "Keluarga Bapak/Ibu …", origin: "Kota Asal · Villa Talenta 1", quote: "Tulis kesan menginap tamu di sini…" });
      renderTestiItems(); markDirty();
    } else if (e.target.id === "addFaqBtn") {
      cfg.faq.items.push({ q: "Pertanyaan baru?", a: "Jawaban lengkap untuk calon tamu…" });
      renderFaqItems(); markDirty();
    } else if (e.target.dataset.delTesti !== undefined) {
      cfg.testimonials.items.splice(Number(e.target.dataset.delTesti), 1);
      renderTestiItems(); markDirty();
    } else if (e.target.dataset.delFaq !== undefined) {
      cfg.faq.items.splice(Number(e.target.dataset.delFaq), 1);
      renderFaqItems(); markDirty();
    }
  });

  /* --------------------------- TAB 4: VILLAS (4 UNIT PRIVAT) --------------------------- */
  function renderVillaTabs() {
    $("#villaTabs").innerHTML = cfg.villas.map((v, i) => `
      <button type="button" class="vtab ${i === activeVillaIdx ? "active" : ""}" data-vidx="${i}">
        ${esc(v.name || `Villa ${i + 1}`)}
      </button>
    `).join("");
  }

  function renderVillaEditor() {
    renderVillaTabs();
    const v = cfg.villas[activeVillaIdx];

    $("#villaEditor").innerHTML = `
      <div class="card">
        <h3>Informasi Dasar — ${esc(v.name)}</h3>
        <div class="grid-2">
          <div class="field">
            <label>Nama Unit Villa</label>
            <input type="text" data-vf="name" value="${esc(v.name)}" />
          </div>
          <div class="field">
            <label>Kawasan / Lokasi</label>
            <input type="text" data-vf="area" value="${esc(v.area)}" />
          </div>
        </div>
        <div class="grid-3">
          <div class="field">
            <label>Kapasitas Tamu</label>
            <input type="text" data-vf="capacity" value="${esc(v.capacity)}" placeholder="15–20 tamu" />
          </div>
          <div class="field">
            <label>Jumlah Kamar Tidur</label>
            <input type="number" data-vf-num="bedrooms" min="1" max="30" value="${Number(v.bedrooms)}" />
          </div>
          <div class="field">
            <label>Jumlah Kamar Mandi</label>
            <input type="number" data-vf-num="bathrooms" min="1" max="30" value="${Number(v.bathrooms)}" />
          </div>
        </div>
        <div class="field">
          <label>Deskripsi Singkat</label>
          <textarea data-vf="summary">${esc(v.summary)}</textarea>
        </div>
      </div>

      <div class="card">
        <h3>Foto Sampul &amp; Galeri Geser</h3>
        <div class="field">
          <label>Foto Sampul Kartu (Cover)</label>
          <div class="upload-row">
            <input type="text" data-vf="cover" value="${esc(v.cover)}" />
            <label class="btn btn-outline btn-sm upload-btn">Unggah<input type="file" accept="image/jpeg,image/png,image/webp" data-upload-villa="cover" hidden /></label>
          </div>
        </div>
        <div class="field">
          <label>Daftar Foto Galeri Pop-up</label>
          <div class="mini-list">
            ${(v.gallery || []).map((g, gi) => `
              <div class="mini-row">
                <input type="text" class="grow" data-vgal="${gi}" value="${esc(g)}" />
                <label class="btn btn-outline btn-sm upload-btn">Unggah<input type="file" accept="image/jpeg,image/png,image/webp" data-upload-gal="${gi}" hidden /></label>
                <button type="button" class="icon-btn" data-del-gal="${gi}" title="Hapus">×</button>
              </div>
            `).join("")}
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="addGalBtn">+ Tambah Foto Galeri</button>
        </div>
      </div>

      <div class="card">
        <h3>Daftar Fasilitas</h3>
        <div class="mini-list">
          ${(v.facilities || []).map((f, fi) => `
            <div class="mini-row">
              <select data-vfac-icon="${fi}">${iconOptionsHtml(f.icon)}</select>
              <input type="text" class="grow" data-vfac-lbl="${fi}" value="${esc(f.label)}" />
              <button type="button" class="icon-btn" data-del-fac="${fi}" title="Hapus">×</button>
            </div>
          `).join("")}
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="addFacBtn">+ Tambah Fasilitas</button>
      </div>

      <div class="card">
        <h3>Wisata Terdekat</h3>
        <div class="mini-list">
          ${(v.nearby || []).map((n, ni) => `
            <div class="mini-row">
              <input type="text" class="grow" data-vnear-name="${ni}" value="${esc(n.name)}" placeholder="Nama wisata" />
              <input type="text" style="width:120px" data-vnear-dist="${ni}" value="${esc(n.distance)}" placeholder="± 3 km" />
              <button type="button" class="icon-btn" data-del-near="${ni}" title="Hapus">×</button>
            </div>
          `).join("")}
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="addNearBtn">+ Tambah Wisata</button>
      </div>
    `;
  }

  $("#villaTabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-vidx]");
    if (!b) return;
    activeVillaIdx = Number(b.dataset.vidx);
    renderVillaEditor();
  });

  $("#villaEditor").addEventListener("input", (e) => {
    const v = cfg.villas[activeVillaIdx], t = e.target;
    if (t.dataset.vf) { v[t.dataset.vf] = t.value; if (t.dataset.vf === "name") renderVillaTabs(); }
    else if (t.dataset.vfNum) v[t.dataset.vfNum] = Number(t.value) || 0;
    else if (t.dataset.vgal !== undefined) v.gallery[Number(t.dataset.vgal)] = t.value;
    else if (t.dataset.vfacLbl !== undefined) v.facilities[Number(t.dataset.vfacLbl)].label = t.value;
    else if (t.dataset.vnearName !== undefined) v.nearby[Number(t.dataset.vnearName)].name = t.value;
    else if (t.dataset.vnearDist !== undefined) v.nearby[Number(t.dataset.vnearDist)].distance = t.value;
    markDirty();
  });

  $("#villaEditor").addEventListener("change", async (e) => {
    const v = cfg.villas[activeVillaIdx], t = e.target;
    if (t.dataset.vfacIcon !== undefined) {
      v.facilities[Number(t.dataset.vfacIcon)].icon = t.value; markDirty();
    } else if (t.dataset.uploadVilla === "cover" && t.files[0]) {
      const url = await uploadImage(t.files[0]);
      if (url) { v.cover = url; renderVillaEditor(); markDirty(); }
    } else if (t.dataset.uploadGal !== undefined && t.files[0]) {
      const url = await uploadImage(t.files[0]);
      if (url) { v.gallery[Number(t.dataset.uploadGal)] = url; renderVillaEditor(); markDirty(); }
    }
  });

  $("#villaEditor").addEventListener("click", (e) => {
    const v = cfg.villas[activeVillaIdx];
    if (e.target.id === "addGalBtn") { v.gallery.push(v.cover || ""); renderVillaEditor(); markDirty(); }
    else if (e.target.id === "addFacBtn") { v.facilities.push({ icon: "wifi", label: "Fasilitas baru" }); renderVillaEditor(); markDirty(); }
    else if (e.target.id === "addNearBtn") { v.nearby.push({ name: "Destinasi Wisata", distance: "± 3 km" }); renderVillaEditor(); markDirty(); }
    else if (e.target.dataset.delGal !== undefined) {
      if (v.gallery.length <= 1) return toast("Minimal harus ada 1 foto galeri", "err");
      v.gallery.splice(Number(e.target.dataset.delGal), 1); renderVillaEditor(); markDirty();
    } else if (e.target.dataset.delFac !== undefined) {
      if (v.facilities.length <= 1) return toast("Minimal 1 fasilitas", "err");
      v.facilities.splice(Number(e.target.dataset.delFac), 1); renderVillaEditor(); markDirty();
    } else if (e.target.dataset.delNear !== undefined) {
      if (v.nearby.length <= 1) return toast("Minimal 1 lokasi wisata", "err");
      v.nearby.splice(Number(e.target.dataset.delNear), 1); renderVillaEditor(); markDirty();
    }
  });

  /* --------------------------- TAB 5: GENERAL & 4 MAPS --------------------------- */
  function renderGeneralTab() {
    $("#gWa").value = cfg.whatsapp;
    $("#gWaDisp").value = cfg.whatsappDisplay;
    $("#gEmail").value = cfg.brand.email;
    $("#gTagline").value = cfg.brand.tagline;
    $("#gIn").value = cfg.checkInTime;
    $("#gOut").value = cfg.checkOutTime;
    $("#gPriceNote").value = cfg.priceNote;
    $("#m1").value = cfg.maps.villa1 || "";
    $("#m2").value = cfg.maps.villa2 || "";
    $("#m3").value = cfg.maps.villa3 || "";
    $("#m4").value = cfg.maps.villa4 || "";
    $("#imgHero").value = cfg.hero.image;
    if ($("#imgBook")) $("#imgBook").value = cfg.bookingImage || "";
    if ($("#gPurposes")) $("#gPurposes").value = (cfg.purposes || []).join(", ");

    $("#socialInputs").innerHTML = cfg.social.map((s, i) => `
      <div class="field">
        <label>${esc(s.name)}</label>
        <input type="url" data-soc="${i}" value="${esc(s.url)}" />
      </div>
    `).join("");
  }

  function syncGeneralFromDom() {
    cfg.whatsapp = $("#gWa").value.replace(/\D/g, "");
    cfg.whatsappDisplay = $("#gWaDisp").value;
    cfg.brand.email = $("#gEmail").value;
    cfg.brand.tagline = $("#gTagline").value;
    cfg.checkInTime = $("#gIn").value;
    cfg.checkOutTime = $("#gOut").value;
    cfg.priceNote = $("#gPriceNote").value;
    cfg.maps.villa1 = $("#m1").value;
    cfg.maps.villa2 = $("#m2").value;
    cfg.maps.villa3 = $("#m3").value;
    cfg.maps.villa4 = $("#m4").value;
    cfg.hero.image = $("#imgHero").value;
    if ($("#imgBook")) cfg.bookingImage = $("#imgBook").value;
    if ($("#gPurposes")) {
      const purp = $("#gPurposes").value.split(",").map((x) => x.trim()).filter(Boolean);
      if (purp.length) cfg.purposes = purp;
    }
  }

  $('[data-pane="general"]').addEventListener("input", (e) => {
    if (e.target.dataset.soc !== undefined) cfg.social[Number(e.target.dataset.soc)].url = e.target.value;
    else syncGeneralFromDom();
    markDirty();
  });

  $('[data-pane="general"]').addEventListener("change", async (e) => {
    const t = e.target;
    if (t.dataset.uploadTarget && t.files[0]) {
      const url = await uploadImage(t.files[0]);
      if (url) {
        $("#" + t.dataset.uploadTarget).value = url;
        syncGeneralFromDom();
        markDirty();
      }
    }
  });

  /* --------------------- TAB 6: MANAJER FOTO & BACKUP --------------------- */
  async function loadMedia() {
    try {
      const r = await api("/api/admin/media");
      const files = r.files || [];
      const grid = $("#mediaGrid");
      if (!files.length) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">Belum ada foto yang diunggah ke server. Klik "+ Unggah Foto Baru" di kanan atas untuk mengunggah.</div>`;
        return;
      }
      grid.innerHTML = files.map((f) => {
        const kb = Math.max(1, Math.round(f.size / 1024));
        return `
        <div class="media-card">
          <div class="media-thumb">
            <img src="/${esc(f.url)}" alt="${esc(f.name)}" loading="lazy" />
            ${f.inUse ? `<span class="media-badge">Sedang Dipakai</span>` : ""}
          </div>
          <div class="media-info">
            <div class="media-name" title="${esc(f.name)}">${esc(f.name)}</div>
            <div class="muted">${kb} KB</div>
            <div class="media-btns">
              <button type="button" class="btn btn-outline btn-sm" data-copy-media="${esc(f.url)}">Salin Link</button>
              <button type="button" class="btn btn-outline btn-sm" data-del-media="${esc(f.name)}" ${f.inUse ? 'title="Foto sedang dipakai"' : ""}>Hapus</button>
            </div>
          </div>
        </div>`;
      }).join("");
    } catch (ex) {
      toast(friendlyErr(ex), "err");
    }
  }

  $("#refreshMediaBtn").addEventListener("click", loadMedia);

  $("#mediaUploadInput").addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    for (const f of files) await uploadImage(f);
    e.target.value = "";
    loadMedia();
  });

  $("#mediaGrid").addEventListener("click", async (e) => {
    const cp = e.target.closest("[data-copy-media]");
    if (cp) {
      try {
        await navigator.clipboard.writeText(cp.dataset.copyMedia);
        toast("Alamat foto disalin! Tempelkan di kolom foto villa/hero.", "ok");
      } catch {
        toast(cp.dataset.copyMedia);
      }
      return;
    }
    const dl = e.target.closest("[data-del-media]");
    if (dl) {
      if (!confirm(`Hapus file "${dl.dataset.delMedia}" dari server?`)) return;
      try {
        await api("/api/admin/media", { method: "DELETE", json: { name: dl.dataset.delMedia } });
        toast("Foto dihapus", "ok");
        loadMedia();
      } catch (ex) { toast(friendlyErr(ex), "err"); }
    }
  });

  $("#downloadBackupBtn").addEventListener("click", async () => {
    try {
      const data = await api("/api/admin/backup");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `villa-talenta-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast("File backup berhasil diunduh", "ok");
    } catch (ex) { toast(friendlyErr(ex), "err"); }
  });

  $("#restoreFileInput").addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    if (!confirm("Pulihkan pengaturan website dari file backup ini? Perubahan yang belum disimpan akan terganti.")) return;
    try {
      const text = await f.text();
      const parsed = JSON.parse(text);
      const r = await api("/api/admin/restore", { method: "POST", json: parsed });
      cfg = r.config;
      renderAll();
      markDirty(false);
      frame.contentWindow.location.reload();
      toast("Backup berhasil dipulihkan & dipublikasikan!", "ok");
    } catch (ex) {
      toast("Gagal memulihkan backup: " + friendlyErr(ex), "err");
    }
  });

  /* --------------------------- UPLOAD GAMBAR --------------------------- */
  async function uploadImage(file) {
    if (file.size > 5 * 1024 * 1024) {
      toast("Ukuran gambar maksimal 5 MB", "err");
      return null;
    }
    toast("Mengunggah gambar…");
    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": file.type, "X-CSRF-Token": csrf },
        body: file,
      });
      setOnlineStatus(true);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Gagal mengunggah");
      toast("Foto berhasil diunggah", "ok");
      return data.url;
    } catch (ex) {
      toast(friendlyErr(ex), "err");
      return null;
    }
  }

  /* --------------------------- SAVE / RESET / PASSWORD --------------------------- */
  async function saveChanges() {
    if (!cfg) return;
    const btn = $("#saveBtn");
    const mobBtn = $("#mobileSaveBtn");
    btn.disabled = true;
    if (mobBtn) mobBtn.disabled = true;
    btn.textContent = "Menyimpan…";
    if (mobBtn) mobBtn.textContent = "Menyimpan…";
    try {
      const r = await api("/api/admin/config", { method: "PUT", json: cfg });
      cfg = r.config;
      renderAll();
      markDirty(false);
      frame.contentWindow.location.reload();
      toast("Perubahan berhasil disimpan & dipublikasikan!", "ok");
    } catch (ex) {
      toast(friendlyErr(ex), "err");
    } finally {
      btn.disabled = false;
      if (mobBtn) mobBtn.disabled = false;
      btn.textContent = "Simpan Perubahan";
      if (mobBtn) mobBtn.textContent = "Simpan Sekarang";
    }
  }
  $("#saveBtn").addEventListener("click", saveChanges);
  if ($("#mobileSaveBtn")) $("#mobileSaveBtn").addEventListener("click", saveChanges);

  $("#pwForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const cur = $("#pwCur").value;
    const next = $("#pwNew").value;
    const rep = $("#pwRep").value;
    if (next !== rep) return toast("Konfirmasi password baru tidak sama", "err");
    try {
      await api("/api/admin/password", { method: "POST", json: { current: cur, next } });
      $("#pwForm").reset();
      toast("Password berhasil diperbarui!", "ok");
    } catch (ex) {
      toast(friendlyErr(ex), "err");
    }
  });

  $("#resetBtn").addEventListener("click", async () => {
    if (!confirm("Yakin ingin mengembalikan seluruh konten, tema, dan layout ke bawaan awal?")) return;
    try {
      const r = await api("/api/admin/reset", { method: "POST" });
      cfg = r.config;
      renderAll();
      markDirty(false);
      frame.contentWindow.location.reload();
      toast("Website dikembalikan ke pengaturan awal", "ok");
    } catch (ex) {
      toast(friendlyErr(ex), "err");
    }
  });

  window.addEventListener("beforeunload", (e) => {
    if (dirty) { e.preventDefault(); e.returnValue = ""; }
  });

  function renderAll() {
    renderAppearanceTab();
    renderLayoutTab();
    renderContentTab();
    renderVillaEditor();
    renderGeneralTab();
  }

  /* --------------------------- BOOT --------------------------- */
  (async function boot() {
    try {
      const s = await api("/api/session");
      if (s.authenticated) {
        csrf = s.csrf;
        await enterDashboard(s.user);
      } else {
        showLogin();
      }
    } catch (ex) {
      showLogin(friendlyErr(ex));
    }
  })();
})();
