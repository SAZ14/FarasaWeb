(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- nav ---------- */
  var nav = $('#nav'), bar = $('.progress span');
  function onScroll() {
    var y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle('is-solid', y > 40);
    bar.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  var links = $$('[data-nav]');
  var spy = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id); });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['watch', 'copper', 'where', 'method', 'next', 'contact'].forEach(function (id) { var el = document.getElementById(id); if (el) spy.observe(el); });

  var toggle = $('.nav-toggle'), menu = $('#mobile-menu');
  toggle.addEventListener('click', function () {
    var open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', open); menu.hidden = !open; nav.classList.add('is-solid');
  });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { toggle.setAttribute('aria-expanded', 'false'); menu.hidden = true; }); });

  /* ---------- reveal ---------- */
  var rev = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rev.unobserve(e.target); } });
  }, { threshold: 0.18 });
  $$('.reveal').forEach(function (el) {
    var sib = el.parentElement ? $$(':scope > .reveal', el.parentElement) : [];
    var i = sib.indexOf(el);
    el.style.transitionDelay = (el.closest('.hero') ? 0.25 + 0.12 * i : Math.min(i, 4) * 0.07) + 's';
    rev.observe(el);
  });

  /* ---------- count up ---------- */
  function countUp(root) {
    $$('[data-to]', root).forEach(function (el) {
      var to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0);
      if (reduce) { el.textContent = to.toFixed(dec); return; }
      var t0 = performance.now(), dur = 1600;
      (function f(t) {
        var p = Math.max(0, Math.min(1, (t - t0) / dur)), e = 1 - Math.pow(1 - p, 3);
        el.textContent = (to * e).toFixed(dec);
        if (p < 1) requestAnimationFrame(f);
      })(t0);
    });
  }
  var cio = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); } });
  }, { threshold: 0.4 });
  $$('[data-count]').forEach(function (el) { cio.observe(el); });

  /* stagger the checked-site squares */
  $$('.sites i').forEach(function (el, i) { el.style.transitionDelay = (0.3 + i * 0.045) + 's'; });

  /* card glow */
  $$('.card').forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      var b = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - b.left) + 'px'); c.style.setProperty('--my', (e.clientY - b.top) + 'px');
    });
  });

  /* ---------- hero: headline decode ---------- */
  var title = $('[data-scramble]');
  if (title && !reduce) {
    var label = title.textContent.replace(/\s+/g, ' ').trim();
    var glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·/+';
    var nodes = [];
    Array.prototype.slice.call(title.childNodes).forEach(function (n) {
      if (n.nodeType !== 3) return;
      var frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(function (word) {
        if (!word) return;
        if (!word.trim()) { frag.appendChild(document.createTextNode(' ')); return; }
        var w = document.createElement('span'); w.style.whiteSpace = 'nowrap';
        word.split('').forEach(function (c) {
          var s = document.createElement('span'); s.className = 'ch'; s.textContent = c;
          nodes.push({ el: s, c: c }); w.appendChild(s);
        });
        frag.appendChild(w);
      });
      title.replaceChild(frag, n);
    });
    title.setAttribute('aria-label', label);
    var start = performance.now(), dur = 1400;
    (function frame(t) {
      var p = Math.min(1, (t - start) / dur), done = true;
      nodes.forEach(function (o, i) {
        var at = (i / nodes.length) * 0.75;
        if (p >= at + 0.25) o.el.textContent = o.c;
        else { done = false; o.el.textContent = glyphs[(Math.random() * glyphs.length) | 0]; }
      });
      if (!done) requestAnimationFrame(frame);
    })(start);
  }

  /* ---------- hero: signal lens over real Sentinel-2 imagery ---------- */
  var IW = 4350, IH = 2591;
  var FLAT = [29.43007059424807, -0.0001804408197622144, 2.470494542233502e-06, -2.5242938364275217e-12, -1.3000636199409455e-11, -1.5801313795291488e-10];
  var FLON = [61.39980487312745, 2.8202330794026553e-06, 0.00020612248703021042, -9.228629768378387e-12, -3.60133301829161e-10, 9.17914550775847e-12];
  function poly(r, c, f) { return f[0] + f[1] * r + f[2] * c + f[3] * r * r + f[4] * r * c + f[5] * c * c; }

  var hero = $('.hero'), sig = $('.hero-signal'), ret = $('.reticle'), ll = $('[data-latlon]'), hint = $('.hint-text');
  if (hero && sig) {
    var W = 0, H = 0, s = 1, ox = 0, oy = 0, R = 160, tags = $$('.geo-tag', hero);
    function layout() {
      var b = hero.getBoundingClientRect(); W = b.width; H = b.height;
      s = Math.max(W / IW, H / IH); ox = (W - IW * s) / 2; oy = (H - IH * s) / 2;
      R = W < 700 ? 105 : 160;
      ret.style.setProperty('--rr', R * 2 + 'px');
      $$('.geo-tag', hero).forEach(function (t) {
        var p = t.dataset.px.split(','), x = ox + (+p[0]) * s, y = oy + (+p[1]) * s;
        t.style.left = x + 'px'; t.style.top = y + 'px';
        t._x = x; t._y = y;
      });
    }
    layout(); addEventListener('resize', layout);

    var tx = 0.66, ty = 0.5, cx = tx, cy = ty, r = 0, tr = R, lastMove = -1e9, visible = true;
    var touch = window.matchMedia('(hover: none)').matches;
    if (touch && hint) hint.innerHTML = 'Lens shows clay <em class="c-clay">■</em> and iron oxide <em class="c-iron">■</em>';
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var b = hero.getBoundingClientRect();
      tx = (e.clientX - b.left) / b.width; ty = (e.clientY - b.top) / b.height;
      lastMove = performance.now();
    });
    hero.addEventListener('pointerleave', function () { lastMove = -1e9; });
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(hero);

    hero.classList.add('is-scanning');
    var t0 = performance.now();
    (function loop(t) {
      requestAnimationFrame(loop);
      if (!visible) return;
      var idle = t - lastMove > 2200;
      if (idle) {
        var k = (t - t0) / 1000;
        tx = 0.62 + 0.24 * Math.sin(k * 0.23) + 0.06 * Math.sin(k * 0.71);
        ty = 0.46 + 0.16 * Math.sin(k * 0.31 + 1.2);
      }
      var ease = reduce ? 1 : (idle ? 0.04 : 0.16);
      cx += (tx - cx) * ease; cy += (ty - cy) * ease; r += (R - r) * 0.06;
      var px = cx * W, py = cy * H;
      sig.style.setProperty('--x', px + 'px'); sig.style.setProperty('--y', py + 'px'); sig.style.setProperty('--r', r + 'px');
      ret.style.transform = 'translate(' + px + 'px,' + py + 'px)';
      tags.forEach(function (tg) {
        var d = Math.hypot(tg._x - px, tg._y - py);
        tg.classList.toggle('on', d < r * 1.25 && tg._x < W - 120);
      });
      var c = (px - ox) / s, rr = (py - oy) / s;
      if (ll && c >= 0 && rr >= 0 && c <= IW && rr <= IH) {
        ll.textContent = poly(rr, c, FLAT).toFixed(4) + '° N · ' + poly(rr, c, FLON).toFixed(4) + '° E';
      }
    })(t0);
  }

  /* ---------- copper: layer stepper ---------- */
  var layersEl = $('#layers');
  if (layersEl) {
    var imgs = $$('.layer', layersEl), tabs = $$('.layer-tabs button', layersEl), cap = $('[data-cap]', layersEl);
    var caps = [
      'What the satellite sees: Reko Diq, Chagai, in natural colour.',
      'Clay minerals light up blue. Hot fluids around copper systems turn feldspar into clay.',
      'Iron oxides light up orange. Weathered sulphides leave a rusty cap on the surface.',
      'Where both signals overlap on the right rocks, the score climbs. Reko Diq ranks first of 32 zones.'
    ];
    var cur = 0, timer = null, auto = !reduce, inView = false, DUR = 4500;
    function show(i, user) {
      cur = i;
      imgs.forEach(function (im, j) { im.classList.toggle('is-on', j === i); });
      tabs.forEach(function (b, j) {
        b.classList.toggle('is-on', j === i); b.setAttribute('aria-selected', j === i);
        if (j === i) { b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; }
      });
      cap.textContent = caps[i];
      layersEl.classList.remove('sweep'); void layersEl.offsetWidth; layersEl.classList.add('sweep');
      if (user) { auto = false; layersEl.classList.add('paused'); clearTimeout(timer); }
      else schedule();
    }
    function schedule() {
      clearTimeout(timer);
      if (auto && inView) timer = setTimeout(function () { show((cur + 1) % imgs.length); }, DUR);
    }
    layersEl.style.setProperty('--dur', DUR / 1000 + 's');
    if (!auto) layersEl.classList.add('paused');
    tabs.forEach(function (b, i) { b.addEventListener('click', function () { show(i, true); }); });
    new IntersectionObserver(function (es) {
      inView = es[0].isIntersecting;
      if (inView) schedule(); else clearTimeout(timer);
    }, { threshold: 0.45 }).observe(layersEl);
  }

  /* ---------- where ---------- */
  var cards = $$('.wc'), pins = $$('.pk-pin');
  cards.forEach(function (c) {
    c.addEventListener('click', function () {
      cards.forEach(function (x) { x.classList.toggle('is-on', x === c); });
      pins.forEach(function (p) { p.classList.toggle('is-on', p.dataset.pin === c.dataset.site); });
    });
  });

  /* ---------- clocks ---------- */
  var clocks = $$('[data-tz]');
  function tick() {
    var d = new Date();
    clocks.forEach(function (el) {
      try { el.textContent = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: el.dataset.tz }); } catch (e) {}
    });
  }
  tick(); setInterval(tick, 20000);
})();
