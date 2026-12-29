(() => {
  'use strict';

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];
  const root = document.documentElement;
  const agentsLayer = $('#agents');
  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)');
  const agentData = [
    ['Layout', '#f4d35e', .08, .16], ['Type', '#56e0c0', .74, .19],
    ['Motion', '#ff82b2', .18, .42], ['Design', '#ff874b', .83, .43],
    ['Copy', '#b996ff', .08, .69], ['Style', '#8ee36d', .69, .66],
    ['QA', '#70b8ff', .86, .78], ['Deploy', '#ffb15c', .35, .9]
  ];
  const agents = [];
  const waiting = new Set();
  const flights = new Map();
  let agentsVisible = true;
  let buildEnabled = true;
  let frame = 0;

  function createAgents() {
    if (!agentsLayer) return;
    agentData.forEach(([name, color, x, y], index) => {
      const agent = document.createElement('div');
      agent.className = 'agent';
      agent.style.setProperty('--agent', color);
      agent.innerHTML = `<svg aria-hidden="true"><use href="#i-cursor"></use></svg><span>${name}</span>`;
      agentsLayer.append(agent);
      agents.push({ element: agent, x, y, phase: index * .8, left: x * innerWidth, top: y * innerHeight, flight: null });
    });
  }

  function canBuild() {
    return buildEnabled && !prefersReduced.matches;
  }

  function wake() {
    if (!frame && !document.hidden && !prefersReduced.matches) frame = requestAnimationFrame(tick);
  }

  function syncControls() {
    const show = agentsVisible && !prefersReduced.matches;
    agentsLayer.hidden = !show;
    const cursorToggle = $('#show-agents');
    cursorToggle.setAttribute('aria-pressed', String(show));
    $('span', cursorToggle).textContent = show ? '08 AGENTS LIVE' : '00 AGENTS LIVE';
    const buildToggle = $('#toggle-build');
    buildToggle.setAttribute('aria-pressed', String(canBuild()));
    buildToggle.textContent = canBuild() ? 'AGENTS ON' : 'AGENTS OFF';
    cursorToggle.disabled = buildToggle.disabled = prefersReduced.matches;
    if (show) wake();
  }

  function startFlight(element, time) {
    const box = document.createElement('span');
    box.className = 'selection';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<i></i><i></i><i></i><i></i>';
    element.append(box);
    const flight = { time, box, element, built: false };
    flights.set(element, flight);
    if (agentsVisible) {
      agents.filter(agent => !agent.flight).slice(0, 2).forEach((agent, side) => {
        agent.flight = flight;
        agent.side = side;
        agent.startX = agent.left;
        agent.startY = agent.top;
      });
    }
  }

  function finishFlight(flight) {
    flight.element.classList.remove('outlined', 'constructed');
    flight.box.remove();
    flights.delete(flight.element);
    agents.forEach(agent => {
      if (agent.flight === flight) agent.flight = null;
    });
  }

  function clearConstruction() {
    waiting.clear();
    flights.forEach(finishFlight);
    $$('.outlined').forEach(element => element.classList.remove('outlined'));
  }

  function tick(time) {
    frame = 0;
    const viewportWidth = innerWidth;
    const viewportHeight = innerHeight;
    const rectangles = new Map();

    // Only two selections at a time; skip targets that a fast scroll passed.
    for (const element of waiting) {
      if (flights.size >= 2) break;
      waiting.delete(element);
      const rect = element.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < viewportHeight) startFlight(element, time);
      else element.classList.remove('outlined');
    }
    flights.forEach(flight => {
      const elapsed = time - flight.time;
      const rect = flight.element.getBoundingClientRect();
      rectangles.set(flight, rect);
      if (elapsed >= 460 && !flight.built) {
        flight.built = true;
        flight.element.classList.replace('outlined', 'constructed');
        flight.box.classList.add('snapped');
      }
      if (elapsed >= 1180 || rect.bottom < 0 || rect.top > viewportHeight) finishFlight(flight);
    });

    if (agentsVisible) agents.forEach(agent => {
      const rect = rectangles.get(agent.flight);
      if (rect) {
        const progress = Math.min(1, (time - agent.flight.time) / 460);
        const ease = 1 - (1 - progress) ** 3;
        const x = agent.side ? rect.right - 72 : rect.left + 6;
        const y = agent.side ? rect.bottom - 34 : rect.top + 4;
        agent.left = agent.startX + (x - agent.startX) * ease;
        agent.top = agent.startY + (y - agent.startY) * ease - 38 * Math.sin(progress * Math.PI);
      } else {
        const x = agent.x * viewportWidth + 16 * Math.sin(time / 1400 + agent.phase);
        const y = agent.y * viewportHeight + 12 * Math.cos(time / 1550 + agent.phase);
        agent.left += (x - agent.left) * .048;
        agent.top += (y - agent.top) * .048;
      }
      agent.element.style.transform = `translate3d(${Math.max(0, Math.min(viewportWidth - 70, agent.left))}px, ${Math.max(0, Math.min(viewportHeight - 33, agent.top))}px, 0)`;
    });
    if (agentsVisible || flights.size || waiting.size) wake();
  }

  function setupReveal() {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        observer.unobserve(target);
        if (!canBuild() || target.contains(document.activeElement)) return;
        target.classList.add('outlined');
        waiting.add(target);
        wake();
      });
    }, { threshold: .12, rootMargin: '0px 0px -5% 0px' });
    $$('[data-build]').forEach(target => observer.observe(target));
  }

  function setupNav() {
    const links = $$('.nav a:not(.logo)');
    const sections = links.map(link => $(link.hash));
    let scheduled = false;
    function update() {
      scheduled = false;
      const bottom = scrollY + innerHeight >= root.scrollHeight - 4;
      const active = bottom ? sections.at(-1) : sections.reduce((current, section) =>
        section.getBoundingClientRect().top <= innerHeight * .38 ? section : current, sections[0]);
      links.forEach(link => {
        if (link.hash === `#${active.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
    function schedule() {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(update);
    }
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    update();
  }

  function setupCanvasControls() {
    const controls = $('#canvas-controls');
    const gridButton = $('#canvas-grid');
    if (!controls || !gridButton) return;
    controls.hidden = false;
    gridButton.hidden = false;
    $('#show-agents').addEventListener('click', () => {
      agentsVisible = !agentsVisible;
      if (!agentsVisible) agents.forEach(agent => { agent.flight = null; });
      syncControls();
    });
    $('#toggle-build').addEventListener('click', () => {
      buildEnabled = !buildEnabled;
      if (!buildEnabled) clearConstruction();
      syncControls();
    });
    gridButton.addEventListener('click', () => {
      const enabled = root.classList.toggle('grid-on');
      gridButton.setAttribute('aria-pressed', String(enabled));
    });
  }

  function setupDemos() {
    const messages = {
      signal: { Speed: 'Speed: 12 notes grouped into 3 themes.', Billing: 'Billing: 8 notes grouped into 2 themes.' },
      pulse: { Deploys: 'Deploys: 6 green releases in the last 24 hours.', Incidents: 'Incidents: 1 resolved incident needs a postmortem.' },
      forma: { Flame: 'Flame token applied to the primary action.', Mint: 'Mint token applied to the success state.' },
      launch: { 'Check release': '✓ Metadata · ✓ Tests · ✓ Changelog — ready to ship.' }
    };
    function openPreview() {
      const panel = $$('.previews details').find(detail => `#${detail.id}` === location.hash);
      if (panel) panel.open = true;
    }
    // Open before the browser computes the anchor scroll position.
    $$('.card footer a').forEach(link => link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      $(link.hash).open = true;
    }));
    addEventListener('hashchange', openPreview);
    openPreview();
    $$('.demo-controls button').forEach(button => button.addEventListener('click', () => {
      const type = button.dataset.demo;
      const details = button.closest('details');
      const output = $('output', details);
      $$('button', details).forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      output.textContent = messages[type][button.dataset.value];
      if (type === 'forma') details.style.setProperty('--demo-accent', button.dataset.value === 'Mint' ? '#56e0c0' : 'var(--orange)');
    }));
  }

  createAgents();
  setupReveal();
  setupNav();
  setupCanvasControls();
  setupDemos();
  syncControls();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearConstruction();
    else if (agentsVisible) wake();
  });
  prefersReduced.addEventListener?.('change', () => {
    if (prefersReduced.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      clearConstruction();
    }
    syncControls();
  });
})();
