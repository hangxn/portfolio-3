/* ==========================================================================
   Muhamad Farhanudin — Portfolio 03
   app.js · interaksi tanpa library. Semua efek menghormati reduced motion.
   ========================================================================== */
(() => {
  'use strict';

  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const html = document.documentElement;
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
    const x = active.offsetLeft;
    dockPill.style.width = active.offsetWidth + 'px';
    dockPill.style.transform = `translateX(${x}px)`;
  }
  function setActive(id) {
    if (id === activeSection) return;
    activeSection = id;
    dockLinks.forEach(a => {
      if (a.dataset.target === id) a.setAttribute('aria-current', 'location');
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

  function focusSection(target) {
    if (!target.hasAttribute('tabindex')) {
      target.setAttribute('tabindex', '-1');
      target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
    }
    target.focus({ preventScroll: true });
  }

  /* Anchor click → scroll halus, tutup panel/filter, perbarui URL */
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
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
    if (location.hash !== href) history.pushState(null, '', href);
    focusSection(target);
  });

  /* ----------------------------------------------------------------------
     4 · Panel menu (morphing drawer + staggered links)
     ---------------------------------------------------------------------- */
  const panel = $('#panel');
  const menuBtn = $('#menuBtn');
  const nav = $('#nav');
  let panelOpen = false;
  const menuBackground = $$('main, footer, .dock, .skip, .to-top, .brand, .nav-links, #themeBtn');

  function setPanel(open, restoreFocus = true) {
    if (!panel || !menuBtn) return;
    panelOpen = open;
    if (open) closeFilter(false);
    menuBackground.forEach(el => el.toggleAttribute('inert', open));
    if (open) {
      panel.removeAttribute('inert');
      panel.classList.add('open');
      panel.setAttribute('aria-hidden', 'false');
      menuBtn.setAttribute('aria-expanded', 'true');
      menuBtn.setAttribute('aria-label', 'Tutup menu');
      html.classList.add('menu-open');
      nav.classList.remove('hidden');
      panel.scrollTop = 0;
      $('a', panel).focus({ preventScroll: true });
    } else {
      if (restoreFocus) menuBtn.focus({ preventScroll: true });
      else if (panel.contains(document.activeElement)) document.activeElement.blur();
      panel.classList.remove('open');
      panel.setAttribute('inert', '');
      panel.setAttribute('aria-hidden', 'true');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.setAttribute('aria-label', 'Buka menu');
      html.classList.remove('menu-open');
      handleScroll();
    }
  }
  if (menuBtn) menuBtn.addEventListener('click', () => setPanel(!panelOpen));

  document.addEventListener('keydown', e => {
    if (!panelOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); setPanel(false); return; }
    if (e.key !== 'Tab') return;
    const focusables = [menuBtn, ...$$('a', panel)];
    const current = focusables.indexOf(document.activeElement);
    const step = e.shiftKey ? -1 : 1;
    const next = current < 0 ? 1 : (current + step + focusables.length) % focusables.length;
    e.preventDefault();
    focusables[next].focus();
  });

  /* ----------------------------------------------------------------------
     5 · Custom cursor (hanya perangkat bertetikus presisi)
     ---------------------------------------------------------------------- */
  let resetCursor = () => {};
  if (fine.matches && !reduced.matches) {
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
        if (e.pointerType !== 'mouse' || reduced.matches || !fine.matches || dialog.open) return;
        mx = e.clientX; my = e.clientY;
        if (!seen) { seen = true; rx = mx; ry = my; }
        cursor.classList.add('visible');
        html.classList.add('has-cursor');
        const t = e.target.closest ? e.target.closest('[data-cursor]') : null;
        const link = e.target.closest ? e.target.closest('a,button,summary,[role="option"]') : null;
        cursor.classList.toggle('has-label', !!t);
        cursor.classList.toggle('is-link', !t && !!link);
        if (t) label.textContent = t.dataset.cursor || '';
        wake();
      }, { passive: true });
      resetCursor = () => {
        html.classList.remove('has-cursor');
        cursor.classList.remove('visible', 'down');
        seen = false;
      };
      html.addEventListener('pointerleave', resetCursor);
      window.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse') cursor.classList.add('down');
        else resetCursor();
      });
      window.addEventListener('pointerup', () => cursor.classList.remove('down'));
      window.addEventListener('pointercancel', resetCursor);
      window.addEventListener('blur', resetCursor);
      if (reduced.addEventListener) reduced.addEventListener('change', resetCursor);
      if (fine.addEventListener) fine.addEventListener('change', resetCursor);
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
        if (reduced.matches || document.hidden) return;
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
  function setFilterOpen(open) {
    if (!filter || !filterBtn || !filterList) return;
    filterOpen = open;
    filter.classList.toggle('open', open);
    filterBtn.setAttribute('aria-expanded', String(open));
    filterList.setAttribute('aria-hidden', String(!open));
    filterList.toggleAttribute('inert', !open);
    options.forEach(o => { o.tabIndex = open && o.getAttribute('aria-selected') === 'true' ? 0 : -1; });
    if (open) {
      const sel = options.find(o => o.getAttribute('aria-selected') === 'true') || options[0];
      if (sel) sel.focus({ preventScroll: true });
    }
  }
  function closeFilter(returnFocus) {
    if (!filterOpen) return;
    if (returnFocus && filterBtn) filterBtn.focus({ preventScroll: true });
    setFilterOpen(false);
  }
  function applyFilter(value) {
    if (!options.length) return;
    options.forEach(o => o.setAttribute('aria-selected', String(o.dataset.value === value)));
    if (filterLabel) filterLabel.textContent = filterNames[value] || 'Semua proyek';
    if (filterBtn) filterBtn.setAttribute('aria-label', 'Saring proyek: ' + (filterNames[value] || 'Semua proyek'));
    rows.forEach(r => { r.hidden = value !== 'all' && r.dataset.kind !== value; });
    const preview = $('#hoverPreview');
    if (preview) preview.classList.remove('on');
    closeFilter(true);
    handleScroll();
  }
  if (filterBtn) {
    filterBtn.addEventListener('click', () => {
      if (filterOpen) closeFilter(true);
      else setFilterOpen(true);
    });
    filterBtn.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' && !filterOpen) { e.preventDefault(); setFilterOpen(true); }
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
        // Lanjutkan urutan Tab dari tombol filter, bukan opsi yang disembunyikan.
        closeFilter(true);
      }
    });
  }
  if (filter) filter.addEventListener('focusout', e => {
    if (e.relatedTarget && !filter.contains(e.relatedTarget)) closeFilter(false);
  });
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
  let projectTrigger = null;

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
    if (dLink) dLink.href = btn.href;
    if (dPrev) dPrev.disabled = visibleRows.length < 2;
    if (dNext) dNext.disabled = visibleRows.length < 2;
    if (dImage && dImage.animate && !reduced.matches) {
      dImage.animate(
        [{ opacity: 0.3, transform: 'scale(.985)' }, { opacity: 1, transform: 'none' }],
        { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }
      );
    }
  }
  function openProject(row, link) {
    if (!dialog) return;
    visibleRows = rows.filter(r => !r.hidden);
    if (!visibleRows.includes(row)) return;
    projectTrigger = link;
    fillDialog(row);
    if (preview) preview.classList.remove('on');
    if (filterOpen) closeFilter(false);
    resetCursor();
    dialog.showModal();
    dialog.scrollTop = 0;
    html.classList.add('modal-open');
  }
  function stepProject(dir) {
    if (visibleRows.length < 2) return;
    const i = visibleRows.indexOf(currentRow);
    const next = (i + dir + visibleRows.length) % visibleRows.length;
    fillDialog(visibleRows[next]);
  }
  if (dialog && typeof dialog.showModal === 'function') {
    rows.forEach(row => {
      const link = $('.row-btn', row);
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', e => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        openProject(row, link);
      });
    });
    if (closeDialogBtn) closeDialogBtn.addEventListener('click', () => dialog.close());
    if (dPrev) dPrev.addEventListener('click', () => stepProject(-1));
    if (dNext) dNext.addEventListener('click', () => stepProject(1));
    let pressedBackdrop = false;
    const isBackdrop = e => {
      const r = dialog.getBoundingClientRect();
      return e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
    };
    dialog.addEventListener('pointerdown', e => { pressedBackdrop = isBackdrop(e); });
    dialog.addEventListener('pointercancel', () => { pressedBackdrop = false; });
    dialog.addEventListener('click', e => {
      if (pressedBackdrop && isBackdrop(e)) dialog.close();
      pressedBackdrop = false;
    });
    dialog.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepProject(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); stepProject(1); }
    });
    dialog.addEventListener('close', () => {
      if (dialog.open) return;
      html.classList.remove('modal-open');
      currentRow = null;
      if (projectTrigger && document.activeElement === document.body) projectTrigger.focus({ preventScroll: true });
      projectTrigger = null;
    });
  }

  /* ----------------------------------------------------------------------
     13 · Salin email
     ---------------------------------------------------------------------- */
  const copyBtn = $('#copyBtn');
  if (copyBtn) {
    const original = copyBtn.textContent;
    let resetCopy;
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
        copyBtn.focus({ preventScroll: true });
      }
      if (!ok) { window.prompt('Salin alamat email:', EMAIL); return; }
      clearTimeout(resetCopy);
      copyBtn.textContent = 'Tersalin ✓';
      resetCopy = setTimeout(() => { copyBtn.textContent = original; }, 1900);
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

  function handleScroll() {
    if (ticking) return;
    ticking = true;
    raf(() => {
      ticking = false;
      const y = window.scrollY || window.pageYOffset || 0;
      if (nav) {
        nav.classList.toggle('scrolled', y > 18);
        if (panelOpen || nav.contains(document.activeElement)) nav.classList.remove('hidden');
        else if (y > lastY + 6 && y > 520) nav.classList.add('hidden');
        else if (y < lastY - 6 || y < 160) nav.classList.remove('hidden');
      }
      if (progressBar) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progressBar.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, y / max)) : 0})`;
      }
      if (toTop) {
        const show = y > 440 && !panelOpen;
        toTop.classList.toggle('show', show);
        toTop.tabIndex = show ? 0 : -1;
      }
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
      if (location.hash) history.pushState(null, '', location.pathname + location.search);
      focusSection(sections[0]);
    });
  }

  /* ----------------------------------------------------------------------
     16 · Init
     ---------------------------------------------------------------------- */
  updateActive();
  raf(movePill);
  handleScroll();
  window.addEventListener('load', () => { movePill(); handleScroll(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { movePill(); handleScroll(); });
})();
