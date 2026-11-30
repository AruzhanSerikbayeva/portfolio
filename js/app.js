// Navigation, reveal-on-scroll, links, research map, architecture panel, feature inventory.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // ---- reveal
  const print = matchMedia('print').matches || new URLSearchParams(location.search).has('print');
  if (print || !('IntersectionObserver' in window)) $$('.rv').forEach((e) => e.classList.add('in'));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach((e) => io.observe(e));
  }
  addEventListener('beforeprint', () => { $$('.rv').forEach((e) => e.classList.add('in')); $$('.features details').forEach((d) => (d.open = true)); });

  // ---- active section in the navigation
  const navLinks = $$('#nav a, .topbar a');
  const targets = [...new Set(navLinks.map((a) => a.getAttribute('href')))].map((h) => $(h)).filter(Boolean);
  const setOn = () => {
    const y = scrollY + innerHeight * 0.3;
    let cur = targets[0];
    for (const t of targets) if (t.getBoundingClientRect().top + scrollY <= y) cur = t;
    navLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + cur.id));
  };
  addEventListener('scroll', setOn, { passive: true });
  setOn();

  // ---- links
  const box = $('#links');
  if (box) {
    box.innerHTML = (window.PORTFOLIO_LINKS || []).map((l) => {
      const inner = `<span class="k">${esc(l.kind)}</span><b>${esc(l.title)}</b>`;
      const ext = /^https?:/.test(l.url || '');
      if (l.url) return `<a href="${esc(l.url)}" target="_blank" rel="noopener">${inner}<span class="u">${esc(ext ? l.url.replace(/^https?:\/\//, '') + ' ↗' : (l.note || 'Open') + ' ↓')}</span></a>`;
      return `<div class="l pending">${inner}<span class="u">${esc(l.note || 'Link to be added')}</span></div>`;
    }).join('');
    const n = $('#demo-note');
    if (n) n.textContent = window.PORTFOLIO_DEMO_NOTE || '';
  }

  // ---- research map
  const map = $('#map');
  if (map) {
    $$('.node', map).forEach((n) => {
      const g = n.dataset.g;
      if (g) { n.addEventListener('mouseenter', () => (map.dataset.on = g)); n.addEventListener('focus', () => (map.dataset.on = g)); n.addEventListener('mouseleave', () => delete map.dataset.on); n.addEventListener('blur', () => delete map.dataset.on); }
      const go = () => { const t = $(n.dataset.go); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      n.addEventListener('click', go);
      n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }

  // ---- architecture
  const arch = $('#arch'), panel = $('#arch-panel');
  if (arch && panel) {
    const show = (k) => {
      const d = window.ARCH[k];
      if (!d) return;
      $$('.n', arch).forEach((n) => n.classList.toggle('on', n.dataset.k === k));
      panel.innerHTML = `<div class="kicker"><i></i>Stage</div><h4>${esc(d.t)}</h4><p style="font-size:14.5px">${esc(d.p)}</p><ul>${d.l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    };
    $$('.n', arch).forEach((n) => { n.setAttribute('tabindex', '0'); n.setAttribute('role', 'button'); n.addEventListener('click', () => show(n.dataset.k)); n.addEventListener('mouseenter', () => show(n.dataset.k)); n.addEventListener('focus', () => show(n.dataset.k)); });
    show('player');
  }

  // ---- features
  const F = $('#features');
  if (F) {
    const label = { impl: ['s-impl', 'Implemented'], sim: ['s-sim', 'Simulated'], off: ['s-off', 'Built, switched off'], plan: ['s-plan', 'Planned'] };
    F.innerHTML = window.FEATURES.map((g, i) => {
      const n = g.items.filter((x) => x[2] === 'impl' || x[2] === 'sim').length;
      return `<details${i === 0 ? ' open' : ''}><summary><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${esc(g.t)}</span><span class="c">${n} of ${g.items.length} running</span><span class="x">+</span></summary><div class="list">${g.items.map((x) => `<div><span>${esc(x[0])}<span class="d">${esc(x[1])}</span></span><span class="tag ${label[x[2]][0]}">${label[x[2]][1]}</span></div>`).join('')}</div></details>`;
    }).join('');
  }
})();
