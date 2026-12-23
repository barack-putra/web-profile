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
   8. Parallax kontur hero   -> index.html (halaman ber-.page-hero--contour)
   9. Hover teks footer      -> semua halaman (rolling-letter pada .site-footer ul a)
   10. Animasi menu mobile   -> semua halaman (hamburger & tombol 'X' offcanvas)
   11. Lime wipe list        -> education.html, achievements.html (.track-table)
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
   8. PARALLAX GARIS KONTUR HERO
   Memantau scroll pada #mainPanel agar lapisan SVG bergeser
   halus saat hero di-scroll keluar layar.
   ========================================================= */
function initHeroParallax() {
  if (reduceMotion) return;

  const scroller = document.getElementById('mainPanel') || window;
  const hero     = document.querySelector('.page-hero--contour');
  const layer    = hero ? hero.querySelector('.hero-contours svg') : null;
  if (!hero || !layer) return;

  let ticking = false;

  function update() {
    const rawScroll  = scroller === window ? window.scrollY : scroller.scrollTop;
    const heroHeight = hero.offsetHeight;

    if (rawScroll >= -50 && rawScroll <= heroHeight + 50) {
      const clamped = Math.min(Math.max(rawScroll, 0), heroHeight);
      const offset  = clamped * 0.25; // selaras dengan top: -30% & height: 140% di CSS
      layer.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    }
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
