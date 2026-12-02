/* Advera Creative — homepage interactions (vanilla JS, no build step) */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- split text into animated words ---------- */
  let wordIndex = 0;
  function splitNode(node, target) {
    node.childNodes.forEach(child => {
      if (child.nodeType === 3) {
        child.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { target.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const inner = document.createElement('span'); inner.textContent = part;
          inner.style.setProperty('--i', wordIndex++);
          w.appendChild(inner); target.appendChild(w);
        });
      } else if (child.nodeName === 'BR') {
        target.appendChild(document.createElement('br'));
      } else if (child.nodeType === 1) {
        const clone = child.cloneNode(false);
        splitNode(child, clone);
        target.appendChild(clone);
      }
    });
  }
  $$('.split').forEach(el => {
    wordIndex = 0;
    const frag = document.createDocumentFragment();
    const label = el.textContent.replace(/\s+/g, ' ').trim();
    splitNode(el, frag);
    el.textContent = ''; el.appendChild(frag);
    el.setAttribute('aria-label', label);
    $$('.w', el).forEach(w => w.setAttribute('aria-hidden', 'true'));
  });

  /* statement: word-by-word scroll highlight */
  const statement = $('#statement');
  let stWords = [];
  if (statement) {
    const frag = document.createDocumentFragment();
    statement.childNodes.forEach(n => {
      const isAcc = n.nodeType === 1;
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        const s = document.createElement('span');
        s.className = 'word' + (isAcc ? ' acc' : '');
        s.textContent = part; frag.appendChild(s);
      });
    });
    statement.textContent = ''; statement.appendChild(frag);
    stWords = $$('.word', statement);
  }

  /* ---------- reveal on view ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

  /* ---------- smooth scroll (Lenis, optional) ---------- */
  let lenis = null;
  function initLenis() {
    if (reduce || !window.Lenis || !finePointer) return;
    lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  if (document.readyState === 'complete') initLenis(); else addEventListener('load', initLenis);

  // anchor links
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const t = $(id); if (!t) return;
    e.preventDefault();
    closeMenu();
    if (lenis) lenis.scrollTo(t, { offset: id === '#main' ? 0 : -20 });
    else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    if (id === '#main') t.focus({ preventScroll: true });
  }));

  /* ---------- header + mobile menu ---------- */
  const header = $('.site-header');
  const menuBtn = $('.menu-btn');
  function closeMenu() { document.body.classList.remove('menu-open'); menuBtn && menuBtn.setAttribute('aria-expanded', 'false'); lenis && lenis.start(); }
  menuBtn && menuBtn.addEventListener('click', () => {
    const open = !document.body.classList.contains('menu-open');
    document.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    lenis && (open ? lenis.stop() : lenis.start());
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  /* ---------- nav text scramble ---------- */
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ!<>-_\\/[]{}=+*^?#';
  $$('[data-scramble]').forEach(el => {
    const original = el.textContent; let raf;
    el.addEventListener('mouseenter', () => {
      if (reduce) return;
      cancelAnimationFrame(raf); let frame = 0;
      const run = () => {
        el.textContent = original.split('').map((ch, i) => {
          if (ch === ' ' || i < frame / 2) return ch;
          return glyphs[Math.floor(Math.random() * glyphs.length)];
        }).join('');
        frame++;
        if (frame / 2 <= original.length) raf = requestAnimationFrame(run); else el.textContent = original;
      };
      run();
    });
  });

  /* ---------- custom cursor ---------- */
  const cursor = $('.cursor');
  const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
  const cur = { x: mouse.x, y: mouse.y };
  addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  if (cursor && finePointer) {
    const label = $('span', cursor);
    document.addEventListener('mouseover', e => {
      const lab = e.target.closest('[data-cursor]');
      const hov = e.target.closest('a, button, input, .svc');
      cursor.classList.toggle('is-label', !!lab);
      cursor.classList.toggle('is-hover', !lab && !!hov);
      if (lab) label.textContent = lab.dataset.cursor;
    });
    document.addEventListener('mouseleave', () => { cursor.style.opacity = 0; });
    document.addEventListener('mouseenter', () => { cursor.style.opacity = 1; });
  }

  /* ---------- magnetic buttons ---------- */
  if (finePointer && !reduce) {
    $$('.magnetic').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${x * .28}px, ${y * .35}px)`;
      });
      el.addEventListener('mouseleave', () => {
        el.style.transition = 'transform .6s cubic-bezier(.22,1,.36,1)';
        el.style.transform = '';
        setTimeout(() => { el.style.transition = ''; }, 600);
      });
    });
  }

  /* ---------- phone feed (TikTok-style) ---------- */
  const feedData = [
    { cls: 'a3', k: 'Ember Roast', hl: 'POV: you finally found <em>your</em> roast.', sub: 'Small-batch, big flavour.', cta: 'Shop now', user: '@emberroast.concept', cap: 'morning ritual, upgraded ☕', bubble: 'wait… this is SO good' },
    { cls: 'a1', k: 'Northline', hl: 'Every day, <em>styled</em> your way.', sub: 'Essentials you reach for first.', cta: 'Explore', user: '@northline.concept', cap: 'the fit check you needed' },
    { cls: 'a4', k: 'Tidal', hl: 'Still drinking <em>flat</em> water?', sub: 'Hydration that actually tastes good.', cta: 'Try it', user: '@tidal.concept', cap: 'hydration but make it fun 💧' },
    { cls: 'a2', k: 'Dune & Dew', hl: 'Your 6am skin, <em>sorted.</em>', sub: 'A three-step routine, simplified.', cta: 'Shop', user: '@duneanddew.concept', cap: 'my 60-second routine ✨', bubble: 'obsessed is an understatement' },
    { cls: 'a5', k: 'Pawsome Co', hl: 'The treat they <em>actually</em> wait for.', sub: 'Made with real ingredients.', cta: 'Shop', user: '@pawsome.concept', cap: 'he knows the sound of the bag 🐶' }
  ];
  const feed = $('#feed'); const cap = $('#feed-cap'); const prog = $('.feed-progress');
  let feedIdx = 0, feedTimer = null, feedStart = 0; const FEED_MS = 3200;
  if (feed) {
    feed.innerHTML = feedData.map(d => `<div class="feed-item"><div class="ad ${d.cls}"><span class="k">${d.k}</span>${d.bubble ? `<span class="ugc-bubble">${d.bubble}</span>` : ''}<div><p class="hl">${d.hl}</p><p class="sub">${d.sub}</p></div><div class="shape"></div><span class="cta">${d.cta} →</span></div></div>`).join('');
    prog.innerHTML = feedData.map(() => '<i><b></b></i>').join('');
  }
  const progBars = prog ? $$('b', prog) : [];
  function showFeed(i) {
    feedIdx = (i + feedData.length) % feedData.length;
    feed.style.transform = `translateY(${-feedIdx * 100}%)`;
    const d = feedData[feedIdx];
    cap.innerHTML = `<b>${d.user}</b>${d.cap}<br><span class="sp">FICTIONAL CONCEPT · SPONSORED</span>`;
    progBars.forEach((b, j) => { b.style.width = j < feedIdx ? '100%' : '0%'; });
    feedStart = -1;
  }
  let feedVisible = true, feedHover = false;
  function startFeed() {
    if (!feed || feedTimer) return;
    showFeed(0);
    if (reduce) return;
    feedTimer = true;
    let last = performance.now(), elapsed = 0;
    const loop = now => {
      const dt = now - last; last = now;
      if (feedVisible && !feedHover) elapsed += dt;
      if (feedStart === -1) { elapsed = 0; feedStart = 0; }
      const p = clamp(elapsed / FEED_MS);
      if (progBars[feedIdx]) progBars[feedIdx].style.width = p * 100 + '%';
      if (p >= 1) showFeed(feedIdx + 1);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  const screen = $('.screen');
  if (screen) {
    new IntersectionObserver(([e]) => { feedVisible = e.isIntersecting; }).observe(screen);
    screen.addEventListener('mouseenter', () => { feedHover = true; });
    screen.addEventListener('mouseleave', () => { feedHover = false; });
    const likeBtn = $('.feed-side .like'); const likes = $('[data-likes]');
    let lastTap = 0;
    screen.addEventListener('click', () => {
      const now = Date.now();
      if (now - lastTap < 320) { likeBtn.classList.remove('on'); void likeBtn.offsetWidth; likeBtn.classList.add('on'); likes.textContent = '12.5k'; }
      else setTimeout(() => { if (Date.now() - lastTap >= 300) showFeed(feedIdx + 1); }, 320);
      lastTap = now;
    });
    let ty = null;
    screen.addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
    screen.addEventListener('touchend', e => {
      if (ty == null) return; const dy = e.changedTouches[0].clientY - ty;
      if (Math.abs(dy) > 40) showFeed(feedIdx + (dy < 0 ? 1 : -1)); ty = null;
    });
    screen.setAttribute('data-cursor', 'Tap');
  }

  /* ---------- ad builder ---------- */
  const hooks = {
    hero: [
      ['Made for <em>every</em> day.', 'The essentials you reach for first.'],
      ['Meet the new <em>{p}.</em>', 'Designed to be the one you keep.'],
      ['Small detail. <em>Big</em> difference.', 'Crafted by {p}, built to last.'],
      ['The one <em>everyone</em> asks about.', 'See what makes {p} different.']
    ],
    problem: [
      ['Tired of <em>settling?</em>', '{p} fixes the thing you stopped noticing.'],
      ['Still doing it the <em>hard</em> way?', 'There\'s a simpler way. It\'s called {p}.'],
      ['Your routine, <em>minus</em> the hassle.', 'Switch to {p} and feel the difference.']
    ],
    native: [
      ['POV: you finally found <em>{p}.</em>', 'not me adding to cart at 2am 🫠'],
      ['Things I\'d buy <em>again:</em> {p}', 'no notes. genuinely obsessed.'],
      ['Okay but why did no one tell me about <em>{p}?</em>', 'sharing so you don\'t miss out'],
    ],
    offer: [
      ['Your first order, <em>sorted.</em>', 'A welcome offer from {p}.'],
      ['New season. <em>New</em> {p}.', 'Shop the drop while it lasts.'],
      ['Treat yourself <em>today.</em>', 'Free shipping on your first {p} order.']
    ]
  };
  const ctas = { hero: 'Shop now →', problem: 'Find out how →', native: 'See more', offer: 'Claim offer →' };
  const angleNames = { hero: 'Product hero', problem: 'Problem → solution', native: 'Social native', offer: 'Offer led' };
  const palettes = [
    { name: 'Sage green', bg: '#1c2f18', fg: '#e9f5d4' },
    { name: 'Warm sand', bg: '#2a2421', fg: '#f3ebe1' },
    { name: 'Black & coral', bg: '#ff5b3a', fg: '#141414' },
    { name: 'Electric blue', bg: '#06143a', fg: '#ffffff' },
    { name: 'Violet & lime', bg: '#c5f277', fg: '#160f3d' }
  ];
  const state = { angle: 'hero', palette: 0, format: 'story', hook: 0 };
  const brandIn = $('#b-brand');
  const pv = { ad: $('#pv-ad'), k: $('#pv-k'), hl: $('#pv-hl'), sub: $('#pv-sub'), cta: $('#pv-cta'), shape: $('#pv-shape'), handle: $('#pv-handle'), angle: $('#pv-angle'), fmt: $('#pv-fmt'), wrap: $('#preview') };
  function brandName() { return (brandIn.value.trim() || 'Your brand').slice(0, 24); }
  function renderBuilder(animate) {
    if (!pv.ad) return;
    const p = brandName(); const safe = esc(p);
    const [hl, sub] = hooks[state.angle][state.hook % hooks[state.angle].length];
    const pal = palettes[state.palette];
    pv.ad.className = `ad a${state.palette + 1} angle-${state.angle}`;
    pv.k.textContent = p;
    pv.handle.textContent = '@' + (p.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'yourbrand');
    const apply = () => {
      pv.hl.innerHTML = hl.replace(/\{p\}/g, safe);
      pv.sub.textContent = sub.replace(/\{p\}/g, p);
      pv.hl.classList.remove('swap');
    };
    if (animate && !reduce) { pv.hl.classList.add('swap'); setTimeout(apply, 220); } else apply();
    pv.cta.textContent = ctas[state.angle];
    if (state.angle === 'offer') {
      pv.shape.innerHTML = 'NEW<br>IN';
      pv.shape.style.cssText = `background:${pal.bg};color:${pal.fg};box-shadow:none;border:0;animation:none`;
    } else { pv.shape.innerHTML = ''; pv.shape.style.cssText = state.palette === 4 ? 'animation:none' : ''; }
    pv.wrap.dataset.format = state.format;
    pv.angle.textContent = angleNames[state.angle];
    pv.fmt.textContent = state.format === 'story' ? '1080 × 1920' : '1080 × 1350';
    updateMailto();
  }
  function updateMailto() {
    const send = $('#b-send'); if (!send) return;
    const hookText = (hooks[state.angle][state.hook % hooks[state.angle].length][0]).replace(/<[^>]+>/g, '').replace(/\{p\}/g, brandName());
    const body = [
      'Hi Advera,', '', 'I tried the ad lab and would like to talk about a real concept.', '',
      `Brand / product: ${brandName()}`,
      `Angle I liked: ${angleNames[state.angle]}`,
      `Palette direction: ${palettes[state.palette].name}`,
      `Placement: ${state.format === 'story' ? 'Story 9:16' : 'Feed 4:5'}`,
      `Sample hook: ${hookText}`, '',
      'Website:', 'Audience:', 'Approved copy / claims:', 'Licensed images & logo available:', 'Requested delivery date:', 'Package (A$99 pilot / A$299 Starter / custom):'
    ].join('\n');
    send.href = `mailto:creativeadvera@gmail.com?subject=${encodeURIComponent('Ad lab brief | ' + brandName())}&body=${encodeURIComponent(body)}`;
  }
  $$('[data-group]').forEach(group => {
    group.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('button', group).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      const key = group.dataset.group; const v = b.dataset.v;
      state[key] = key === 'palette' ? +v : v;
      if (key === 'angle') state.hook = 0;
      renderBuilder(key === 'angle');
    });
  });
  brandIn && brandIn.addEventListener('input', () => renderBuilder(false));
  const shuffle = $('#b-shuffle');
  shuffle && shuffle.addEventListener('click', () => { state.hook++; renderBuilder(true); });
  pv.wrap && pv.wrap.addEventListener('click', () => { state.hook++; renderBuilder(true); });
  renderBuilder(false);

  /* ---------- services hover preview ---------- */
  const svcPrev = $('.svc-preview');
  const svcAd = svcPrev && $('.ad', svcPrev);
  const svcPos = { x: 0, y: 0 };
  if (svcPrev && finePointer) {
    $$('.svc').forEach(row => {
      row.addEventListener('mouseenter', () => {
        svcAd.className = 'ad ' + row.dataset.preview;
        $('.hl', svcAd).innerHTML = row.dataset.previewText;
        svcPrev.classList.add('on');
      });
      row.addEventListener('mouseleave', () => svcPrev.classList.remove('on'));
    });
  }

  /* ---------- pricing glow / tilt ---------- */
  $$('[data-glow]').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', x * 100 + '%'); card.style.setProperty('--my', y * 100 + '%');
      if (finePointer && !reduce) card.style.transform = `perspective(900px) rotateX(${(y - .5) * -5}deg) rotateY(${(x - .5) * 6}deg)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });

  /* ---------- FAQ ---------- */
  $$('.faq-q').forEach(q => q.addEventListener('click', () => {
    const open = q.getAttribute('aria-expanded') === 'true';
    $$('.faq-q').forEach(o => o.setAttribute('aria-expanded', 'false'));
    q.setAttribute('aria-expanded', String(!open));
  }));

  /* ---------- copy email ---------- */
  const copyBtn = $('.copy-mail');
  copyBtn && copyBtn.addEventListener('click', async () => {
    const email = copyBtn.dataset.email;
    try { await navigator.clipboard.writeText(email); copyBtn.classList.add('copied'); setTimeout(() => copyBtn.classList.remove('copied'), 1800); }
    catch { location.href = 'mailto:' + email; }
  });

  /* ---------- horizontal gallery sizing ---------- */
  const hsec = $('.hscroll'); const htrack = $('.hscroll-track'); const hbar = $('.hscroll-progress i');
  let hDist = 0, hActive = false;
  function sizeH() {
    if (!hsec) return;
    hActive = innerWidth > 860 && !reduce;
    if (!hActive) { hsec.style.height = ''; htrack.style.transform = ''; return; }
    const last = htrack.lastElementChild;
    const pad = parseFloat(getComputedStyle(htrack).paddingLeft) || 0;
    hDist = Math.max(0, last.offsetLeft + last.offsetWidth + pad - innerWidth);
    hsec.style.height = (hDist + innerHeight) + 'px';
  }
  sizeH();
  addEventListener('resize', () => { sizeH(); lenis && lenis.resize && lenis.resize(); });
  addEventListener('load', sizeH);
  document.fonts && document.fonts.ready.then(sizeH);

  /* ---------- main animation loop ---------- */
  const phone = $('[data-tilt]');
  const chips = $$('[data-float]');
  const blobs = $$('[data-parallax]');
  const steps = $('.steps'); const rail = $('.steps .rail'); const stepEls = $$('.step');
  const tilt = { x: 0, y: 0 };
  let lastY = scrollY;

  function frame() {
    const y = scrollY; const vh = innerHeight;

    // header hide/show
    if (header) {
      if (y > 200 && y > lastY + 4 && !document.body.classList.contains('menu-open')) header.classList.add('hide');
      else if (y < lastY - 4 || y < 200) header.classList.remove('hide');
    }
    lastY = y;

    // cursor
    if (cursor && finePointer) {
      cur.x = lerp(cur.x, mouse.x, .2); cur.y = lerp(cur.y, mouse.y, .2);
      cursor.style.transform = `translate(${cur.x}px, ${cur.y}px) translate(-50%,-50%)`;
    }
    if (svcPrev && svcPrev.classList.contains('on')) {
      svcPos.x = lerp(svcPos.x, mouse.x, .12); svcPos.y = lerp(svcPos.y, mouse.y, .12);
      svcPrev.style.left = svcPos.x + 'px'; svcPrev.style.top = svcPos.y + 'px';
    } else { svcPos.x = mouse.x; svcPos.y = mouse.y; }

    if (!reduce) {
      // hero phone tilt + chips
      if (phone && y < vh * 1.2) {
        const tx = finePointer ? (mouse.x / innerWidth - .5) : 0;
        const ty = finePointer ? (mouse.y / vh - .5) : 0;
        tilt.x = lerp(tilt.x, tx, .08); tilt.y = lerp(tilt.y, ty, .08);
        phone.style.transform = `rotateY(${tilt.x * 18 - 8}deg) rotateX(${-tilt.y * 12 + 4}deg) translateY(${y * -.06}px)`;
        chips.forEach(c => { const f = +c.dataset.float; c.style.transform = `translate(${tilt.x * 30 * f}px, ${tilt.y * 24 * f + y * -.12 * f}px)`; });
        blobs.forEach(b => { b.style.translate = `0 ${y * +b.dataset.parallax}px`; });
      }

      // horizontal gallery
      if (hActive) {
        const r = hsec.getBoundingClientRect();
        const p = clamp(-r.top / (hsec.offsetHeight - vh));
        htrack.style.transform = `translate3d(${-p * hDist}px,0,0)`;
        if (hbar) hbar.style.width = p * 100 + '%';
      }
    }

    // statement highlight
    if (stWords.length) {
      const r = statement.getBoundingClientRect();
      const p = reduce ? 1 : clamp((vh * .85 - r.top) / (r.height + vh * .3));
      const n = Math.floor(p * stWords.length * 1.05);
      stWords.forEach((w, i) => w.classList.toggle('lit', i < n));
    }

    // process rail
    if (steps) {
      const r = steps.getBoundingClientRect();
      const p = clamp((vh * .55 - r.top) / r.height);
      rail.style.height = p * 100 + '%';
      stepEls.forEach(s => s.classList.toggle('active', s.getBoundingClientRect().top < vh * .58));
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- preloader ---------- */
  const loader = $('.loader');
  const countEl = $('[data-count]');
  const barEl = $('.loader-bar i');
  function startSite() {
    document.body.classList.remove('is-loading');
    loader && loader.classList.add('done');
    setTimeout(() => loader && loader.remove(), 1200);
    $$('.reveal, .split').forEach(el => io.observe(el));
    startFeed();
  }
  function boot() {
  if (!loader || reduce) { loader && loader.remove(); document.body.classList.remove('is-loading'); $$('.reveal, .split').forEach(el => el.classList.add('in')); startFeed(); }
  else {
    const t0 = performance.now(); const dur = 1500;
    let loaded = document.readyState === 'complete';
    addEventListener('load', () => { loaded = true; });
    const tick = now => {
      let p = clamp((now - t0) / dur);
      if (!loaded && p > .9) p = .9 + (p - .9) * .1;
      const eased = 1 - Math.pow(1 - p, 3);
      const v = Math.round(eased * 100);
      countEl.textContent = v; barEl.style.width = v + '%';
      if (p < 1 || (!loaded && now - t0 < 4000)) requestAnimationFrame(tick);
      else { countEl.textContent = 100; barEl.style.width = '100%'; setTimeout(startSite, 180); }
    };
    requestAnimationFrame(tick);
  }
  }

  boot();
})();
