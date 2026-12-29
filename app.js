/* ==========================================================================
   Muhamad Farhanudin — Portfolio 03
   app.js · interaksi tanpa library. Semua efek menghormati reduced motion.
   ========================================================================== */
(() => {
  'use strict';

  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const html = document.documentElement;
  const body = document.body;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(pointer: fine) and (hover: hover)');
  const EMAIL = 'bisnis.farhanhgood@gmail.com';
  const raf = window.requestAnimationFrame.bind(window);

  /* ----------------------------------------------------------------------
     0 · Tirai pembuka
     ---------------------------------------------------------------------- */
  const intro = $('.intro');
  if (intro) setTimeout(() => intro.remove(), 1800);

  /* ----------------------------------------------------------------------
     1 · Tema terang / gelap (tersimpan di browser)
     ---------------------------------------------------------------------- */
  const themeBtn = $('#themeBtn');
  function applyTheme(theme) {
    html.dataset.theme = theme;
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', String(theme === 'dark'));
      themeBtn.setAttribute('aria-label', theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
    }
  }
  applyTheme(html.dataset.theme === 'dark' ? 'dark' : 'light');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = html.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem('mf-theme', next); } catch (_) {}
    });
  }

  /* ----------------------------------------------------------------------
     2 · Jam Bogor
     ---------------------------------------------------------------------- */
  const clockEl = $('#clock');
  const panelWib = $('.panel-wib');
  const wibFmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  function tickClock() {
    let text = '— WIB';
    try { text = wibFmt.format(new Date()).replace('.', '.') + ' WIB'; } catch (_) {}
    if (clockEl) clockEl.textContent = text;
    if (panelWib) panelWib.textContent = text;
  }
  tickClock();
  setInterval(tickClock, 10000);

  /* ----------------------------------------------------------------------
     3 · Dock bawah: active indicator + navigasi halus
     ---------------------------------------------------------------------- */
  const dock = $('#dock');
  const dockLinks = dock ? $$('a', dock) : [];
  const dockPill = dock ? $('.dock-pill', dock) : null;
  const sections = ['atas', 'karya', 'profil', 'kontak']
    .map(id => document.getElementById(id)).filter(Boolean);
  let activeSection = 'atas';

  function movePill() {
    if (!dock || !dockPill) return;
    const active = dockLinks.find(a => a.dataset.target === activeSection) || dockLinks[0];
    if (!active) return;
    const x = active.offsetLeft - dock.clientLeft;
    dockPill.style.width = active.offsetWidth + 'px';
    dockPill.style.transform = `translateX(${x}px)`;
  }
  function setActive(id) {
    if (id === activeSection) return;
    activeSection = id;
    dockLinks.forEach(a => {
      if (a.dataset.target === id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    movePill();
  }
  function updateActive() {
    if (!sections.length) return;
    const y = window.scrollY || window.pageYOffset;
    const doc = document.documentElement;
    let id = sections[0].id;
    if (window.innerHeight + y >= doc.scrollHeight - 8) {
      id = sections[sections.length - 1].id;
    } else {
      for (const sec of sections) {
        if (sec.getBoundingClientRect().top <= window.innerHeight * 0.42) id = sec.id;
      }
    }
    setActive(id);
  }

  /* Anchor click → scroll halus, tutup panel/filter, perbarui URL */
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href === '#') return;
    const target = document.getElementById(href.slice(1));
    if (!target) return;
    e.preventDefault();
    if (panelOpen) setPanel(false, false);
    closeFilter(false);
    const behavior = reduced.matches ? 'auto' : 'smooth';
    if (target.id === 'atas') window.scrollTo({ top: 0, behavior });
    else target.scrollIntoView({ behavior, block: 'start' });
    if (history.replaceState) history.replaceState(null, '', href);
    target.setAttribute('tabindex', '-1');
    setTimeout(() => target.focus({ preventScroll: true }), reduced.matches ? 0 : 520);
  });

  /* ----------------------------------------------------------------------
     4 · Panel menu (morphing drawer + staggered links)
     ---------------------------------------------------------------------- */
  const panel = $('#panel');
  const menuBtn = $('#menuBtn');
  const nav = $('#nav');
  let panelOpen = false;
  let lastFocus = null;

  function setPanel(open, restoreFocus = true) {
    if (!panel || !menuBtn) return;
    panelOpen = open;
    if (open) {
      lastFocus = document.activeElement;
      panel.inert = false;
      panel.removeAttribute('inert');
      panel.classList.add('open');
      panel.setAttribute('aria-hidden', 'false');
      menuBtn.setAttribute('aria-expanded', 'true');
      menuBtn.setAttribute('aria-label', 'Tutup menu');
      body.classList.add('menu-open');
      nav.classList.remove('hidden');
      raf(() => { const first = panel.querySelector('a'); if (first) first.focus({ preventScroll: true }); });
    } else {
      if (panel.contains(document.activeElement)) {
        if (restoreFocus) menuBtn.focus({ preventScroll: true });
        else document.activeElement.blur();
      }
      panel.classList.remove('open');
      panel.setAttribute('aria-hidden', 'true');
      panel.inert = true;
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.setAttribute('aria-label', 'Buka menu');
      body.classList.remove('menu-open');
      if (restoreFocus && lastFocus && typeof lastFocus.focus === 'function' && lastFocus !== menuBtn) {
        /* fokus kembali ke pemicu sebelumnya */
        lastFocus.focus({ preventScroll: true });
      }
      handleScroll(true);
    }
  }
  if (menuBtn) menuBtn.addEventListener('click', () => setPanel(!panelOpen));

  document.addEventListener('keydown', e => {
    if (!panelOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); setPanel(false); return; }
    if (e.key !== 'Tab') return;
    const focusables = [menuBtn, ...$$('a', panel)].filter(el => el && el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const inside = panel.contains(document.activeElement);
    if (e.shiftKey && (document.activeElement === first || !inside)) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  });

  /* ----------------------------------------------------------------------
     5 · Custom cursor (hanya perangkat bertetikus presisi)
     ---------------------------------------------------------------------- */
  if (fine.matches) {
    html.classList.add('has-cursor');
    const cursor = $('.cursor');
    const ring = cursor ? $('.ring', cursor) : null;
    const dot = cursor ? $('.dot', cursor) : null;
    const label = cursor ? $('.cursor-label', cursor) : null;
    if (cursor && ring && dot && label) {
      let mx = -100, my = -100, rx = -100, ry = -100, seen = false, running = false;
      const loop = () => {
        rx += (mx - rx) * 0.18;
        ry += (my - ry) * 0.18;
        ring.style.transform = `translate3d(${rx}px,${ry}px,0) translate(-50%,-50%)`;
        dot.style.transform = `translate3d(${mx}px,${my}px,0) translate(-50%,-50%)`;
        if (Math.abs(mx - rx) + Math.abs(my - ry) > 0.2) raf(loop);
        else running = false;
      };
      const wake = () => { if (!running) { running = true; raf(loop); } };

      window.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') return;
        mx = e.clientX; my = e.clientY;
        if (!seen) { seen = true; rx = mx; ry = my; }
        cursor.classList.add('visible');
        const t = e.target.closest ? e.target.closest('[data-cursor]') : null;
        const link = e.target.closest ? e.target.closest('a,button,summary,[role="option"]') : null;
        cursor.classList.toggle('has-label', !!t);
        cursor.classList.toggle('is-link', !t && !!link);
        if (t) label.textContent = t.dataset.cursor || '';
        wake();
      }, { passive: true });
      document.addEventListener('pointerleave', () => cursor.classList.remove('visible'));
      window.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') cursor.classList.add('down'); });
      window.addEventListener('pointerup', () => cursor.classList.remove('down'));
      window.addEventListener('blur', () => { cursor.classList.remove('visible'); seen = false; });
    }
  }

  /* ----------------------------------------------------------------------
     6 · Tombol magnetik (hover feedback)
     ---------------------------------------------------------------------- */
  if (fine.matches && !reduced.matches) {
    $$('[data-magnet]').forEach(el => {
      el.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') return;
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.16;
        const y = (e.clientY - r.top - r.height / 2) * 0.28;
        el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      });
      const reset = () => { el.style.transform = ''; };
      el.addEventListener('pointerleave', reset);
      el.addEventListener('pointercancel', reset);
      el.addEventListener('blur', reset);
    });
  }

  /* ----------------------------------------------------------------------
     7 · Bending image pada poster + sheen mengikuti kursor
     ---------------------------------------------------------------------- */
  const bend = $('[data-bend]');
  if (bend && fine.matches && !reduced.matches) {
    const frame = $('.portrait-frame', bend);
    if (frame) {
      bend.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') return;
        const r = frame.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        frame.style.setProperty('--ry', (nx * 9).toFixed(2) + 'deg');
        frame.style.setProperty('--rx', (-ny * 7).toFixed(2) + 'deg');
      });
      const reset = () => {
        frame.style.setProperty('--ry', '0deg');
        frame.style.setProperty('--rx', '0deg');
      };
      bend.addEventListener('pointerleave', reset);
      bend.addEventListener('pointercancel', reset);
    }
  }

  /* ----------------------------------------------------------------------
     8 · Split-flap headline
     ---------------------------------------------------------------------- */
  const flapBox = $('#flaps');
  const flapWords = ['WEB GAME', 'ANDROID ', 'AI TOOLS', 'WEBSITE '];
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#@%&';
  if (flapBox) {
    const len = 8;
    const flapEls = [];
    for (let i = 0; i < len; i++) {
      const s = document.createElement('span');
      s.className = 'flap';
      s.textContent = flapWords[0][i] || ' ';
      flapBox.appendChild(s);
      flapEls.push(s);
    }
    if (!reduced.matches) {
      let idx = 0;
      const nextWord = () => {
        idx = (idx + 1) % flapWords.length;
        const word = flapWords[idx];
        flapEls.forEach((el, i) => {
          const target = word[i] || ' ';
          if (el.textContent === target) return;
          setTimeout(() => {
            el.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
            el.classList.remove('flip');
            void el.offsetWidth;
            el.classList.add('flip');
            setTimeout(() => {
              el.textContent = target;
              el.classList.remove('flip');
              void el.offsetWidth;
              el.classList.add('flip');
            }, 110);
          }, i * 52);
        });
      };
      setInterval(nextWord, 3000);
    }
  }

  /* ----------------------------------------------------------------------
     9 · Ticker
     ---------------------------------------------------------------------- */
  const ticker = $('#ticker');
  if (ticker) {
    const words = ['Web game', 'Android', 'PWA', 'Alat AI', 'UI design', 'Canvas', 'Open source'];
    const seq = words.map(w => `<span>${w} <i>✦</i></span>`).join('');
    ticker.innerHTML = seq + seq;
  }

  /* ----------------------------------------------------------------------
     10 · Dropdown filter proyek
     ---------------------------------------------------------------------- */
  const filter = $('#filter');
  const filterBtn = $('#filterBtn');
  const filterList = filter ? $('.filter-list', filter) : null;
  const filterLabel = $('#filterLabel');
  const options = filterList ? $$('li', filterList) : [];
  const rows = $$('#list .row');
  const filterNames = { all: 'Semua proyek', game: 'Game', android: 'Android', web: 'Web & PWA' };
  let filterOpen = false;
  let filterValue = 'all';

  function setFilterOpen(open, focusOption) {
    if (!filter || !filterBtn || !filterList) return;
    filterOpen = open;
    filter.classList.toggle('open', open);
    filterBtn.setAttribute('aria-expanded', String(open));
    filterList.setAttribute('aria-hidden', String(!open));
    options.forEach(o => { o.tabIndex = open && o.getAttribute('aria-selected') === 'true' ? 0 : -1; });
    if (open && focusOption) {
      const sel = options.find(o => o.getAttribute('aria-selected') === 'true') || options[0];
      if (sel) { options.forEach(o => { o.tabIndex = o === sel ? 0 : -1; }); sel.focus({ preventScroll: true }); }
    }
  }
  function closeFilter(returnFocus) {
    if (!filterOpen) return;
    setFilterOpen(false);
    if (returnFocus && filterBtn) filterBtn.focus({ preventScroll: true });
  }
  function applyFilter(value) {
    if (!options.length) return;
    filterValue = value;
    options.forEach(o => o.setAttribute('aria-selected', String(o.dataset.value === value)));
    if (filterLabel) filterLabel.textContent = filterNames[value] || 'Semua proyek';
    if (filterBtn) filterBtn.setAttribute('aria-label', 'Saring proyek, saat ini ' + (filterNames[value] || 'Semua proyek'));
    rows.forEach(r => { r.hidden = value !== 'all' && r.dataset.kind !== value; });
    const preview = $('#hoverPreview');
    if (preview) preview.classList.remove('on');
    closeFilter(true);
  }
  if (filterBtn) {
    filterBtn.addEventListener('click', e => {
      e.stopPropagation();
      setFilterOpen(!filterOpen, true);
    });
    filterBtn.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' && !filterOpen) { e.preventDefault(); setFilterOpen(true, true); }
      if (e.key === 'Escape') closeFilter(false);
    });
  }
  if (filterList) {
    filterList.addEventListener('click', e => {
      const opt = e.target.closest('li[role="option"]');
      if (opt) applyFilter(opt.dataset.value);
    });
    filterList.addEventListener('keydown', e => {
      const current = options.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!options.length) return;
        const next = (current + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
        options.forEach((o, i) => { o.tabIndex = i === next ? 0 : -1; });
        options[next].focus();
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        const next = e.key === 'Home' ? 0 : options.length - 1;
        options.forEach((o, i) => { o.tabIndex = i === next ? 0 : -1; });
        if (options[next]) options[next].focus();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (current > -1) applyFilter(options[current].dataset.value);
      } else if (e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation(); closeFilter(true);
      } else if (e.key === 'Tab') {
        closeFilter(false);
      }
    });
  }
  document.addEventListener('pointerdown', e => {
    if (filterOpen && filter && !filter.contains(e.target)) closeFilter(false);
  });

  /* ----------------------------------------------------------------------
     11 · Hover preview proyek (mengikuti kursor)
     ---------------------------------------------------------------------- */
  const preview = $('#hoverPreview');
  if (preview && fine.matches) {
    const previewImg = $('img', preview);
    let visibleRow = null;
    const movePreview = e => {
      const w = 300, h = 190;
      let x = e.clientX + 28;
      let y = e.clientY - h / 2;
      if (x + w > window.innerWidth - 18) x = e.clientX - w - 28;
      y = Math.max(12, Math.min(window.innerHeight - h - 12, y));
      preview.style.transform = `translate3d(${x}px,${y}px,0) rotate(-3deg)`;
    };
    rows.forEach(row => {
      const btn = $('.row-btn', row);
      if (!btn) return;
      row.addEventListener('pointerenter', e => {
        if (e.pointerType === 'touch' || row.hidden) return;
        if (previewImg) { previewImg.src = btn.dataset.image; previewImg.alt = ''; }
        visibleRow = row;
        preview.classList.add('on');
        movePreview(e);
      });
      row.addEventListener('pointermove', e => {
        if (visibleRow !== row || e.pointerType === 'touch') return;
        movePreview(e);
      });
      row.addEventListener('pointerleave', () => {
        if (visibleRow === row) { visibleRow = null; preview.classList.remove('on'); }
      });
      btn.addEventListener('blur', () => { if (visibleRow === row) { visibleRow = null; preview.classList.remove('on'); } });
    });
    window.addEventListener('blur', () => { preview.classList.remove('on'); visibleRow = null; });
  }

  /* ----------------------------------------------------------------------
     12 · Dialog detail proyek
     ---------------------------------------------------------------------- */
  const dialog = $('#projectDialog');
  const closeDialogBtn = $('#closeProject');
  const dImage = $('#projectImage');
  const dTitle = $('#projectTitle');
  const dDesc = $('#projectDesc');
  const dMeta = $('#projectMeta');
  const dStack = $('#projectStack');
  const dLink = $('#projectLink');
  const dPrev = $('#prevProject');
  const dNext = $('#nextProject');
  let visibleRows = [];
  let currentRow = null;

  function fillDialog(row) {
    const btn = row ? $('.row-btn', row) : null;
    if (!btn) return;
    const d = btn.dataset;
    currentRow = row;
    if (dImage) { dImage.src = d.image; dImage.alt = 'Tangkapan layar ' + d.title; }
    if (dTitle) dTitle.textContent = d.title;
    if (dDesc) dDesc.textContent = d.desc;
    if (dMeta) dMeta.textContent = d.kindLabel + ' / ' + d.year;
    if (dStack) dStack.textContent = d.stack;
    if (dLink) dLink.href = d.url;
    if (dPrev) dPrev.disabled = visibleRows.length < 2;
    if (dNext) dNext.disabled = visibleRows.length < 2;
    if (dImage && dImage.animate && !reduced.matches) {
      dImage.animate(
        [{ opacity: 0.3, transform: 'scale(.985)' }, { opacity: 1, transform: 'none' }],
        { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }
      );
    }
  }
  function openProject(row) {
    if (!dialog) return;
    visibleRows = rows.filter(r => !r.hidden);
    if (!visibleRows.includes(row)) return;
    fillDialog(row);
    if (preview) preview.classList.remove('on');
    if (filterOpen) closeFilter(false);
    if (!dialog.open) dialog.showModal();
    html.classList.add('modal-open');
  }
  function stepProject(dir) {
    if (!visibleRows.length) return;
    const i = visibleRows.indexOf(currentRow);
    const next = (i + dir + visibleRows.length) % visibleRows.length;
    fillDialog(visibleRows[next]);
  }
  rows.forEach(row => {
    const btn = $('.row-btn', row);
    if (btn) btn.addEventListener('click', () => openProject(row));
  });
  if (dialog) {
    if (closeDialogBtn) closeDialogBtn.addEventListener('click', () => dialog.close());
    if (dPrev) dPrev.addEventListener('click', () => stepProject(-1));
    if (dNext) dNext.addEventListener('click', () => stepProject(1));
    dialog.addEventListener('click', e => {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepProject(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); stepProject(1); }
    });
    dialog.addEventListener('close', () => {
      html.classList.remove('modal-open');
      currentRow = null;
    });
  }

  /* ----------------------------------------------------------------------
     13 · Salin email
     ---------------------------------------------------------------------- */
  const copyBtn = $('#copyBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      let ok = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(EMAIL);
          ok = true;
        }
      } catch (_) {}
      if (!ok) {
        const ta = document.createElement('textarea');
        ta.value = EMAIL;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        try { ok = document.execCommand('copy'); } catch (_) {}
        ta.remove();
      }
      if (!ok) { window.prompt('Salin alamat email:', EMAIL); return; }
      const original = copyBtn.textContent;
      copyBtn.textContent = 'Tersalin ✓';
      setTimeout(() => { copyBtn.textContent = original; }, 1900);
    });
  }

  /* ----------------------------------------------------------------------
     14 · Reveal saat scroll (hanya kalau JS aktif)
     ---------------------------------------------------------------------- */
  if (!reduced.matches && 'IntersectionObserver' in window) {
    const targets = $$('.sec-head, .row, .profile-intro, .profile-side, .contact .wrap > *');
    targets.forEach(el => el.classList.add('reveal'));
    html.classList.add('anim');
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
    targets.forEach(el => io.observe(el));
  }

  /* ----------------------------------------------------------------------
     15 · Scroll: progress, nav reveal, back-to-top, dock
     ---------------------------------------------------------------------- */
  const progressBar = $('#progressBar') || $('.progress i');
  const toTop = $('#toTop');
  let lastY = window.scrollY || 0;
  let ticking = false;

  function handleScroll(force) {
    if (ticking && !force) return;
    ticking = true;
    raf(() => {
      ticking = false;
      const y = window.scrollY || window.pageYOffset || 0;
      if (nav) {
        nav.classList.toggle('scrolled', y > 18);
        if (panelOpen) nav.classList.remove('hidden');
        else if (y > lastY + 6 && y > 520) nav.classList.add('hidden');
        else if (y < lastY - 6 || y < 160) nav.classList.remove('hidden');
      }
      if (progressBar) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progressBar.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, y / max)) : 0})`;
      }
      if (toTop) toTop.classList.toggle('show', y > 440 && !panelOpen);
      if (filterOpen) closeFilter(false);
      lastY = y;
      updateActive();
    });
  }
  window.addEventListener('scroll', () => handleScroll(), { passive: true });
  window.addEventListener('resize', () => { movePill(); handleScroll(); }, { passive: true });
  if (nav) nav.addEventListener('focusin', () => nav.classList.remove('hidden'));

  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
      if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    });
  }

  /* ----------------------------------------------------------------------
     16 · Init
     ---------------------------------------------------------------------- */
  if (panel) { panel.inert = true; panel.setAttribute('aria-hidden', 'true'); }
  if (filterList) filterList.setAttribute('aria-hidden', 'true');
  updateActive();
  raf(movePill);
  handleScroll(true);
  window.addEventListener('load', () => { movePill(); handleScroll(true); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { movePill(); handleScroll(true); });
})();
