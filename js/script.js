/* =========================================================
   script.js
   Interaktivitas website profil. File ini dipakai oleh semua
   halaman, jadi setiap fitur mengecek dulu apakah elemennya
   ada di halaman yang sedang dibuka. Kalau tidak ada, fungsinya
   langsung berhenti (return) dan tidak menimbulkan error.

   Isi file:
   1. Skill bar      -> index.html
   2. Scroll reveal  -> index.html, education.html, achievements.html
   3. Galeri foto    -> gallery.html (tilt 3D + lightbox)
   4. Tombol kembali ke atas -> semua halaman
   5. Tema gelap / terang    -> semua halaman
   6. Validasi form kontak   -> contact.html
   7. Lightbox Roboholic     -> achievements.html
   8. Parallax kontur hero   -> semua halaman (.page-hero--contour)
   9. Hover teks footer      -> semua halaman (rolling-letter pada .site-footer ul a)
   10. Animasi menu mobile   -> semua halaman (hamburger & tombol 'X' offcanvas)
   11. Lime wipe list        -> education.html, achievements.html (.track-table)
   12. Kontur hero bergerak  -> semua halaman (.page-hero--contour)
   ========================================================= */

'use strict';

// Pengguna bisa mematikan animasi lewat pengaturan perangkatnya.
// Kalau itu terjadi, semua animasi di bawah dilewati.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Cek apakah browser mendukung IntersectionObserver
const hasObserver = 'IntersectionObserver' in window;

document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();
  initSkillBars();
  initScrollReveal();
  initGallery();
  initRoboholicLightbox();
  initBackToTop();
  initContactForm();
  initHeroContours();
  initHeroParallax();
  initFooterRollLinks();
  initMobileMenuButtons();
  initTrackWipeReveal();
});


/* =========================================================
   1. SKILL BAR
   Saat bagian Keahlian terlihat di layar, batang terisi sesuai
   persentasenya dan angkanya menghitung naik dari 0%.
   Target persentase dibaca dari atribut data-level di HTML.
   ========================================================= */
function initSkillBars() {
  const groups = document.querySelectorAll('.skill-group');
  if (groups.length === 0) return;

  // Mengisi satu grup (Bahasa Pemrograman / Alat & Software).
  // Setiap baris dimulai dengan jeda 100 ms supaya terisi bergantian.
  function fillGroup(group) {
    group.querySelectorAll('.skill-item').forEach((item, i) => {
      const bar   = item.querySelector('.skill-bar-fill');
      const pct   = item.querySelector('.skill-pct');
      const level = Number(bar.dataset.level) || 0;

      if (reduceMotion) {
        bar.style.width = level + '%';
        pct.textContent = level + '%';
        return;
      }

      const delay = i * 100;
      bar.style.transitionDelay = delay + 'ms'; // lebar batang dianimasikan oleh CSS transition
      bar.style.width = level + '%';
      countUp(pct, level, 1200, delay);          // angka dianimasikan oleh JavaScript
    });
  }

  // Browser lama atau animasi dimatikan: langsung tampilkan hasil akhir
  if (!hasObserver || reduceMotion) {
    groups.forEach(fillGroup);
    return;
  }

  // Awalnya semua angka dimulai dari 0%
  document.querySelectorAll('.skill-pct').forEach(p => { p.textContent = '0%'; });

  // Observer: "beri tahu saya saat elemen ini masuk ke layar"
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      fillGroup(entry.target);
      obs.unobserve(entry.target); // animasi hanya sekali
    });
  }, { threshold: 0.35 }); // 35% bagian grup sudah terlihat

  groups.forEach(group => observer.observe(group));
}

// Menghitung naik dari 0 sampai target dalam waktu tertentu.
// Easing "ease-out" sama dengan kurva CSS pada .skill-bar-fill,
// sehingga angka dan batang bergerak seirama.
function countUp(el, target, duration, delay) {
  const start = performance.now() + delay;

  function step(now) {
    const t = Math.min(Math.max((now - start) / duration, 0), 1); // progres 0..1
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(target * eased) + '%';
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}


/* =========================================================
   2. SCROLL REVEAL
   Elemen ber-class "reveal" muncul halus saat di-scroll.
   Keadaan tersembunyi (.reveal-pending) diberikan oleh JavaScript,
   jadi kalau JavaScript gagal dimuat, konten tetap terlihat.
   Atribut data-delay (opsional) memberi jeda agar muncul bergantian.
   ========================================================= */
function initScrollReveal() {
  const targets = document.querySelectorAll('.reveal:not(.track-table)');
  if (targets.length === 0) return;
  if (!hasObserver || reduceMotion) return; // biarkan semua terlihat

  targets.forEach(el => {
    el.classList.add('reveal-pending');
    if (el.dataset.delay) el.style.transitionDelay = el.dataset.delay + 'ms';
  });

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove('reveal-pending');
      obs.unobserve(entry.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  targets.forEach(el => observer.observe(el));
}


/* =========================================================
   3. GALERI FOTO (gallery.html)
   - Tilt 3D : kartu miring mengikuti kursor (hanya perangkat dengan mouse)
   - Lightbox: klik foto untuk memperbesar (semua perangkat)
   ========================================================= */
function initGallery() {
  const cards = document.querySelectorAll('.gallery-item .photo-card');
  if (cards.length === 0) return;

  initTilt(cards);
  initLightbox(cards);
}

/* ---------- 3a. Tilt 3D ---------- */
function initTilt(cards) {
  // Di HP tidak ada kursor, jadi efek ini hanya untuk mouse/trackpad
  const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!hasMouse || reduceMotion) return;

  const MAX_TILT = 10; // kemiringan maksimal (derajat)

  cards.forEach(card => {
    // Posisi kursor dihitung terhadap pembungkusnya (.gallery-item) yang tidak ikut
    // miring, supaya hasil hitungan tidak ikut bergeser saat kartu berputar.
    const cell = card.closest('.gallery-item');

    cell.addEventListener('mouseenter', () => {
      card.classList.add('is-tilting');
    });

    cell.addEventListener('mousemove', event => {
      const rect = cell.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;  // 0 (kiri)  .. 1 (kanan)
      const y = (event.clientY - rect.top) / rect.height;  // 0 (atas)  .. 1 (bawah)

      const rotateY = (x - 0.5) * 2 * MAX_TILT;  // kursor di kanan -> sisi kanan menjauh
      const rotateX = (0.5 - y) * 2 * MAX_TILT;  // kursor di atas  -> sisi atas menjauh

      card.style.transform =
        `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-8px)`;
    });

    cell.addEventListener('mouseleave', () => {
      card.classList.remove('is-tilting');
      card.style.transform = ''; // kembali ke posisi awal (dianimasikan oleh CSS)
    });
  });
}

/* ---------- 3b. Lightbox ---------- */
function initLightbox(cards) {
  // Kumpulkan data foto dari HTML (src, alt, keterangan) ke dalam array
  const photos = Array.from(cards).map(card => {
    const img = card.querySelector('img');
    const cap = card.querySelector('figcaption');
    return {
      src: img.getAttribute('src'),
      alt: img.alt,
      caption: cap ? cap.textContent.trim() : ''
    };
  });

  // Bangun elemen lightbox lewat JavaScript, lalu tempel ke <body>
  const box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Penampil foto');
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `
    <div class="lightbox-counter" aria-live="polite"></div>
    <button type="button" class="lightbox-btn lightbox-close" aria-label="Tutup">
      <i class="fas fa-xmark" aria-hidden="true"></i>
    </button>
    <button type="button" class="lightbox-btn lightbox-nav lightbox-prev" aria-label="Foto sebelumnya">
      <i class="fas fa-chevron-left" aria-hidden="true"></i>
    </button>
    <figure class="lightbox-figure">
      <img class="lightbox-img" alt="">
      <figcaption class="lightbox-caption"></figcaption>
    </figure>
    <button type="button" class="lightbox-btn lightbox-nav lightbox-next" aria-label="Foto berikutnya">
      <i class="fas fa-chevron-right" aria-hidden="true"></i>
    </button>
  `;
  document.body.appendChild(box);

  const img     = box.querySelector('.lightbox-img');
  const caption = box.querySelector('.lightbox-caption');
  const counter = box.querySelector('.lightbox-counter');
  const btnClose = box.querySelector('.lightbox-close');
  const btnPrev  = box.querySelector('.lightbox-prev');
  const btnNext  = box.querySelector('.lightbox-next');

  let current = 0;       // indeks foto yang sedang tampil
  let lastFocused = null; // elemen yang difokus sebelum lightbox dibuka

  // Menampilkan foto ke-index. Setelah foto terakhir kembali ke foto pertama.
  function show(index) {
    current = (index + photos.length) % photos.length;
    const photo = photos[current];

    // Redupkan sebentar sampai gambar baru selesai dimuat
    if (img.getAttribute('src') !== photo.src) {
      img.classList.add('is-changing');
      img.onload = img.onerror = () => img.classList.remove('is-changing');
      img.src = photo.src;
    }
    img.alt = photo.alt;
    caption.textContent = photo.caption;
    counter.textContent = (current + 1) + ' / ' + photos.length;

    // Muat lebih awal foto sebelum & sesudahnya agar perpindahan terasa cepat
    [current - 1, current + 1].forEach(i => {
      new Image().src = photos[(i + photos.length) % photos.length].src;
    });
  }

  function open(index, trigger) {
    lastFocused = trigger || document.activeElement;
    show(index);

    // Kunci scroll halaman; padding menjaga tampilan tidak bergeser saat scrollbar hilang
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.paddingRight = scrollbarWidth + 'px';
    document.body.classList.add('lightbox-open');

    box.classList.add('is-open');
    box.setAttribute('aria-hidden', 'false');
    btnClose.focus();
  }

  function close() {
    box.classList.remove('is-open');
    box.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lightbox-open');
    document.body.style.paddingRight = '';
    if (lastFocused) lastFocused.focus({ preventScroll: true });
  }

  // --- Klik foto di galeri membuka lightbox ---
  cards.forEach((card, index) => {
    // Supaya bisa dibuka juga dengan keyboard (Tab lalu Enter/Spasi)
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', 'Perbesar foto: ' + photos[index].caption);

    card.addEventListener('click', () => open(index, card));
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open(index, card);
      }
    });
  });

  // --- Tombol di dalam lightbox ---
  btnClose.addEventListener('click', close);
  btnPrev.addEventListener('click', () => show(current - 1));
  btnNext.addEventListener('click', () => show(current + 1));

  // Klik area gelap di luar foto menutup lightbox
  box.addEventListener('click', event => {
    if (event.target === box) close();
  });

  // --- Keyboard: Esc menutup, panah kiri/kanan berpindah foto ---
  document.addEventListener('keydown', event => {
    if (!box.classList.contains('is-open')) return;

    if (event.key === 'Escape')           close();
    else if (event.key === 'ArrowLeft')   show(current - 1);
    else if (event.key === 'ArrowRight')  show(current + 1);
    else if (event.key === 'Tab')         keepFocusInside(event);
  });

  // Tab hanya berputar di antara tiga tombol lightbox (tidak keluar ke halaman di belakangnya)
  function keepFocusInside(event) {
    const focusable = [btnClose, btnPrev, btnNext];
    const first = focusable[0];
    const last  = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  // --- Geser (swipe) di layar sentuh ---
  let touchStartX = 0;
  let touchStartY = 0;

  box.addEventListener('touchstart', event => {
    touchStartX = event.changedTouches[0].clientX;
    touchStartY = event.changedTouches[0].clientY;
  }, { passive: true });

  box.addEventListener('touchend', event => {
    const dx = event.changedTouches[0].clientX - touchStartX;
    const dy = event.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      show(dx < 0 ? current + 1 : current - 1); // geser kiri = foto berikutnya
    }
  }, { passive: true });
}


/* =========================================================
   4. TOMBOL KEMBALI KE ATAS
   Dibuat lewat JavaScript, jadi tidak perlu menyalin HTML-nya
   ke setiap halaman. Muncul setelah halaman di-scroll 300px.
   ========================================================= */
function initBackToTop() {
  const SHOW_AFTER = 300; // piksel
  const scroller = document.getElementById('mainPanel') || window;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'back-to-top';
  button.setAttribute('aria-label', 'Kembali ke atas');
  button.innerHTML = '<i class="fas fa-arrow-up" aria-hidden="true"></i>';
  document.body.appendChild(button);

  function getScrollTop() {
    return scroller === window ? window.scrollY : scroller.scrollTop;
  }

  function toggleButton() {
    button.classList.toggle('is-visible', getScrollTop() > SHOW_AFTER);
  }

  scroller.addEventListener('scroll', toggleButton, { passive: true });
  button.addEventListener('click', () => {
    scroller.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  toggleButton(); // cek kondisi awal (misalnya halaman dibuka di tengah)
}


/* =========================================================
   5. TEMA GELAP / TERANG
   Tombol bulan/matahari di navbar menambah atau melepas class
   "dark-mode" pada <html>. Pilihan disimpan di localStorage,
   sehingga tetap berlaku saat pindah halaman atau membuka ulang.
   (Skrip kecil di <head> tiap halaman menerapkan tema tersimpan
   lebih awal supaya tidak berkedip putih. Kuncinya harus sama: 'theme'.)
   ========================================================= */
const THEME_KEY = 'theme'; // nilainya 'dark' atau 'light'

// localStorage bisa melempar error (mis. diblokir browser), jadi dibungkus try/catch
function getSavedTheme() {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch (error) {
    return null;
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    // penyimpanan tidak tersedia: tema tetap berganti, hanya tidak diingat
  }
}

// Menerapkan tema ke halaman dan menyinkronkan semua tombol tema
function applyTheme(theme) {
  const isDark = theme === 'dark';
  const root = document.documentElement;

  root.classList.toggle('dark-mode', isDark); // true = tambah class, false = lepas class
  root.setAttribute('data-bs-theme', isDark ? 'dark' : 'light'); // agar komponen Bootstrap ikut gelap

  document.querySelectorAll('.theme-toggle').forEach(button => {
    button.setAttribute('aria-pressed', String(isDark));
    button.title = isDark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap';
  });
}

function initThemeToggle() {
  // Ada dua tombol per halaman (versi desktop dan versi HP), keduanya ikut dikendalikan
  const buttons = document.querySelectorAll('.theme-toggle');
  if (buttons.length === 0) return;

  applyTheme(getSavedTheme());

  buttons.forEach(button => {
    button.addEventListener('click', () => {
      const isDark = document.documentElement.classList.contains('dark-mode');
      const nextTheme = isDark ? 'light' : 'dark';

      applyTheme(nextTheme);
      saveTheme(nextTheme);
    });
  });
}


/* =========================================================
   6. VALIDASI FORM KONTAK (contact.html)
   Memvalidasi input Nama, Email, dan Pesan sebelum form
   dikirim, menampilkan pesan error/sukses dengan textContent.
   ========================================================= */
function initContactForm() {
  const form = document.querySelector('#form-kontak');
  if (!form) return; // berhenti jika bukan halaman contact.html

  const inputNama  = form.querySelector('#nama');
  const inputEmail = form.querySelector('#email');
  const inputPesan = form.querySelector('#pesan');

  const errNama  = form.querySelector('#error-nama');
  const errEmail = form.querySelector('#error-email');
  const errPesan = form.querySelector('#error-pesan');
  const statusBox = form.querySelector('#status-pesan');

  // Helper untuk menampilkan / menghapus error pada masing-masing input
  function setFieldError(input, errorEl, message) {
    errorEl.textContent = message;
    input.classList.toggle('is-invalid-input', Boolean(message));
  }

  // Hapus pesan error secara langsung saat pengguna mulai mengetik ulang
  [
    [inputNama, errNama],
    [inputEmail, errEmail],
    [inputPesan, errPesan]
  ].forEach(([input, errorEl]) => {
    input.addEventListener('input', () => {
      if (errorEl.textContent) setFieldError(input, errorEl, '');
      if (statusBox.classList.contains('is-success')) {
        statusBox.classList.remove('is-success');
        statusBox.textContent = '';
      }
    });
  });

  // Tangani event submit form
  form.addEventListener('submit', event => {
    event.preventDefault(); // cegah halaman reload

    const nama  = inputNama.value.trim();
    const email = inputEmail.value.trim();
    const pesan = inputPesan.value.trim();
    const polaEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    let firstInvalid = null;

    // 1. Validasi Nama
    if (!nama) {
      setFieldError(inputNama, errNama, 'Nama wajib diisi.');
      firstInvalid = firstInvalid || inputNama;
    } else {
      setFieldError(inputNama, errNama, '');
    }

    // 2. Validasi Email
    if (!email) {
      setFieldError(inputEmail, errEmail, 'Email wajib diisi.');
      firstInvalid = firstInvalid || inputEmail;
    } else if (!polaEmail.test(email)) {
      setFieldError(inputEmail, errEmail, 'Format email tidak valid (contoh: nama@gmail.com).');
      firstInvalid = firstInvalid || inputEmail;
    } else {
      setFieldError(inputEmail, errEmail, '');
    }

    // 3. Validasi Pesan
    if (!pesan) {
      setFieldError(inputPesan, errPesan, 'Pesan tidak boleh kosong.');
      firstInvalid = firstInvalid || inputPesan;
    } else if (pesan.length < 10) {
      setFieldError(inputPesan, errPesan, 'Pesan minimal berisi 10 karakter.');
      firstInvalid = firstInvalid || inputPesan;
    } else {
      setFieldError(inputPesan, errPesan, '');
    }

    // Jika ada yang tidak valid, arahkan kursor ke kolom bermasalah pertama
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    // Jika semua valid: tampilkan konfirmasi aman dengan textContent & reset form
    statusBox.textContent = `Terima kasih, ${nama}! Pesan Anda telah diterima dan akan segera direspons.`;
    statusBox.classList.add('is-success');
    form.reset();
  });
}


/* =========================================================
   7. LIGHTBOX DOKUMENTASI ROBOHOLIC (achievements.html)
   Saat kartu "UKM Roboholic PENS" diklik, tampilkan lightbox
   berisi pemutar video (preload="none" + poster) dan deskripsi
   proyek robotik di bawahnya.
   ========================================================= */
function initRoboholicLightbox() {
  const trigger = document.getElementById('roboholicCard');
  const docsContainer = document.getElementById('roboholicDocs');
  if (!trigger || !docsContainer) return;

  const items = Array.from(docsContainer.querySelectorAll('.robo-doc-item')).map(el => ({
    src: el.dataset.src || '',
    poster: el.dataset.poster || '',
    title: el.dataset.title || '',
    desc: el.dataset.desc || ''
  }));

  if (items.length === 0) return;

  // Bangun elemen lightbox lewat JavaScript
  const box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Dokumentasi UKM Roboholic PENS');
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `
    <div class="lightbox-counter" aria-live="polite"></div>
    <button type="button" class="lightbox-btn lightbox-close" aria-label="Tutup">
      <i class="fas fa-xmark" aria-hidden="true"></i>
    </button>
    <button type="button" class="lightbox-btn lightbox-nav lightbox-prev" aria-label="Video sebelumnya">
      <i class="fas fa-chevron-left" aria-hidden="true"></i>
    </button>
    <div class="robo-lightbox-content">
      <div class="robo-video-slot"></div>
      <div class="robo-lightbox-info">
        <h3 class="robo-lightbox-title"></h3>
        <p class="robo-lightbox-desc"></p>
      </div>
      <div class="robo-lightbox-dots" role="tablist" aria-label="Pilih video dokumentasi"></div>
    </div>
    <button type="button" class="lightbox-btn lightbox-nav lightbox-next" aria-label="Video berikutnya">
      <i class="fas fa-chevron-right" aria-hidden="true"></i>
    </button>
  `;
  document.body.appendChild(box);

  const counter   = box.querySelector('.lightbox-counter');
  const videoSlot = box.querySelector('.robo-video-slot');
  const titleEl   = box.querySelector('.robo-lightbox-title');
  const descEl    = box.querySelector('.robo-lightbox-desc');
  const dotsWrap  = box.querySelector('.robo-lightbox-dots');
  const btnClose  = box.querySelector('.lightbox-close');
  const btnPrev   = box.querySelector('.lightbox-prev');
  const btnNext   = box.querySelector('.lightbox-next');

  // Buat tombol titik indikator sesuai jumlah video
  const dots = items.map((item, idx) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'robo-lightbox-dot';
    dot.setAttribute('aria-label', 'Video ' + (idx + 1) + ': ' + item.title);
    dot.addEventListener('click', () => show(idx));
    dotsWrap.appendChild(dot);
    return dot;
  });

  let current = 0;

  function stopCurrentVideo() {
    const activeVideo = videoSlot.querySelector('video');
    if (activeVideo) {
      activeVideo.pause();
      activeVideo.removeAttribute('src');
    }
  }

  function show(index) {
    stopCurrentVideo();
    current = (index + items.length) % items.length;
    const item = items[current];

    // Buat tag <video> baru dengan preload="none" & poster agar hemat bandwidth
    const video = document.createElement('video');
    video.className = 'robo-lightbox-video';
    video.controls = true;
    video.playsInline = true;
    video.setAttribute('preload', 'none');
    if (item.poster) video.setAttribute('poster', item.poster);
    video.setAttribute('src', item.src);

    videoSlot.innerHTML = '';
    videoSlot.appendChild(video);

    titleEl.textContent = item.title;
    descEl.textContent  = item.desc;
    counter.textContent = (current + 1) + ' / ' + items.length;

    dots.forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === current);
    });
  }

  function open() {
    show(0);
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.paddingRight = scrollbarWidth + 'px';
    document.body.classList.add('lightbox-open');

    box.classList.add('is-open');
    box.setAttribute('aria-hidden', 'false');
    btnClose.focus();
  }

  function close() {
    stopCurrentVideo();
    box.classList.remove('is-open');
    box.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lightbox-open');
    document.body.style.paddingRight = '';
    trigger.focus({ preventScroll: true });
  }

  // Trigger buka lightbox dari kartu UKM Roboholic PENS (klik & keyboard)
  trigger.addEventListener('click', open);
  trigger.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open();
    }
  });

  btnClose.addEventListener('click', close);
  btnPrev.addEventListener('click', () => show(current - 1));
  btnNext.addEventListener('click', () => show(current + 1));

  // Klik area gelap di luar konten menutup lightbox
  box.addEventListener('click', event => {
    if (event.target === box) close();
  });

  // Navigasi keyboard (Esc, panah kiri/kanan, dan perangkap fokus Tab)
  document.addEventListener('keydown', event => {
    if (!box.classList.contains('is-open')) return;

    if (event.key === 'Escape')          close();
    else if (event.key === 'ArrowLeft')  show(current - 1);
    else if (event.key === 'ArrowRight') show(current + 1);
    else if (event.key === 'Tab') {
      const focusable = [btnClose, btnPrev, ...dots, btnNext];
      const first = focusable[0];
      const last  = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  // Geser (swipe) di layar sentuh HP
  let touchStartX = 0;
  let touchStartY = 0;

  box.addEventListener('touchstart', event => {
    touchStartX = event.changedTouches[0].clientX;
    touchStartY = event.changedTouches[0].clientY;
  }, { passive: true });

  box.addEventListener('touchend', event => {
    const dx = event.changedTouches[0].clientX - touchStartX;
    const dy = event.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      show(dx < 0 ? current + 1 : current - 1);
    }
  }, { passive: true });
}

/* =========================================================
   8. PARALLAX GARIS KONTUR HERO (semua halaman)
   Memantau scroll pada #mainPanel agar lapisan canvas/SVG
   bergeser halus saat hero di-scroll keluar layar.
   ========================================================= */
function initHeroParallax() {
  if (reduceMotion) return;

  const scroller = document.getElementById('mainPanel') || window;
  const heroes   = document.querySelectorAll('.page-hero--contour');
  if (heroes.length === 0) return;

  const items = [];
  heroes.forEach(hero => {
    const layer = hero.querySelector('.hero-contours-canvas') || hero.querySelector('.hero-contours svg');
    if (layer) items.push({ hero, layer });
  });
  if (items.length === 0) return;

  let ticking = false;

  function update() {
    const rawScroll = scroller === window ? window.scrollY : scroller.scrollTop;

    items.forEach(({ hero, layer }) => {
      const heroHeight = hero.offsetHeight;
      if (rawScroll >= -50 && rawScroll <= heroHeight + 50) {
        const clamped = Math.min(Math.max(rawScroll, 0), heroHeight);
        const offset  = clamped * 0.25; // selaras dengan top: -30% & height: 140% di CSS
        layer.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
      }
    });
    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      requestAnimationFrame(update);
      ticking = true;
    }
  }

  scroller.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  update();
}

/* =========================================================
   9. HOVER ROLLING-LETTER FOOTER (semua halaman)
   Memecah teks link menu di .site-footer ul a menjadi huruf
   per-slot agar bergulir naik secara berurutan (stagger) saat
   di-hover, meniru gaya kinetic footer. Salinan huruf kedua
   dirender lewat CSS ::after (attr(data-char)) supaya teks
   seperti email tetap bersih saat disalin (copy-paste).
   ========================================================= */
function initFooterRollLinks() {
  if (reduceMotion) return;

  const links = document.querySelectorAll('.site-footer ul a');
  if (links.length === 0) return;

  const MAX_TOTAL_STAGGER = 160; // ms — menjaga link panjang & pendek terasa sama sigap
  const MAX_STEP = 22;           // ms jeda maksimal antar huruf

  links.forEach(link => {
    // Lewati bila sudah diproses atau berisi elemen HTML lain (mis. ikon)
    if (link.dataset.rollInit || link.children.length > 0) return;

    const text = link.textContent.trim().replace(/\s+/g, ' ');
    if (!text) return;

    link.dataset.rollInit = 'true';
    link.classList.add('roll-link');
    link.setAttribute('aria-label', text);

    const charTotal = text.replace(/ /g, '').length;
    const step = charTotal > 1 ? Math.min(MAX_STEP, MAX_TOTAL_STAGGER / (charTotal - 1)) : 0;

    const words = text.split(' ');
    const fragment = document.createDocumentFragment();
    let charIndex = 0;

    words.forEach((word, wIdx) => {
      const wordSpan = document.createElement('span');
      wordSpan.className = 'roll-word';
      wordSpan.setAttribute('aria-hidden', 'true');

      Array.from(word).forEach(ch => {
        const slot = document.createElement('span');
        slot.className = 'roll-char';

        const inner = document.createElement('span');
        inner.className = 'roll-char-inner';
        inner.textContent = ch;
        inner.setAttribute('data-char', ch);
        inner.style.setProperty('--d', (charIndex * step).toFixed(1) + 'ms');

        slot.appendChild(inner);
        wordSpan.appendChild(slot);
        charIndex++;
      });

      fragment.appendChild(wordSpan);

      if (wIdx < words.length - 1) {
        const space = document.createElement('span');
        space.className = 'roll-space';
        space.setAttribute('aria-hidden', 'true');
        space.textContent = ' ';
        fragment.appendChild(space);
      }
    });

    link.textContent = '';
    link.appendChild(fragment);
  });
}

/* =========================================================
   10. ANIMASI TOMBOL HAMBURGER & 'X' OFFCANVAS (semua halaman)
   Menunda penutupan offcanvas sedikit saat klik tombol 'X'
   supaya morphing X -> 2 garis sempat terlihat jelas.
   ========================================================= */
function initMobileMenuButtons() {
  const navMobile = document.getElementById('navMobile');
  if (!navMobile || typeof bootstrap === 'undefined') return;

  const toggleBtn = document.querySelector(`[data-bs-target="#${navMobile.id}"]`);
  const closeBtn  = navMobile.querySelector('.menu-btn--close');
  const offcanvas = bootstrap.Offcanvas.getOrCreateInstance(navMobile);

  let openTimer  = null;
  let closeTimer = null;
  let isClosing  = false;

  function setStateInstant(btn, isOpen) {
    if (!btn) return;
    btn.classList.add('is-resetting');
    btn.classList.toggle('is-open', isOpen);
    btn.classList.remove('is-closing');
    void btn.offsetWidth; // paksa reflow agar reset langsung diterapkan
    btn.classList.remove('is-resetting');
  }

  navMobile.addEventListener('show.bs.offcanvas', () => {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    isClosing = false;

    if (toggleBtn) toggleBtn.classList.add('is-open');

    if (closeBtn) {
      if (reduceMotion) {
        setStateInstant(closeBtn, true);
      } else {
        // Mulai dari 2 garis lalu morph ke 'X' berbarengan dengan drawer meluncur masuk
        setStateInstant(closeBtn, false);
        openTimer = setTimeout(() => closeBtn.classList.add('is-open'), 110);
      }
    }
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      // Hentikan dismiss langsung dari Bootstrap agar animasi tutup sempat dimainkan
      e.preventDefault();
      e.stopPropagation();
      if (isClosing) return;

      if (reduceMotion) {
        offcanvas.hide();
        return;
      }

      isClosing = true;
      clearTimeout(openTimer);
      closeBtn.classList.add('is-closing');
      closeBtn.classList.remove('is-open');
      if (toggleBtn) toggleBtn.classList.remove('is-open');

      closeTimer = setTimeout(() => {
        closeBtn.classList.remove('is-closing');
        offcanvas.hide();
      }, 320);
    });
  }

  // Tangani juga penutupan via klik backdrop, tombol ESC, atau klik tautan menu
  navMobile.addEventListener('hide.bs.offcanvas', () => {
    clearTimeout(openTimer);
    if (toggleBtn) toggleBtn.classList.remove('is-open');
    if (closeBtn && !isClosing && !reduceMotion) {
      closeBtn.classList.remove('is-open');
    }
  });

  navMobile.addEventListener('hidden.bs.offcanvas', () => {
    clearTimeout(closeTimer);
    isClosing = false;
    if (toggleBtn) toggleBtn.classList.remove('is-open');
    if (closeBtn) setStateInstant(closeBtn, true);
  });
}

/* =========================================================
   11. LIME WIPE LIST REVEAL (education.html, achievements.html)
   Efek blok neon lime menyapu kiri -> kanan untuk mengungkap
   header tabel dan baris list (.track-table) secara berurutan
   membentuk tangga diagonal saat masuk ke layar.
   ========================================================= */
function initTrackWipeReveal() {
  const tables = document.querySelectorAll('.track-table');
  if (tables.length === 0) return;
  if (!hasObserver || reduceMotion) return; // biarkan daftar langsung terlihat

  const root = document.getElementById('mainPanel') || null;
  const initTime = performance.now();

  tables.forEach(table => {
    const rows = Array.from(table.querySelectorAll('.track-row'));
    rows.forEach((row, index) => {
      row.style.setProperty('--wipe-i', String(Math.min(index, 12)));
    });
    table.classList.add('is-wipe-pending');
  });

  function triggerTable(table) {
    const rows = Array.from(table.querySelectorAll('.track-row'));
    const maxIndex = rows.length > 0 ? Math.min(rows.length - 1, 12) : 0;
    const totalMs = rows.length > 0
      ? (80 + maxIndex * 80 + 760 + 120)
      : 720;

    let cleaned = false;
    function cleanup() {
      if (cleaned) return;
      cleaned = true;
      table.classList.remove('is-wipe-pending', 'is-wipe-revealed');
      rows.forEach(row => row.style.removeProperty('--wipe-i'));
    }

    // Beri jeda singkat hanya bila daftar sudah terlihat saat halaman baru dimuat
    // agar animasi tidak terpotong oleh transisi masuk .main-panel (340ms).
    const startDelay = (performance.now() - initTime) < 200 ? 240 : 0;

    setTimeout(() => {
      table.classList.add('is-wipe-revealed');

      const lastRow = rows[maxIndex] || null;
      if (lastRow) {
        lastRow.addEventListener('animationend', function onEnd(e) {
          if (e.animationName !== 'limeWipeBlock') return;
          lastRow.removeEventListener('animationend', onEnd);
          cleanup();
        });
      }

      // Pengaman jika tab sedang tidak aktif / browser melewati event pseudo-element
      setTimeout(cleanup, totalMs + 500);
    }, startDelay);
  }

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      obs.unobserve(entry.target);
      triggerTable(entry.target);
    });
  }, { root, threshold: 0.12, rootMargin: '0px 0px -24px 0px' });

  requestAnimationFrame(() => {
    tables.forEach(table => observer.observe(table));
  });
}

/* =========================================================
   12. KONTUR HERO BERGERAK (semua halaman ber-.page-hero--contour)
   Menggambar garis topografi organik secara real-time di atas
   <canvas> menggunakan Marching Squares yang diperhalus:
   - Perbaikan titik potong tepi sel (2 iterasi safeguarded secant)
   - Gradien analitik eksak untuk arah tangen kurva (cepat & presisi)
   - Perangkaian polyline kontinyu (tanpa putus per sel)
   - Kurva Cubic Hermite Bezier agar bebas sudut patah di lekukan tajam
   - Aliran lambat, tenang, & interaksi kursor lembut di desktop
   Fallback: SVG statis tetap dipakai jika JS mati / reduced-motion aktif.
   ========================================================= */
function initHeroContours() {
  if (reduceMotion) return;

  const heroes = document.querySelectorAll('.page-hero--contour');
  if (heroes.length === 0) return;

  const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const SPEED = 0.36; // ~3x lebih pelan dan tenang dari versi awal
  const MOUSE_RADIUS_SQ2 = 2 * 175 * 175;
  const LEVELS = [
    { value: -0.78, type: 'minor' },
    { value: -0.50, type: 'major' },
    { value: -0.22, type: 'minor' },
    { value:  0.06, type: 'major' },
    { value:  0.34, type: 'accent' },
    { value:  0.62, type: 'major' },
    { value:  0.90, type: 'minor' }
  ];

  heroes.forEach(hero => {
    const wrap = hero.querySelector('.hero-contours');
    if (!wrap || wrap.querySelector('.hero-contours-canvas')) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'hero-contours-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    wrap.appendChild(canvas);

    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let hCount = 0;
    let cell = 12;

    let field = new Float32Array(0);
    let xs = new Float32Array(0);
    let ys = new Float32Array(0);

    // Buffer graf tepi sel (tanpa alokasi objek per frame)
    let stamp = 0;
    let activeCount = 0;
    let edgeStamp = new Int32Array(0);
    let visited = new Int32Array(0);
    let adj0 = new Int32Array(0);
    let adj1 = new Int32Array(0);
    let edgeX = new Float32Array(0);
    let edgeY = new Float32Array(0);
    let edgeTX = new Float32Array(0);
    let edgeTY = new Float32Array(0);
    let edgeValidG = new Uint8Array(0);
    let activeEdges = new Int32Array(0);

    let rafId = null;
    let isInView = true;
    let lastNow = 0;
    let simTime = 0;

    // State interaksi kursor (smoothly damped)
    let mouseX = 0;
    let mouseY = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseStrength = 0;
    let targetMouseStrength = 0;

    function sampleField(x, y, t) {
      const u = x * 0.0029 - t * 0.16;
      const v = y * 0.0029 + t * 0.105;

      const wu = u + 0.62 * Math.sin(v * 1.45 + t * 0.21) + 0.32 * Math.cos((u + v) * 0.92 - t * 0.15);
      const wv = v + 0.56 * Math.cos(u * 1.35 - t * 0.18) + 0.30 * Math.sin((u - v) * 1.08 + t * 0.13);

      let h =
        0.58 * Math.sin(wu * 2.15 + 0.42 * Math.cos(wv * 1.65)) +
        0.44 * Math.cos(wv * 2.05 - 0.52 * Math.sin(wu * 1.45 + t * 0.19)) +
        0.28 * Math.sin((wu * 0.88 - wv * 1.18) * 2.35 + t * 0.27) +
        0.18 * Math.cos((wu * 1.65 + wv * 0.92) * 1.9 - t * 0.14);

      if (mouseStrength > 0.002) {
        const dx = x - mouseX;
        const dy = y - mouseY;
        h += mouseStrength * 0.50 * Math.exp(-(dx * dx + dy * dy) / MOUSE_RADIUS_SQ2);
      }
      return h;
    }

    // Gradien analitik eksak dari sampleField untuk tangen kurva yang presisi dan cepat
    function setEdgeTangent(id, px, py, t) {
      const dux = 0.0029;
      const u = px * 0.0029 - t * 0.16;
      const v = py * 0.0029 + t * 0.105;

      const a1 = v * 1.45 + t * 0.21;
      const a2 = (u + v) * 0.92 - t * 0.15;
      const b1 = u * 1.35 - t * 0.18;
      const b2 = (u - v) * 1.08 + t * 0.13;

      const wu = u + 0.62 * Math.sin(a1) + 0.32 * Math.cos(a2);
      const wv = v + 0.56 * Math.cos(b1) + 0.30 * Math.sin(b2);

      const sa2 = -0.2944 * Math.sin(a2); // -0.32 * 0.92
      const dwuDu = 1 + sa2;
      const dwuDv = 0.899 * Math.cos(a1) + sa2; // 0.62 * 1.45

      const cb2 = 0.324 * Math.cos(b2); // 0.30 * 1.08
      const dwvDu = -0.756 * Math.sin(b1) + cb2; // -0.56 * 1.35
      const dwvDv = 1 - cb2;

      const w1 = wu * 1.45 + t * 0.19;
      const wv165 = wv * 1.65;
      const p1 = wu * 2.15 + 0.42 * Math.cos(wv165);
      const p2 = wv * 2.05 - 0.52 * Math.sin(w1);
      const p3 = (wu * 0.88 - wv * 1.18) * 2.35 + t * 0.27;
      const p4 = (wu * 1.65 + wv * 0.92) * 1.9 - t * 0.14;

      const c1 = 0.58 * Math.cos(p1);
      const s2 = -0.44 * Math.sin(p2);
      const c3 = 0.28 * Math.cos(p3);
      const s4 = -0.18 * Math.sin(p4);

      const dhDwu =
        c1 * 2.15 +
        s2 * (-0.754 * Math.cos(w1)) + // -0.52 * 1.45
        c3 * 2.068 +                   // 0.88 * 2.35
        s4 * 3.135;                    // 1.65 * 1.9

      const dhDwv =
        c1 * (-0.693 * Math.sin(wv165)) + // -0.42 * 1.65
        s2 * 2.05 +
        c3 * (-2.773) +                   // -1.18 * 2.35
        s4 * 1.748;                       // 0.92 * 1.9

      let fx = (dhDwu * dwuDu + dhDwv * dwvDu) * dux;
      let fy = (dhDwu * dwuDv + dhDwv * dwvDv) * dux;

      if (mouseStrength > 0.002) {
        const dx = px - mouseX;
        const dy = py - mouseY;
        const g = mouseStrength * 0.50 * Math.exp(-(dx * dx + dy * dy) / MOUSE_RADIUS_SQ2);
        const factor = (-2 * g) / MOUSE_RADIUS_SQ2;
        fx += factor * dx;
        fy += factor * dy;
      }

      const norm = Math.hypot(fx, fy);
      if (norm > 1e-5) {
        edgeTX[id] = -fy / norm;
        edgeTY[id] = fx / norm;
        edgeValidG[id] = 1;
      } else {
        edgeTX[id] = 0;
        edgeTY[id] = 0;
        edgeValidG[id] = 0;
      }
    }

    function ensureEdge(id, x0, y0, v0, x1, y1, v1, lv, t) {
      if (edgeStamp[id] === stamp) return;
      edgeStamp[id] = stamp;
      adj0[id] = -1;
      adj1[id] = -1;
      activeEdges[activeCount++] = id;

      let lo = 0;
      let hi = 1;
      let a = v0 - lv;
      let b = v1 - lv;
      let px = x0;
      let py = y0;

      if (Math.abs(a) < 1e-7) {
        px = x0;
        py = y0;
      } else if (Math.abs(b) < 1e-7) {
        px = x1;
        py = y1;
      } else {
        for (let it = 0; it < 2; it++) {
          const denom = b - a;
          let s;
          if (denom > 1e-8 || denom < -1e-8) {
            s = lo - a * (hi - lo) / denom;
            const margin = 0.05 * (hi - lo);
            if (s <= lo + margin || s >= hi - margin) {
              s = 0.5 * (lo + hi);
            }
          } else {
            s = 0.5 * (lo + hi);
          }
          const xm = x0 + s * (x1 - x0);
          const ym = y0 + s * (y1 - y0);
          const vm = sampleField(xm, ym, t) - lv;
          if ((vm > 0) === (a > 0)) {
            lo = s;
            a = vm;
          } else {
            hi = s;
            b = vm;
          }
        }
        const denom = b - a;
        let s = (denom > 1e-8 || denom < -1e-8)
          ? lo - a * (hi - lo) / denom
          : 0.5 * (lo + hi);
        if (s < 0) s = 0;
        else if (s > 1) s = 1;
        px = x0 + s * (x1 - x0);
        py = y0 + s * (y1 - y0);
      }

      edgeX[id] = px;
      edgeY[id] = py;
      setEdgeTangent(id, px, py, t);
    }

    function connect(a, b) {
      if (a === b) return;
      if (adj0[a] === -1) adj0[a] = b;
      else if (adj1[a] === -1 && adj0[a] !== b) adj1[a] = b;

      if (adj0[b] === -1) adj0[b] = a;
      else if (adj1[b] === -1 && adj0[b] !== a) adj1[b] = a;
    }

    function emitHermite(a, b, prevSign) {
      const x0 = edgeX[a];
      const y0 = edgeY[a];
      const x1 = edgeX[b];
      const y1 = edgeY[b];
      const dx = x1 - x0;
      const dy = y1 - y0;
      const dist = Math.hypot(dx, dy);

      if (dist < 0.05) return prevSign;

      if (edgeValidG[a] && edgeValidG[b] && dist >= 1.5) {
        const sDot = edgeTX[a] * dx + edgeTY[a] * dy;
        let sign = prevSign;
        if (sign === 0) {
          if (Math.abs(sDot) > 1e-5) {
            sign = sDot >= 0 ? 1 : -1;
          } else {
            const avgDot = (edgeTX[a] + edgeTX[b]) * dx + (edgeTY[a] + edgeTY[b]) * dy;
            sign = avgDot >= 0 ? 1 : -1;
          }
        } else if (Math.abs(sDot) > 0.15 * dist) {
          sign = sDot >= 0 ? 1 : -1;
        }

        const t0x = edgeTX[a] * sign;
        const t0y = edgeTY[a] * sign;
        const t1x = edgeTX[b] * sign;
        const t1y = edgeTY[b] * sign;
        const cos0 = Math.max(0, (t0x * dx + t0y * dy) / dist);
        const cos1 = Math.max(0, (t1x * dx + t1y * dy) / dist);
        const maxH = 0.55 * dist;
        const s0 = Math.min(maxH, (2 * dist) / (3 * (1 + cos0)));
        const s1 = Math.min(maxH, (2 * dist) / (3 * (1 + cos1)));

        ctx.bezierCurveTo(
          x0 + t0x * s0, y0 + t0y * s0,
          x1 - t1x * s1, y1 - t1y * s1,
          x1, y1
        );
        return sign;
      }

      ctx.lineTo(x1, y1);
      return prevSign;
    }

    function traceChain(start) {
      visited[start] = stamp;
      ctx.moveTo(edgeX[start], edgeY[start]);

      let prev = -1;
      let curr = start;
      let last = start;
      let chainSign = 0;

      for (let guard = 0; guard <= activeCount; guard++) {
        const n0 = adj0[curr];
        const n1 = adj1[curr];
        let next = -1;
        if (n0 !== -1 && n0 !== prev) next = n0;
        else if (n1 !== -1 && n1 !== prev) next = n1;

        if (next === -1) {
          if (last !== curr && Math.hypot(edgeX[curr] - edgeX[last], edgeY[curr] - edgeY[last]) >= 0.05) {
            emitHermite(last, curr, chainSign);
          }
          break;
        }

        if (next === start) {
          if (Math.hypot(edgeX[start] - edgeX[last], edgeY[start] - edgeY[last]) >= 0.05) {
            emitHermite(last, start, chainSign);
          }
          break;
        }

        if (visited[next] === stamp) break;

        visited[next] = stamp;
        if (Math.hypot(edgeX[next] - edgeX[last], edgeY[next] - edgeY[last]) >= 0.4) {
          chainSign = emitHermite(last, next, chainSign);
          last = next;
        }
        prev = curr;
        curr = next;
      }
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      width = w;
      height = h;
      cell = w < 640 ? 14 : 12;

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.ceil(w / cell) + 1;
      rows = Math.ceil(h / cell) + 1;
      hCount = cols * rows;

      if (field.length !== hCount) field = new Float32Array(hCount);
      if (xs.length !== cols) xs = new Float32Array(cols);
      if (ys.length !== rows) ys = new Float32Array(rows);

      const totalEdges = 2 * hCount;
      if (edgeStamp.length !== totalEdges) {
        edgeStamp = new Int32Array(totalEdges);
        visited = new Int32Array(totalEdges);
        adj0 = new Int32Array(totalEdges);
        adj1 = new Int32Array(totalEdges);
        edgeX = new Float32Array(totalEdges);
        edgeY = new Float32Array(totalEdges);
        edgeTX = new Float32Array(totalEdges);
        edgeTY = new Float32Array(totalEdges);
        edgeValidG = new Uint8Array(totalEdges);
        activeEdges = new Int32Array(totalEdges);
        stamp = 0;
      }

      for (let c = 0; c < cols; c++) xs[c] = c * cell;
      for (let r = 0; r < rows; r++) ys[r] = r * cell;

      drawFrame(simTime);
    }

    function drawLevel(levelObj, t) {
      const lv = levelObj.value;
      stamp++;
      if (stamp > 1000000000) {
        edgeStamp.fill(0);
        visited.fill(0);
        stamp = 1;
      }
      activeCount = 0;

      for (let r = 0; r < rows - 1; r++) {
        const y0 = ys[r];
        const y1 = ys[r + 1];
        const rowOffset = r * cols;
        const nextRowOffset = rowOffset + cols;

        for (let c = 0; c < cols - 1; c++) {
          const v00 = field[rowOffset + c];
          const v10 = field[rowOffset + c + 1];
          const v11 = field[nextRowOffset + c + 1];
          const v01 = field[nextRowOffset + c];

          const idx =
            (v00 > lv ? 8 : 0) |
            (v10 > lv ? 4 : 0) |
            (v11 > lv ? 2 : 0) |
            (v01 > lv ? 1 : 0);

          if (idx === 0 || idx === 15) continue;

          const x0 = xs[c];
          const x1 = xs[c + 1];

          const eTop   = rowOffset + c;
          const eBot   = nextRowOffset + c;
          const eLeft  = hCount + rowOffset + c;
          const eRight = eLeft + 1;

          if (idx === 1 || idx === 14) {
            ensureEdge(eLeft, x0, y0, v00, x0, y1, v01, lv, t);
            ensureEdge(eBot,  x0, y1, v01, x1, y1, v11, lv, t);
            connect(eLeft, eBot);
          } else if (idx === 2 || idx === 13) {
            ensureEdge(eBot,   x0, y1, v01, x1, y1, v11, lv, t);
            ensureEdge(eRight, x1, y0, v10, x1, y1, v11, lv, t);
            connect(eBot, eRight);
          } else if (idx === 3 || idx === 12) {
            ensureEdge(eLeft,  x0, y0, v00, x0, y1, v01, lv, t);
            ensureEdge(eRight, x1, y0, v10, x1, y1, v11, lv, t);
            connect(eLeft, eRight);
          } else if (idx === 4 || idx === 11) {
            ensureEdge(eTop,   x0, y0, v00, x1, y0, v10, lv, t);
            ensureEdge(eRight, x1, y0, v10, x1, y1, v11, lv, t);
            connect(eTop, eRight);
          } else if (idx === 6 || idx === 9) {
            ensureEdge(eTop, x0, y0, v00, x1, y0, v10, lv, t);
            ensureEdge(eBot, x0, y1, v01, x1, y1, v11, lv, t);
            connect(eTop, eBot);
          } else if (idx === 7 || idx === 8) {
            ensureEdge(eLeft, x0, y0, v00, x0, y1, v01, lv, t);
            ensureEdge(eTop,  x0, y0, v00, x1, y0, v10, lv, t);
            connect(eLeft, eTop);
          } else if (idx === 5) {
            ensureEdge(eTop,   x0, y0, v00, x1, y0, v10, lv, t);
            ensureEdge(eRight, x1, y0, v10, x1, y1, v11, lv, t);
            ensureEdge(eBot,   x0, y1, v01, x1, y1, v11, lv, t);
            ensureEdge(eLeft,  x0, y0, v00, x0, y1, v01, lv, t);
            if (0.25 * (v00 + v10 + v11 + v01) > lv) {
              connect(eLeft, eTop);
              connect(eBot, eRight);
            } else {
              connect(eLeft, eBot);
              connect(eTop, eRight);
            }
          } else if (idx === 10) {
            ensureEdge(eTop,   x0, y0, v00, x1, y0, v10, lv, t);
            ensureEdge(eRight, x1, y0, v10, x1, y1, v11, lv, t);
            ensureEdge(eBot,   x0, y1, v01, x1, y1, v11, lv, t);
            ensureEdge(eLeft,  x0, y0, v00, x0, y1, v01, lv, t);
            if (0.25 * (v00 + v10 + v11 + v01) > lv) {
              connect(eLeft, eBot);
              connect(eTop, eRight);
            } else {
              connect(eLeft, eTop);
              connect(eBot, eRight);
            }
          }
        }
      }

      if (activeCount === 0) return;

      ctx.beginPath();

      // Mulai dari jalur terbuka (ujung berderajat 1) lebih dulu
      for (let i = 0; i < activeCount; i++) {
        const id = activeEdges[i];
        if (visited[id] !== stamp && adj1[id] === -1) {
          traceChain(id);
        }
      }
      // Lanjutkan seluruh loop tertutup yang tersisa
      for (let i = 0; i < activeCount; i++) {
        const id = activeEdges[i];
        if (visited[id] !== stamp) {
          traceChain(id);
        }
      }

      if (levelObj.type === 'accent') {
        ctx.strokeStyle = '#D2FF00';
        ctx.lineWidth = 1.25;
        ctx.globalAlpha = 0.15 + 0.04 * Math.sin(t * 1.1);
      } else if (levelObj.type === 'major') {
        ctx.strokeStyle = '#7A864C';
        ctx.lineWidth = 1.45;
        ctx.globalAlpha = 0.30;
      } else {
        ctx.strokeStyle = '#6A7442';
        ctx.lineWidth = 1.05;
        ctx.globalAlpha = 0.18;
      }
      ctx.stroke();
    }

    function drawFrame(t) {
      if (width <= 0 || height <= 0) return;

      for (let r = 0; r < rows; r++) {
        const y = ys[r];
        const offset = r * cols;
        for (let c = 0; c < cols; c++) {
          field[offset + c] = sampleField(xs[c], y, t);
        }
      }

      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 0; i < LEVELS.length; i++) {
        drawLevel(LEVELS[i], t);
      }
      ctx.globalAlpha = 1;
    }

    function tick(now) {
      rafId = null;
      if (!isInView || document.hidden) return;

      if (!lastNow) lastNow = now;
      const dt = Math.min(0.04, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      simTime += dt * SPEED;

      const ease = 1 - Math.exp(-dt * 3.8);
      mouseX += (targetMouseX - mouseX) * ease;
      mouseY += (targetMouseY - mouseY) * ease;
      mouseStrength += (targetMouseStrength - mouseStrength) * ease;

      drawFrame(simTime);
      rafId = requestAnimationFrame(tick);
    }

    function start() {
      if (rafId !== null || !isInView || document.hidden) return;
      lastNow = 0;
      rafId = requestAnimationFrame(tick);
    }

    function stop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    if (hasMouse) {
      hero.addEventListener('pointermove', event => {
        const rect = canvas.getBoundingClientRect();
        targetMouseX = event.clientX - rect.left;
        targetMouseY = event.clientY - rect.top;
        if (mouseStrength < 0.01) {
          mouseX = targetMouseX;
          mouseY = targetMouseY;
        }
        targetMouseStrength = 1;
      }, { passive: true });

      hero.addEventListener('pointerleave', () => {
        targetMouseStrength = 0;
      }, { passive: true });
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else start();
    });

    if (hasObserver) {
      const root = document.getElementById('mainPanel') || null;
      const viewObserver = new IntersectionObserver(entries => {
        isInView = entries[0] ? entries[0].isIntersecting : true;
        if (isInView) start();
        else stop();
      }, { root, threshold: 0 });
      viewObserver.observe(hero);
    }

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(resize);
      ro.observe(hero);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }

    resize();
    wrap.classList.add('is-canvas-active');
    start();
  });
}
