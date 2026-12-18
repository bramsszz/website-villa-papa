/* =========================================================================
   VILLA TALENTA — MAIN SCRIPT
   Seluruh konten dinamis diambil dari /api/config (fallback ke assets/js/data.js)
   ========================================================================= */
(function () {
  "use strict";

  const DEFAULT_CFG = window.VILLA_CONFIG;
  if (!DEFAULT_CFG) { console.error("VILLA_CONFIG tidak ditemukan."); return; }

  const ctl = typeof AbortController === "function" ? new AbortController() : null;
  const to = setTimeout(() => ctl && ctl.abort(), 2500);
  fetch("/api/config", { cache: "no-cache", signal: ctl ? ctl.signal : undefined })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
    .then((cfg) => { clearTimeout(to); start(cfg && cfg.villas ? cfg : DEFAULT_CFG); });

function start(C) {
  window.VILLA_CONFIG = C;

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const FALLBACK_IMG = (seed) => `https://picsum.photos/seed/villatalenta-${seed}/1200/750`;

  /* ---------------------------------------------------------------------
     ICONS (inline SVG)
     --------------------------------------------------------------------- */
  const S = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const F = (d) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;

  const ICONS = {
    bed: S('<path d="M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7"/><path d="M3 15h18"/><path d="M3 18v2M21 18v2"/><path d="M6 9V6.5A1.5 1.5 0 0 1 7.5 5h3A1.5 1.5 0 0 1 12 6.5V9M12 9V6.5A1.5 1.5 0 0 1 13.5 5h3A1.5 1.5 0 0 1 18 6.5V9"/>'),
    bath: S('<path d="M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3Z"/><path d="M6 12V5.5A2.5 2.5 0 0 1 8.5 3c1.2 0 2.2.8 2.4 2"/><path d="M7 20l-1 2M17 20l1 2"/>'),
    hotwater: S('<path d="M12 3s5 5.5 5 10a5 5 0 0 1-10 0c0-4.5 5-10 5-10Z"/><path d="M12 17a2.5 2.5 0 0 1-2.5-2.5"/>'),
    wifi: S('<path d="M2.5 9a14 14 0 0 1 19 0"/><path d="M5.5 12.5a9.5 9.5 0 0 1 13 0"/><path d="M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.2" r=".9" fill="currentColor"/>'),
    tv: S('<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>'),
    kitchen: S('<path d="M7 3v8a2 2 0 0 1-2 2H5M7 3v8a2 2 0 0 0 2 2M7 13v8"/><path d="M5 3v5M9 3v5"/><path d="M17 21V3c-2 0-3.5 2.5-3.5 6.5S15 14 17 14"/>'),
    parking: S('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9.5 17V7h3.5a3 3 0 0 1 0 6H9.5"/>'),
    bbq: S('<path d="M4 9h16a8 8 0 0 1-16 0Z"/><path d="M8 17l-2 4M16 17l2 4M12 17v4"/><path d="M9 3c0 1 1 1.5 1 2.5S9 7 9 7M13 3c0 1 1 1.5 1 2.5S13 7 13 7"/>'),
    garden: S('<path d="M12 21v-8"/><path d="M12 13c-4 0-6-3-6-7 4 0 6 3 6 7Z"/><path d="M12 13c0-4 2-7 6-7 0 4-2 7-6 7Z"/><path d="M5 21h14"/>'),
    pool: S('<path d="M2 18c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5"/><path d="M8 14V5a2 2 0 0 1 4 0M16 14V5a2 2 0 0 0-4 0M8 9h8"/>'),
    karaoke: S('<rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8"/>'),
    family: S('<circle cx="8" cy="7" r="3"/><circle cx="17" cy="8.5" r="2.5"/><path d="M2.5 20v-1.5A4.5 4.5 0 0 1 7 14h2a4.5 4.5 0 0 1 4.5 4.5V20"/><path d="M14.5 14.3A3.8 3.8 0 0 1 21.5 16.5V20"/>'),
    mountain: S('<path d="M3 20 9.5 8l4 7 2.5-4L21 20Z"/><circle cx="17" cy="5" r="1.8"/>'),
    ac: S('<rect x="2.5" y="4" width="19" height="8" rx="2"/><path d="M6 9h12M8 15c0 1.5-1 2-1 3.5M12 15v4M16 15c0 1.5 1 2 1 3.5"/>'),
    coffee: S('<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3"/>'),
    prayer: S('<path d="M12 3a4 4 0 0 0 4 4v0a4 4 0 0 1-4 4 4 4 0 0 1-4-4 4 4 0 0 0 4-4Z"/><path d="M5 21v-6a7 7 0 0 1 14 0v6M3 21h18"/>'),
    pin: S('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>'),
    shield: S('<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m8.8 12 2.2 2.2 4.4-4.4"/>'),
    clock: S('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    calendar: S('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    tag: S('<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
    mail: S('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>'),
    close: S('<path d="M6 6l12 12M18 6 6 18"/>'),
    chevronLeft: S('<path d="m15 6-6 6 6 6"/>'),
    chevronRight: S('<path d="m9 6 6 6-6 6"/>'),
    arrow: S('<path d="M7 17 17 7M8 7h9v9"/>'),
    link: S('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    whatsapp: F('<path d="M19.05 4.91A9.82 9.82 0 0 0 12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01Zm-7.01 15.24c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.26 8.26 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.83c.02 4.54-3.68 8.23-8.22 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43s.17-.25.25-.41c.08-.17.04-.31-.02-.43s-.56-1.34-.76-1.84c-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18s-.22-.16-.47-.28Z"/>'),
    instagram: S('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/>'),
    facebook: S('<path d="M14 8.5V7a1.5 1.5 0 0 1 1.5-1.5H17V2.5h-2.5A4.5 4.5 0 0 0 10 7v1.5H7.5v3H10V21.5h4V11.5h2.6l.4-3H14Z"/>'),
    tiktok: S('<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.4 2.6 2.3 4.5 5 4.8"/>'),
    share: S('<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="m8.3 13.3 7.4 4.4M15.7 6.3l-7.4 4.4"/>'),
    expand: S('<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>'),
    camera: S('<path d="M4 8h3l2-2.5h6L17 8h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13.5" r="3.2"/>'),
    check: S('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  };

  const icon = (name) => `<span class="ico">${ICONS[name] || ICONS.link}</span>`;
  const hydrateIcons = (root = document) => {
    $$("[data-icon]", root).forEach((el) => {
      el.innerHTML = ICONS[el.dataset.icon] || "";
      el.removeAttribute("data-icon");
    });
  };

  const safe = (u) => {
    u = String(u || "").trim();
    return /^https?:\/\//i.test(u) || /^assets\/[\w\-./]+$/.test(u) ? u : "";
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------------------------------------------------------------
     WHATSAPP & INQUIRY TRACKING (ke Dashboard Admin)
     --------------------------------------------------------------------- */
  const waLink = (text) => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(text)}`;
  const greeting = `Halo Admin ${C.brand.name}`;
  const MSG = {
    general: `${greeting}, saya ingin bertanya mengenai ketersediaan dan harga villa. Terima kasih.`,
    promo: (p) => `${greeting}, saya tertarik dengan info promo: "${p}". Mohon info tanggal yang tersedia. Terima kasih.`,
    unit: (v) => `${greeting}, saya ingin cek harga & ketersediaan *${v.name}* (${v.capacity}, ${v.bedrooms} kamar).\n\nRencana tanggal menginap: \nJumlah tamu: \n\nTerima kasih.`,
  };

  function trackInquiry(payload) {
    // Jangan catat klik jika sedang berada di dalam iframe pratinjau admin
    if (window.self !== window.top) return;
    try {
      fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    } catch {}
  }

  /* ---------------------------------------------------------------------
     CONTENT RENDERING
     --------------------------------------------------------------------- */
  function setBg(el, url, seed) {
    if (!el) return;
    const img = new Image();
    img.onload = () => (el.style.backgroundImage = `url("${url}")`);
    img.onerror = () => (el.style.backgroundImage = `url("${FALLBACK_IMG(seed)}")`);
    img.src = safe(url) || FALLBACK_IMG(seed);
  }

  document.addEventListener("error", (e) => {
    const img = e.target;
    if (img && img.tagName === "IMG" && img.dataset.fb && !img.dataset.fbDone) {
      img.dataset.fbDone = "1";
      img.src = FALLBACK_IMG(img.dataset.fb);
    }
  }, true);

  function fillStaticAndContent() {
    $$("[data-price-note]").forEach((el) => (el.textContent = C.priceNote));
    $$("[data-brand-name]").forEach((el) => (el.textContent = C.brand.name));
    $$("[data-brand-tagline]").forEach((el) => (el.textContent = C.brand.tagline));
    $$("[data-wa-display]").forEach((el) => (el.textContent = C.whatsappDisplay));
    $$("[data-email]").forEach((el) => (el.textContent = C.brand.email));
    $$("[data-domain]").forEach((el) => (el.textContent = C.brand.domain));
    $$("[data-checkin]").forEach((el) => (el.textContent = C.checkInTime));
    $$("[data-checkout]").forEach((el) => (el.textContent = C.checkOutTime));
    $$("[data-wa-general]").forEach((el) => {
      el.href = waLink(MSG.general);
      el.addEventListener("click", () => trackInquiry({ type: "click", target: "general" }));
    });
    $("#footerEmail").href = `mailto:${C.brand.email}`;
    $("#year").textContent = new Date().getFullYear();

    // Promo Banner
    const pr = C.promo || {};
    const promoBar = $("#promoBar");
    if (promoBar) {
      promoBar.hidden = !pr.enabled;
      $("#promoBadge").textContent = pr.badge || "Promo";
      $("#promoText").textContent = pr.text || "";
      const cta = $("#promoCta");
      cta.textContent = (pr.ctaText || "Tanya Promo") + " →";
      cta.href = waLink(MSG.promo(pr.text || ""));
      cta.onclick = () => trackInquiry({ type: "click", target: "promo" });
    }

    // Hero
    const h = C.hero || {};
    if (h.eyebrow) $("#heroEyebrow").textContent = h.eyebrow;
    if (h.headline) $("#heroHeadline").textContent = h.headline;
    if (h.subheadline) $("#heroSub").textContent = h.subheadline;
    if (h.primaryCta) $("#heroBtnPrimary").textContent = h.primaryCta;
    if (h.secondaryCta) $("#heroBtnSecondary").textContent = h.secondaryCta;
    if (Array.isArray(h.facts) && h.facts.length) {
      $("#heroFacts").innerHTML = h.facts
        .filter((f) => f && (f.value || f.label))
        .map((f) => `<li><strong>${esc(f.value)}</strong> ${esc(f.label)}</li>`).join("");
    }
    setBg($("#heroBg"), h.image, "hero");
    setBg($("#bookingPhoto"), C.bookingImage, "booking");

    // Keunggulan
    const fs = C.featuresSection || DEFAULT_CFG.featuresSection;
    if (fs) {
      $("#featEyebrow").textContent = fs.eyebrow;
      $("#featTitle").textContent = fs.title;
      $("#featLead").textContent = fs.lead;
      $("#featureList").innerHTML = (fs.items || []).map((it) => `
        <article class="feature reveal">
          <div class="feature-icon">${icon(it.icon)}</div>
          <h3>${esc(it.title)}</h3>
          <p>${esc(it.text)}</p>
        </article>`).join("");
    }

    // Ulasan Tamu
    const ts = C.testimonials || DEFAULT_CFG.testimonials;
    if (ts) {
      $("#testiEyebrow").textContent = ts.eyebrow;
      $("#testiTitle").textContent = ts.title;
      $("#testiLead").textContent = ts.lead;
      $("#testiGrid").innerHTML = (ts.items || []).map((t) => `
        <article class="testi-card reveal">
          <div>
            <div class="testi-stars" aria-label="5 bintang">★★★★★</div>
            <blockquote class="testi-quote">“${esc(t.quote)}”</blockquote>
          </div>
          <div class="testi-author">
            <strong>${esc(t.name)}</strong>
            <span>${esc(t.origin)}</span>
          </div>
        </article>`).join("");
    }

    // FAQ
    const fq = C.faq || DEFAULT_CFG.faq;
    if (fq) {
      $("#faqEyebrow").textContent = fq.eyebrow;
      $("#faqTitle").textContent = fq.title;
      $("#faqLead").textContent = fq.lead;
      $("#faqList").innerHTML = (fq.items || []).map((it, idx) => `
        <details class="faq-item reveal" ${idx === 0 ? "open" : ""}>
          <summary>${esc(it.q)}</summary>
          <div class="faq-answer">${esc(it.a)}</div>
        </details>`).join("");
    }
  }

  /* ---------------------------------------------------------------------
     UX HELPERS: TOAST, CAPACITY PARSER & SHARE
     --------------------------------------------------------------------- */
  let uxToastTimer;
  function showUxToast(msg) {
    const t = $("#uxToast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    t.classList.remove("show");
    void t.offsetWidth;
    t.classList.add("show");
    clearTimeout(uxToastTimer);
    uxToastTimer = setTimeout(() => {
      t.classList.remove("show");
      setTimeout(() => { t.hidden = true; }, 260);
    }, 3200);
  }

  function parseCapRange(str) {
    const nums = String(str || "").match(/\d+/g);
    if (!nums || !nums.length) return { min: 1, max: 20 };
    const a = Number(nums[0]);
    const b = nums.length > 1 ? Number(nums[1]) : a;
    return { min: Math.min(a, b), max: Math.max(a, b) };
  }

  async function shareVilla(v) {
    const base = window.location.href.split("#")[0];
    const url = `${base}#${v.id}`;
    const title = `${v.name} — ${C.brand.name} (${C.brand.tagline})`;
    const text = `${v.name} (${v.capacity}, ${v.bedrooms} kamar tidur) di ${v.area}. Lihat foto & fasilitasnya:`;
    if (navigator.share) {
      try { await navigator.share({ title, text, url }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    try {
      await navigator.clipboard.writeText(url);
      showUxToast(`Link ${v.name} disalin — siap dibagikan ke grup keluarga!`);
    } catch {
      window.prompt("Salin tautan villa ini:", url);
    }
  }

  /* ---------------------------------------------------------------------
     VILLA CATALOG (MINI-SLIDER, PREVIEW FASILITAS, SHARE & FILTER TAMU)
     --------------------------------------------------------------------- */
  function matchesFilter(v, key) {
    if (!key || key === "all") return true;
    const { min, max } = parseCapRange(v.capacity);
    if (key === "small") return max <= 11 || min <= 8;
    if (key === "medium") return max >= 11 && min <= 15;
    if (key === "large") return max >= 15;
    return true;
  }

  function renderCatalog() {
    const grid = $("#villaGrid");
    grid.innerHTML = C.villas.map((v, i) => {
      const photos = (v.gallery && v.gallery.length ? v.gallery : [v.cover]).slice(0, 6);
      const topFacs = (v.facilities || []).slice(0, 4);
      const restFacCount = Math.max(0, (v.facilities || []).length - topFacs.length);
      return `
      <article class="villa-card reveal" data-id="${esc(v.id)}" data-slide="0">
        <div class="villa-media" data-detail="${esc(v.id)}" role="button" tabindex="0" aria-label="Lihat detail ${esc(v.name)}">
          <div class="card-track">
            ${photos.map((src, pi) => `
              <img src="${esc(safe(src))}" alt="Foto ${esc(v.name)} (${pi + 1})" loading="lazy" width="1200" height="750" data-fb="${esc(v.id)}-${pi}" />
            `).join("")}
          </div>
          <div class="card-top-badges">
            <span class="photo-count-pill">${icon("camera")} ${photos.length} Foto</span>
            <button type="button" class="card-icon-pill" data-share-villa="${esc(v.id)}" aria-label="Bagikan ${esc(v.name)}" title="Bagikan link unit ini">
              ${icon("share")}
            </button>
          </div>
          ${photos.length > 1 ? `
            <button type="button" class="card-slide-nav prev" data-card-nav="-1" aria-label="Foto sebelumnya">${icon("chevronLeft")}</button>
            <button type="button" class="card-slide-nav next" data-card-nav="1" aria-label="Foto berikutnya">${icon("chevronRight")}</button>
            <div class="card-dots" aria-hidden="true">
              ${photos.map((_, pi) => `<span class="${pi === 0 ? "active" : ""}"></span>`).join("")}
            </div>
          ` : ""}
          <span class="villa-num" aria-hidden="true">0${i + 1}</span>
        </div>
        <div class="villa-body">
          <p class="villa-area">${icon("pin")} ${esc(v.area)}</p>
          <h3>${esc(v.name)}</h3>
          <p class="villa-summary">${esc(v.summary)}</p>
          <ul class="villa-specs">
            <li>${icon("family")} ${esc(v.capacity)}</li>
            <li>${icon("bed")} ${v.bedrooms} kamar tidur</li>
            <li>${icon("bath")} ${v.bathrooms} kamar mandi</li>
          </ul>
          <div class="card-fac-chips">
            ${topFacs.map((f) => `<span class="fac-chip">${icon(f.icon)} ${esc(f.label)}</span>`).join("")}
            ${restFacCount > 0 ? `<button type="button" class="fac-chip fac-chip-more" data-detail="${esc(v.id)}">+${restFacCount} lainnya</button>` : ""}
          </div>
          <p class="villa-price">${icon("tag")} <span>${esc(C.priceNote)}</span></p>
          <div class="villa-actions">
            <button type="button" class="btn btn-outline" data-detail="${esc(v.id)}">Lihat Detail</button>
            <a class="btn btn-primary" data-wa-villa="${esc(v.id)}" href="${waLink(MSG.unit(v))}" target="_blank" rel="noopener">${icon("whatsapp")} Cek Harga</a>
          </div>
        </div>
      </article>`;
    }).join("");

    // sinkronkan indikator dot saat user swipe foto langsung di kartu HP
    $$(".villa-card", grid).forEach((card) => {
      const tr = $(".card-track", card);
      if (!tr) return;
      let tm;
      tr.addEventListener("scroll", () => {
        clearTimeout(tm);
        tm = setTimeout(() => {
          const idx = Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth));
          card.dataset.slide = String(idx);
          $$(".card-dots span", card).forEach((d, di) => d.classList.toggle("active", di === idx));
        }, 50);
      }, { passive: true });
    });

    grid.addEventListener("click", (e) => {
      const shareBtn = e.target.closest("[data-share-villa]");
      if (shareBtn) {
        e.stopPropagation();
        const v = C.villas.find((x) => x.id === shareBtn.dataset.shareVilla);
        if (v) shareVilla(v);
        return;
      }
      const navBtn = e.target.closest("[data-card-nav]");
      if (navBtn) {
        e.stopPropagation();
        const card = navBtn.closest(".villa-card");
        const tr = $(".card-track", card);
        const total = tr ? tr.children.length : 1;
        const cur = Number(card.dataset.slide || 0);
        const next = (cur + Number(navBtn.dataset.cardNav) + total) % total;
        card.dataset.slide = String(next);
        tr.scrollTo({ left: next * tr.clientWidth, behavior: "smooth" });
        $$(".card-dots span", card).forEach((d, di) => d.classList.toggle("active", di === next));
        return;
      }
      const waBtn = e.target.closest("[data-wa-villa]");
      if (waBtn) { trackInquiry({ type: "click", target: waBtn.dataset.waVilla }); return; }
      const t = e.target.closest("[data-detail]");
      if (t) {
        const card = t.closest(".villa-card");
        const startIdx = card ? Number(card.dataset.slide || 0) : 0;
        openModal(t.dataset.detail, t, startIdx);
      }
    });

    grid.addEventListener("keydown", (e) => {
      const t = e.target.closest(".villa-media[data-detail]");
      if (t && (e.key === "Enter" || e.key === " ") && e.target === t) {
        e.preventDefault();
        openModal(t.dataset.detail, t, 0);
      }
    });

    // Filter bar kapasitas tamu
    const filterBar = $("#villaFilterBar");
    if (filterBar) {
      filterBar.addEventListener("click", (e) => {
        const pill = e.target.closest("[data-filter]");
        if (!pill) return;
        const key = pill.dataset.filter;
        $$(".filter-pill", filterBar).forEach((b) => {
          const on = b === pill;
          b.classList.toggle("active", on);
          b.setAttribute("aria-selected", String(on));
        });
        let shown = 0;
        $$(".villa-card", grid).forEach((card) => {
          const v = C.villas.find((x) => x.id === card.dataset.id);
          const ok = v ? matchesFilter(v, key) : true;
          card.hidden = !ok;
          if (ok) {
            shown++;
            card.classList.add("in");
          }
        });
        const statusEl = $("#filterStatus");
        if (statusEl) {
          statusEl.textContent = key === "all"
            ? `Menampilkan seluruh ${shown} unit villa privat`
            : `Menampilkan ${shown} unit yang sesuai kapasitas pilihan Anda`;
        }
      });
    }
  }

  /* ---------------------------------------------------------------------
     LOCATIONS & FOOTER MAPS (4 LOKASI TERPISAH)
     --------------------------------------------------------------------- */
  function renderLocations() {
    $("#locationList").innerHTML = C.villas.map((v, idx) => {
      const url = safe(C.maps[v.mapsKey]) || "#";
      return `
      <article class="location reveal">
        <p class="location-tag">Unit 0${idx + 1} · Villa Privat</p>
        <h3>${esc(v.name)}</h3>
        <p>${icon("pin")} ${esc(v.area)}</p>
        <ul>${(v.nearby || []).map((n) => `<li><span>${esc(n.name)}</span><span>${esc(n.distance)}</span></li>`).join("")}</ul>
        <a class="btn btn-outline btn-sm" href="${esc(url)}" target="_blank" rel="noopener">${icon("pin")} Buka di Google Maps</a>
      </article>`;
    }).join("");

    $("#footerMaps").innerHTML = C.villas.map((v) => {
      const url = safe(C.maps[v.mapsKey]) || "#";
      return `
      <a href="${esc(url)}" target="_blank" rel="noopener">
        <span class="lbl">${icon("pin")} Maps ${esc(v.name)}</span>${icon("arrow")}
      </a>`;
    }).join("");

    $("#socialList").innerHTML = C.social.map((s) => `
      <a href="${esc(safe(s.url) || "#")}" target="_blank" rel="noopener" aria-label="${esc(s.name)}">${icon(s.icon)}</a>`).join("");
  }

  /* ---------------------------------------------------------------------
     MODAL DETAIL & FULLSCREEN PHOTO LIGHTBOX
     --------------------------------------------------------------------- */
  const modal = $("#villaModal");
  const track = $("#galleryTrack");
  const lightbox = $("#lightbox");
  let currentVilla = null;
  let currentPhotos = [];
  let lastFocus = null;
  let galIndex = 0;

  function openModal(id, trigger, startSlide = 0) {
    const v = C.villas.find((x) => x.id === id);
    if (!v) return;
    currentVilla = v;
    lastFocus = trigger || document.activeElement;

    $("#modalTitle").textContent = v.name;
    $("#modalArea").textContent = v.area;
    $("#modalSummary").textContent = v.summary;
    $("#modalMeta").innerHTML = `
      <span>${icon("family")} ${esc(v.capacity)}</span>
      <span>${icon("bed")} ${v.bedrooms} kamar tidur</span>
      <span>${icon("bath")} ${v.bathrooms} kamar mandi</span>`;
    $("#modalFacilities").innerHTML = (v.facilities || []).map((f) => `<li>${icon(f.icon)} ${esc(f.label)}</li>`).join("");
    $("#modalNearby").innerHTML = (v.nearby || []).map((n) =>
      `<li>${icon("pin")}<span class="name">${esc(n.name)}</span><span class="dist">${esc(n.distance)}</span></li>`).join("");
    $("#modalMaps").href = safe(C.maps[v.mapsKey]) || "#";

    currentPhotos = v.gallery && v.gallery.length ? v.gallery : [v.cover];
    track.innerHTML = currentPhotos.map((src, i) =>
      `<img src="${esc(safe(src))}" alt="${esc(v.name)} — foto ${i + 1}" loading="${i ? "lazy" : "eager"}" data-fb="${esc(v.id)}-${i}" />`).join("");
    $("#galDots").innerHTML = currentPhotos.map((_, i) =>
      `<button type="button" aria-label="Foto ${i + 1}" data-i="${i}"></button>`).join("");

    modal.hidden = false;
    document.body.classList.add("no-scroll");
    $(".modal-panel", modal).scrollTop = 0;

    galIndex = Math.max(0, Math.min(currentPhotos.length - 1, Number(startSlide) || 0));
    requestAnimationFrame(() => {
      track.style.scrollBehavior = "auto";
      track.scrollLeft = galIndex * track.clientWidth;
      track.style.scrollBehavior = "";
      updateGallery();
      $(".modal-close", modal).focus({ preventScroll: true });
    });

    try { history.replaceState(null, "", `#${v.id}`); } catch {}
  }

  function closeModal(restoreFocus = true) {
    if (modal.hidden) return;
    if (lightbox && !lightbox.hidden) closeLightbox();
    modal.hidden = true;
    document.body.classList.remove("no-scroll");
    if (window.location.hash && /^#villa-\d+$/.test(window.location.hash)) {
      try { history.replaceState(null, "", window.location.pathname + window.location.search); } catch {}
    }
    if (restoreFocus && lastFocus) lastFocus.focus({ preventScroll: true });
  }

  function openLightbox(idx) {
    if (!lightbox || !currentPhotos.length || !currentVilla) return;
    galIndex = Math.max(0, Math.min(currentPhotos.length - 1, idx));
    renderLightboxSlide();
    lightbox.hidden = false;
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
  }

  function renderLightboxSlide() {
    if (!lightbox || !currentVilla) return;
    const n = currentPhotos.length;
    const img = $("#lbImg");
    img.dataset.fb = `${currentVilla.id}-${galIndex}`;
    delete img.dataset.fbDone;
    img.src = safe(currentPhotos[galIndex]);
    img.alt = `${currentVilla.name} — Foto ${galIndex + 1} dari ${n}`;
    $("#lbCaption").textContent = `${currentVilla.name} · Foto ${galIndex + 1} dari ${n}`;
    $("#lbPrev").disabled = galIndex <= 0;
    $("#lbNext").disabled = galIndex >= n - 1;
  }

  function updateGallery() {
    const n = track.children.length;
    $$("#galDots button").forEach((b, i) => b.classList.toggle("active", i === galIndex));
    $("#galPrev").disabled = galIndex <= 0;
    $("#galNext").disabled = galIndex >= n - 1;
    $("#galCount").textContent = `${galIndex + 1} / ${n}`;
    $("#galDots").style.display = n > 1 ? "" : "none";
    if (lightbox && !lightbox.hidden) renderLightboxSlide();
  }
  function goTo(i) {
    const n = track.children.length;
    galIndex = Math.max(0, Math.min(n - 1, i));
    track.scrollTo({ left: galIndex * track.clientWidth });
    updateGallery();
  }

  let scrollTimer;
  track.addEventListener("scroll", () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      if (i !== galIndex) { galIndex = i; updateGallery(); }
    }, 60);
  }, { passive: true });

  // Klik foto galeri / tombol Perbesar -> buka Fullscreen Lightbox
  track.addEventListener("click", () => openLightbox(galIndex));
  if ($("#galZoomBtn")) $("#galZoomBtn").addEventListener("click", () => openLightbox(galIndex));
  if ($("#modalShareBtn")) {
    $("#modalShareBtn").addEventListener("click", () => { if (currentVilla) shareVilla(currentVilla); });
  }
  if (lightbox) {
    lightbox.addEventListener("click", (e) => { if (e.target.closest("[data-lb-close]")) closeLightbox(); });
    $("#lbPrev").addEventListener("click", () => goTo(galIndex - 1));
    $("#lbNext").addEventListener("click", () => goTo(galIndex + 1));
    let lbStartX = 0;
    lightbox.addEventListener("touchstart", (e) => { lbStartX = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - lbStartX;
      if (Math.abs(dx) > 45) goTo(galIndex + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  $("#galPrev").addEventListener("click", () => goTo(galIndex - 1));
  $("#galNext").addEventListener("click", () => goTo(galIndex + 1));
  $("#galDots").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-i]");
    if (b) goTo(+b.dataset.i);
  });

  modal.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeModal(); });

  document.addEventListener("keydown", (e) => {
    if (lightbox && !lightbox.hidden) {
      if (e.key === "Escape") { e.preventDefault(); closeLightbox(); return; }
      if (e.key === "ArrowLeft") { goTo(galIndex - 1); return; }
      if (e.key === "ArrowRight") { goTo(galIndex + 1); return; }
    }
    if (modal.hidden) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "ArrowLeft") goTo(galIndex - 1);
    if (e.key === "ArrowRight") goTo(galIndex + 1);
    if (e.key === "Tab") {
      const f = $$('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])', modal).filter((el) => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  $("#modalBook").addEventListener("click", () => {
    if (!currentVilla) return;
    const id = currentVilla.id;
    closeModal(false);
    selectVillaInForm(id);
  });

  function selectVillaInForm(id) {
    const sel = $("#fVilla");
    sel.value = id;
    sel.dispatchEvent(new Event("change", { bubbles: true }));
    const field = sel.closest(".field");
    field.classList.remove("invalid", "flash");
    $("#pesan").scrollIntoView({ behavior: "smooth", block: "start" });
    const v = C.villas.find((x) => x.id === id);
    if (v) showUxToast(`${v.name} dipilih — silakan lengkapi jadwal menginap Anda`);
    setTimeout(() => {
      void field.offsetWidth;
      field.classList.add("flash");
      $("#fName").focus({ preventScroll: true });
    }, 650);
  }

  /* ---------------------------------------------------------------------
     BOOKING FORM → WHATSAPP + CATAT KE ADMIN
     --------------------------------------------------------------------- */
  const form = $("#bookingForm");
  const fIn = $("#fIn");
  const fOut = $("#fOut");

  const pad = (n) => String(n).padStart(2, "0");
  const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseISO = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const fmtDate = (s) => parseISO(s).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  function buildForm() {
    const fVilla = $("#fVilla");
    const fGuests = $("#fGuests");
    const fPurpose = $("#fPurpose");
    const purposeChips = $("#purposeChips");

    const opts = [
      ...C.villas.map((v) => ({ value: v.id, label: `${v.name} (${v.capacity} · ${v.bedrooms} kamar)` })),
      { value: "rekomendasi", label: "Belum yakin / minta rekomendasi admin" },
    ];
    fVilla.innerHTML =
      `<option value="" disabled selected>Pilih unit villa…</option>` +
      opts.map((o) => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join("");

    // Render pil interaktif keperluan (default aktifkan pilihan pertama agar praktis)
    const purposes = C.purposes && C.purposes.length ? C.purposes : ["Keluarga"];
    fPurpose.value = purposes[0];
    if (purposeChips) {
      purposeChips.innerHTML = purposes.map((p, idx) => `
        <button type="button" class="purpose-chip ${idx === 0 ? "active" : ""}" data-purpose="${esc(p)}" role="radio" aria-checked="${idx === 0}">
          ${esc(p)}
        </button>
      `).join("");
      purposeChips.addEventListener("click", (e) => {
        const b = e.target.closest("[data-purpose]");
        if (!b) return;
        fPurpose.value = b.dataset.purpose;
        $$(".purpose-chip", purposeChips).forEach((el) => {
          const on = el === b;
          el.classList.toggle("active", on);
          el.setAttribute("aria-checked", String(on));
        });
        b.closest(".field").classList.remove("invalid");
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    fIn.min = toISO(today);
    const tmr = new Date(today); tmr.setDate(tmr.getDate() + 1);
    fOut.min = toISO(tmr);

    // Evaluasi ringkasan lama menginap + deteksi akhir pekan
    function updateStaySummary() {
      const box = $("#staySummary");
      if (!box) return;
      if (!fIn.value || !fOut.value || fOut.value <= fIn.value) {
        box.hidden = true;
        return;
      }
      const d1 = parseISO(fIn.value);
      const d2 = parseISO(fOut.value);
      const nights = Math.round((d2 - d1) / 86400000);
      let hasWeekend = false;
      for (let i = 0; i < nights; i++) {
        const cur = new Date(d1); cur.setDate(cur.getDate() + i);
        const day = cur.getDay(); // Jumat (5) atau Sabtu (6) malam
        if (day === 5 || day === 6) { hasWeekend = true; break; }
      }
      const shortFmt = (d) => d.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" });
      box.innerHTML = `
        <span>${icon("calendar")} <strong>${nights} Malam</strong> · ${esc(shortFmt(d1))} → ${esc(shortFmt(d2))}</span>
        <span class="stay-rate-tag">${hasWeekend ? "Tarif Akhir Pekan" : "Tarif Weekday"}</span>
      `;
      box.hidden = false;
    }

    // Evaluasi kecocokan kapasitas tamu dengan unit villa yang dipilih
    function updateCapacityAdvisor() {
      const meta = $("#villaQuickMeta");
      const adv = $("#capacityAdvisor");
      const val = fVilla.value;
      const guests = Number(fGuests.value) || 0;
      const chosen = C.villas.find((x) => x.id === val);

      if (meta) {
        if (chosen) {
          meta.innerHTML = `${icon("pin")} ${esc(chosen.area)} · <strong>${esc(chosen.capacity)}</strong> · ${chosen.bedrooms} kamar tidur`;
          meta.hidden = false;
        } else {
          meta.hidden = true;
        }
      }
      if (!adv) return;
      if (!chosen || guests < 1) { adv.hidden = true; return; }

      const { max } = parseCapRange(chosen.capacity);
      if (guests > max) {
        const better = C.villas
          .map((v) => ({ v, r: parseCapRange(v.capacity) }))
          .filter((x) => x.r.max >= guests)
          .sort((a, b) => a.r.max - b.r.max)[0];
        if (better && better.v.id !== chosen.id) {
          adv.innerHTML = `
            <span>Untuk <strong>±${guests} orang</strong>, kapasitas ${esc(chosen.name)} (${esc(chosen.capacity)}) mungkin kurang leluasa.</span>
            <button type="button" class="advisor-switch" data-switch-villa="${esc(better.v.id)}">Ganti ke ${esc(better.v.name)} (${esc(better.v.capacity)})</button>
          `;
        } else {
          adv.innerHTML = `<span>Jumlah <strong>±${guests} orang</strong> melebihi kapasitas standar ${esc(chosen.name)} (${esc(chosen.capacity)}). Admin WA kami dapat membantu memberi solusi terbaik.</span>`;
        }
        adv.hidden = false;
      } else {
        adv.hidden = true;
      }
    }

    if ($("#capacityAdvisor")) {
      $("#capacityAdvisor").addEventListener("click", (e) => {
        const sw = e.target.closest("[data-switch-villa]");
        if (!sw) return;
        fVilla.value = sw.dataset.switchVilla;
        updateCapacityAdvisor();
        showUxToast(`Unit diganti ke ${villaLabel(fVilla.value)}`);
      });
    }

    // Pintasan pilih tanggal cepat (Besok / Akhir Pekan Ini)
    $$("[data-date-preset]", form).forEach((btn) => {
      btn.addEventListener("click", () => {
        const start = new Date(today);
        let nights = 1;
        if (btn.dataset.datePreset === "tomorrow") {
          start.setDate(start.getDate() + 1);
          nights = 1;
        } else if (btn.dataset.datePreset === "weekend") {
          const day = start.getDay(); // 5 = Jumat, 6 = Sabtu
          const diffToFri = (5 - day + 7) % 7;
          start.setDate(start.getDate() + (diffToFri === 0 && new Date().getHours() >= 15 ? 7 : diffToFri));
          nights = 2; // Jumat -> Minggu
        }
        const end = new Date(start);
        end.setDate(end.getDate() + nights);
        fIn.value = toISO(start);
        const minOut = new Date(start); minOut.setDate(minOut.getDate() + 1);
        fOut.min = toISO(minOut);
        fOut.value = toISO(end);
        $$("[data-date-preset]", form).forEach((b) => b.classList.toggle("active", b === btn));
        updateStaySummary();
      });
    });

    // Stepper jumlah tamu [ - ] [ + ]
    const stepGuest = (delta) => {
      const cur = Math.max(1, Math.min(100, (Number(fGuests.value) || 8) + delta));
      fGuests.value = String(cur);
      updateCapacityAdvisor();
    };
    if ($("#guestMinus")) $("#guestMinus").addEventListener("click", () => stepGuest(-1));
    if ($("#guestPlus")) $("#guestPlus").addEventListener("click", () => stepGuest(1));

    fIn.addEventListener("change", () => {
      if (!fIn.value) return;
      const next = parseISO(fIn.value); next.setDate(next.getDate() + 1);
      fOut.min = toISO(next);
      if (!fOut.value || fOut.value <= fIn.value) fOut.value = toISO(next);
      $$("[data-date-preset]", form).forEach((b) => b.classList.remove("active"));
      updateStaySummary();
    });
    fOut.addEventListener("change", () => {
      $$("[data-date-preset]", form).forEach((b) => b.classList.remove("active"));
      updateStaySummary();
    });
    fVilla.addEventListener("change", updateCapacityAdvisor);
    fGuests.addEventListener("input", updateCapacityAdvisor);

    form.addEventListener("input", (e) => {
      const f = e.target.closest(".field");
      if (f) f.classList.remove("invalid");
      $("#formError").hidden = true;
    });
    form.addEventListener("submit", onSubmit);
  }

  function villaLabel(value) {
    if (value === "rekomendasi") return "Belum yakin — mohon rekomendasi";
    const v = C.villas.find((x) => x.id === value);
    return v ? v.name : value;
  }

  function onSubmit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const errors = [];
    const mark = (name) => form.elements[name].closest(".field").classList.add("invalid");

    if (!data.villa) { errors.push("pilihan villa"); mark("villa"); }
    if (!data.name || !data.name.trim()) { errors.push("atas nama"); mark("name"); }
    if (!data.checkin) { errors.push("tanggal check-in"); mark("checkin"); }
    if (!data.checkout) { errors.push("tanggal check-out"); mark("checkout"); }
    if (!data.guests || +data.guests < 1) { errors.push("jumlah tamu"); mark("guests"); }
    if (!data.purpose) { errors.push("keperluan"); mark("purpose"); }

    const err = $("#formError");
    if (errors.length) {
      err.textContent = `Mohon lengkapi: ${errors.join(", ")}.`;
      err.hidden = false;
      return;
    }
    if (data.checkout <= data.checkin) {
      mark("checkout");
      err.textContent = "Tanggal check-out harus setelah tanggal check-in.";
      err.hidden = false;
      return;
    }

    const nights = Math.round((parseISO(data.checkout) - parseISO(data.checkin)) / 86400000);
    const chosenVilla = villaLabel(data.villa);

    trackInquiry({
      type: "form",
      target: C.villas.some((v) => v.id === data.villa) ? data.villa : "general",
      villaId: data.villa,
      villa: chosenVilla,
      name: data.name.trim(),
      checkin: data.checkin,
      checkout: data.checkout,
      nights,
      guests: Number(data.guests),
      purpose: data.purpose,
    });

    const text = [
      `${greeting}, saya ingin cek ketersediaan & harga villa.`,
      ``,
      `*DATA PEMESANAN*`,
      `• Pilihan Villa : ${chosenVilla}`,
      `• Atas Nama : ${data.name.trim()}`,
      `• Check-in : ${fmtDate(data.checkin)}`,
      `• Check-out : ${fmtDate(data.checkout)}`,
      `• Lama Menginap : ${nights} malam`,
      `• Jumlah Tamu : ± ${data.guests} orang`,
      `• Keperluan : ${data.purpose}`,
      ``,
      `Mohon info ketersediaan tanggal dan detail harganya. Terima kasih.`,
    ].join("\n");

    window.open(waLink(text), "_blank", "noopener");
  }

  /* ---------------------------------------------------------------------
     HEADER / NAV
     --------------------------------------------------------------------- */
  function initNav() {
    const header = $(".site-header");
    const nav = $("#mainNav");
    const toggle = $("#navToggle");

    const setOpen = (open) => {
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
    };
    toggle.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("click", (e) => {
      if (nav.classList.contains("open") && !e.target.closest(".site-header")) setOpen(false);
    });
    window.addEventListener("resize", () => { if (window.innerWidth >= 768) setOpen(false); });

    const heroEl = $("#hero");
    const onScroll = () => {
      const isGlass = document.body.classList.contains("glass");
      const threshold = isGlass && heroEl ? Math.max(40, heroEl.offsetHeight - 135) : 8;
      header.classList.toggle("scrolled", window.scrollY > threshold);
    };
    window.__syncHeaderScroll = onScroll;
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------------------------------------------------------------------
     60FPS REVEAL + TACTILE FEEDBACK (STATIC & LIQUID GLASS)
     --------------------------------------------------------------------- */
  function initReveal() {
    $$(".section-head, .booking-form, .booking-info").forEach((el) => el.classList.add("reveal"));
    [".villa-grid", ".features", ".testi-grid", ".faq-list", ".locations"].forEach((sel) => {
      const box = $(sel);
      if (!box) return;
      Array.from(box.children).forEach((child, idx) => {
        child.style.setProperty("--stagger", `${Math.min(idx, 4) * 42}ms`);
      });
    });

    const els = $$(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach((el) => el.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.04, rootMargin: "0px 0px 45px 0px" });
    els.forEach((el) => io.observe(el));
  }

  function initUxEnhancements() {
    // Aktifkan respons :active instan tanpa delay 300ms di iOS Safari
    document.addEventListener("touchstart", () => {}, { passive: true });

    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const header = $(".site-header");

    // 1. Garis progres scroll di bawah sticky header
    let prog = $(".scroll-progress", header);
    if (header && !prog) {
      prog = document.createElement("div");
      prog.className = "scroll-progress";
      header.appendChild(prog);
    }

    // 2. Parallax halus foto Hero + update progres baca (GPU translate3d)
    const heroBg = $("#heroBg");
    let ticking = false;
    const updateScrollFx = () => {
      ticking = false;
      const y = window.scrollY || 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (prog) prog.style.transform = `scaleX(${Math.min(1, Math.max(0, y / max))})`;
      if (!reduceMotion && heroBg && y < window.innerHeight * 1.15) {
        heroBg.style.transform = `translate3d(0, ${(y * 0.14).toFixed(1)}px, 0) scale(1.03)`;
      }
    };
    window.addEventListener("scroll", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(updateScrollFx); }
    }, { passive: true });
    updateScrollFx();

    // 3. Scrollspy menu navigasi aktif
    if ("IntersectionObserver" in window) {
      const navLinks = $$('.main-nav a[href^="#"]:not(.btn)');
      const secObserver = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const id = "#" + en.target.id;
          navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === id));
        });
      }, { rootMargin: "-35% 0px -55% 0px" });
      $$("main section[id]").forEach((sec) => secObserver.observe(sec));
    }

    if (reduceMotion) return;

    // 4. Instant Tactile Physics untuk STATIC maupun LIQUID GLASS (60fps RAF-throttled)
    const INTERACTIVE = ".btn, .wa-float, .modal-close, .gallery-nav, .nav-toggle, .filter-pill, .purpose-chip, .preset-chip, .stepper-btn, .card-icon-pill";
    let glassRaf = 0;

    const applyPointerCoords = (el, clientX, clientY, magnetic = true) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const px = Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100));
      const py = Math.max(0, Math.min(100, ((clientY - r.top) / r.height) * 100));
      const dx = px - 50;
      const dy = py - 50;
      el.style.setProperty("--gx", `${px.toFixed(1)}%`);
      el.style.setProperty("--gy", `${py.toFixed(1)}%`);
      if (document.body.classList.contains("glass")) {
        const angle = Math.round((Math.atan2(dy, dx) * 180) / Math.PI + 90);
        el.style.setProperty("--g-angle", `${angle}deg`);
        if (magnetic) {
          el.style.setProperty("--mx", `${((dx / 50) * 3.2).toFixed(2)}px`);
          el.style.setProperty("--my", `${((dy / 50) * 2.2).toFixed(2)}px`);
        }
      }
    };

    document.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return; // hemat baterai & GPU di layar sentuh saat scroll
      const btn = e.target.closest(".btn");
      if (!btn || glassRaf) return;
      const cx = e.clientX, cy = e.clientY;
      glassRaf = requestAnimationFrame(() => {
        glassRaf = 0;
        applyPointerCoords(btn, cx, cy, true);
      });
    }, { passive: true });

    document.addEventListener("pointerout", (e) => {
      const btn = e.target.closest && e.target.closest(".btn");
      if (!btn || (e.relatedTarget && btn.contains(e.relatedTarget))) return;
      btn.style.setProperty("--mx", "0px");
      btn.style.setProperty("--my", "0px");
      btn.style.setProperty("--gx", "28%");
      btn.style.setProperty("--gy", "14%");
      btn.style.setProperty("--g-angle", "135deg");
      btn.classList.remove("is-pressing");
    }, { passive: true });

    // Respons tekan instan (<16ms) baik untuk Static maupun Liquid Glass!
    document.addEventListener("pointerdown", (e) => {
      const el = e.target.closest(INTERACTIVE);
      if (!el || el.disabled) return;
      el.classList.remove("glass-pop", "static-pop");
      el.classList.add("is-pressing");

      if (el.classList.contains("btn")) {
        applyPointerCoords(el, e.clientX, e.clientY, false);
        const r = el.getBoundingClientRect();
        const rip = document.createElement("span");
        rip.className = "glass-ripple";
        rip.style.left = `${e.clientX - r.left}px`;
        rip.style.top = `${e.clientY - r.top}px`;
        el.appendChild(rip);
        rip.addEventListener("animationend", () => rip.remove(), { once: true });
      }
    }, { passive: true });

    const releasePress = (e) => {
      const el = (e.target && e.target.closest && e.target.closest(INTERACTIVE)) || $(".is-pressing");
      if (!el) return;
      el.classList.remove("is-pressing", "glass-pop", "static-pop");
      void el.offsetWidth;
      const popClass = document.body.classList.contains("glass") ? "glass-pop" : "static-pop";
      el.classList.add(popClass);
      el.addEventListener("animationend", () => {
        el.classList.remove(popClass);
        if (el.classList.contains("btn")) {
          el.style.setProperty("--mx", "0px");
          el.style.setProperty("--my", "0px");
        }
      }, { once: true });
    };
    document.addEventListener("pointerup", releasePress, { passive: true });
    document.addEventListener("pointercancel", releasePress, { passive: true });
  }

  /* ---------------------------------------------------------------------
     APPEARANCE: tema, font, layout, gaya tombol
     --------------------------------------------------------------------- */
  const FONT_WEIGHTS = "wght@400;500;600;700";
  const lumin = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
  };
  function loadFont(name) {
    if (!name || document.querySelector(`link[data-font="${name}"]`)) return;
    const l = document.createElement("link");
    l.rel = "stylesheet"; l.dataset.font = name;
    l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(name).replace(/%20/g, "+")}:${FONT_WEIGHTS}&display=swap`;
    document.head.appendChild(l);
  }
  function applyAppearance(a) {
    a = a || DEFAULT_CFG.appearance;
    const root = document.documentElement, body = document.body;
    const col = a.colors || {};
    ["bg", "sand", "ink", "bronze", "dark"].forEach((k) => {
      if (/^#[0-9a-f]{6}$/i.test(col[k])) root.style.setProperty(`--${k}`, col[k]);
    });
    if (/^#[0-9a-f]{6}$/i.test(col.bronze)) {
      root.style.setProperty("--on-accent", lumin(col.bronze) > 0.42 ? "#1c1410" : "#ffffff");
    }
    const serif = ["Playfair Display", "Cormorant Garamond", "Lora", "Libre Baskerville"].includes(a.fontSerif) ? a.fontSerif : "Playfair Display";
    const sans = ["Plus Jakarta Sans", "Inter", "DM Sans", "Poppins"].includes(a.fontSans) ? a.fontSans : "Plus Jakarta Sans";
    loadFont(serif); loadFont(sans);
    root.style.setProperty("--serif", `"${serif}", Georgia, serif`);
    root.style.setProperty("--sans", `"${sans}", "Segoe UI", system-ui, sans-serif`);
    root.style.setProperty("--hero-ov", String(Math.max(0.3, Math.min(1.6, Number(a.heroOverlay) || 1))));
    body.classList.toggle("glass", a.buttonStyle === "glass");
    if (typeof window.__syncHeaderScroll === "function") window.__syncHeaderScroll();
    body.dataset.radius = a.radius || "soft";
    body.dataset.hero = a.heroAlign || "left";
    body.dataset.cols = String(a.catalogColumns || 2);

    const hidden = new Set();
    (a.sections || []).forEach((s, i) => {
      const el = document.querySelector(`[data-section="${s.id}"]`);
      if (!el) return;
      el.style.order = String(i);
      el.hidden = s.visible === false && s.id !== "hero";
      if (el.hidden) hidden.add(s.id);
    });
    const navMap = { villa: "#villa", keunggulan: "#keunggulan", ulasan: "#ulasan", faq: "#faq", lokasi: "#lokasi", pesan: "#pesan" };
    $$(".main-nav a").forEach((l) => {
      const id = Object.keys(navMap).find((k) => navMap[k] === l.getAttribute("href"));
      l.hidden = !!(id && hidden.has(id));
    });
  }
  window.__applyAppearance = applyAppearance;

  function initSmartDockAndDeepLink() {
    const dock = $("#mobileDock");
    const heroSec = $("#hero");
    const bookSec = $("#pesan");

    if (dock) {
      let heroVisible = true;
      let bookVisible = false;
      let scrollingDownFast = false;
      let lastY = window.scrollY || 0;
      let idleTimer;

      const syncDock = () => {
        const show = !heroVisible && !bookVisible && modal.hidden && !scrollingDownFast;
        dock.classList.toggle("visible", show);
      };
      if ("IntersectionObserver" in window) {
        const obs = new IntersectionObserver((entries) => {
          entries.forEach((en) => {
            if (en.target === heroSec) heroVisible = en.isIntersecting;
            if (en.target === bookSec) bookVisible = en.isIntersecting;
          });
          syncDock();
        }, { threshold: 0.14 });
        if (heroSec) obs.observe(heroSec);
        if (bookSec) obs.observe(bookSec);
      }
      window.addEventListener("scroll", () => {
        const y = window.scrollY || 0;
        const dy = y - lastY;
        lastY = y;
        if (dy > 16) { scrollingDownFast = true; syncDock(); }
        else if (dy < -8) { scrollingDownFast = false; syncDock(); }
        clearTimeout(idleTimer);
        idleTimer = setTimeout(() => { scrollingDownFast = false; syncDock(); }, 320);
      }, { passive: true });
    }

    // Deep-link: jika pengunjung membuka link #villa-1 s/d #villa-4 dari grup WA keluarga
    const openFromHash = () => {
      const h = (window.location.hash || "").slice(1);
      if (C.villas.some((v) => v.id === h)) {
        setTimeout(() => openModal(h, null, 0), 180);
      }
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
  }

  applyAppearance(C.appearance);
  hydrateIcons();
  fillStaticAndContent();
  renderCatalog();
  renderLocations();
  buildForm();
  initNav();
  initReveal();
  initUxEnhancements();
  initSmartDockAndDeepLink();
}
})();
