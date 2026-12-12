(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- nav: solid on scroll, progress, active section ---------- */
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
  ['platform', 'projects', 'elements', 'careers', 'contact'].forEach(function (id) { var el = document.getElementById(id); if (el) spy.observe(el); });

  var toggle = $('.nav-toggle'), menu = $('#mobile-menu');
  toggle.addEventListener('click', function () {
    var open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', open); menu.hidden = !open; nav.classList.add('is-solid');
  });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { toggle.setAttribute('aria-expanded', 'false'); menu.hidden = true; }); });

  /* ---------- reveal on scroll ---------- */
  var rev = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rev.unobserve(e.target); } });
  }, { threshold: 0.15 });
  $$('.reveal').forEach(function (el, i) {
    el.style.transitionDelay = (el.closest('.hero') ? 0.15 + 0.12 * i : 0) + 's';
    rev.observe(el);
  });
  $$('.aud-grid .aud, .tiles .tile').forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 0.06 + 's'; });

  /* ---------- hero: headline decode ---------- */
  var title = $('[data-scramble]');
  if (title && !reduce) {
    var glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·/+';
    var nodes = [];
    Array.prototype.slice.call(title.childNodes).forEach(function (n) {
      if (n.nodeType !== 3) return;
      var frag = document.createDocumentFragment();
      n.textContent.split('').forEach(function (c) {
        var s = document.createElement('span'); s.className = 'ch'; s.textContent = c;
        if (c.trim()) nodes.push({ el: s, c: c }); else s.style.minWidth = '.25em';
        frag.appendChild(s);
      });
      title.replaceChild(frag, n);
    });
    title.setAttribute('aria-label', 'The Earth, indexed.');
    var start = performance.now(), dur = 1300;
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

  /* ---------- hero: scanner lens + parallax ---------- */
  var hero = $('.hero'), lens = $('.hero-lens'), ret = $('.reticle'), coord = $('[data-coord]');
  if (hero && lens) {
    var tx = 0.62, ty = 0.42, cx = tx, cy = ty, r = 0, tr = 0, active = false, last = 0;
    function setTarget(e) {
      var b = hero.getBoundingClientRect();
      tx = (e.clientX - b.left) / b.width; ty = (e.clientY - b.top) / b.height;
      active = true; last = performance.now(); tr = 90;
      hero.classList.add('is-scanning');
    }
    hero.addEventListener('pointermove', setTarget);
    hero.addEventListener('pointerdown', setTarget);
    hero.addEventListener('pointerleave', function () { active = false; tr = 0; hero.classList.remove('is-scanning'); });
    function loop(t) {
      if (!active && !reduce) {
        // idle drift so the lens is discoverable on touch and before first move
        if (t - last > 1800) {
          tx = 0.62 + Math.sin(t / 2600) * 0.16; ty = 0.48 + Math.cos(t / 3400) * 0.12; tr = 70;
          hero.classList.add('is-scanning');
        }
      }
      var k = reduce ? 1 : 0.12;
      cx += (tx - cx) * k; cy += (ty - cy) * k; r += (tr - r) * 0.12;
      var b = hero.getBoundingClientRect();
      if (b.bottom > 0) {
        lens.style.setProperty('--mx', (cx * 100) + '%');
        lens.style.setProperty('--my', (cy * 100) + '%');
        lens.style.setProperty('--r', r.toFixed(1) + 'px');
        ret.style.setProperty('--rx', (cx * b.width) + 'px');
        ret.style.setProperty('--ry', (cy * b.height) + 'px');
        coord.textContent = cx.toFixed(3) + ' / ' + cy.toFixed(3);
        if (!reduce) {
          hero.style.setProperty('--px', ((0.5 - cx) * 18) + 'px');
          hero.style.setProperty('--py', ((0.5 - cy) * 12) + 'px');
          $$('.hero-img', hero).forEach(function (im) { im.style.setProperty('--px', ((0.5 - cx) * 18) + 'px'); im.style.setProperty('--py', ((0.5 - cy) * 12) + 'px'); });
        }
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ---------- mission: words light up as you read ---------- */
  var mt = $('[data-words]');
  if (mt) {
    mt.innerHTML = mt.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');
    var words = $$('.w', mt);
    function lightWords() {
      var b = mt.getBoundingClientRect();
      var p = (innerHeight * 0.85 - b.top) / (b.height + innerHeight * 0.35);
      var n = Math.round(Math.max(0, Math.min(1, p)) * words.length);
      words.forEach(function (w, i) { w.classList.toggle('on', i < n); });
    }
    addEventListener('scroll', lightWords, { passive: true }); lightWords();
  }

  /* ---------- platform: compare slider ---------- */
  var cmp = $('#compare'), range = $('#compare-range');
  if (cmp) {
    var dragging = false, userMoved = false;
    function setSplit(v) { v = Math.max(0, Math.min(100, v)); cmp.style.setProperty('--split', v + '%'); range.value = Math.round(v); }
    function fromEvent(e) { var b = cmp.getBoundingClientRect(); return ((e.clientX - b.left) / b.width) * 100; }
    cmp.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.target')) return;
      dragging = true; userMoved = true; cmp.setPointerCapture(e.pointerId); setSplit(fromEvent(e));
    });
    cmp.addEventListener('pointermove', function (e) { if (dragging) setSplit(fromEvent(e)); });
    cmp.addEventListener('pointerup', function () { dragging = false; });
    cmp.addEventListener('pointercancel', function () { dragging = false; });
    range.style.pointerEvents = 'none';
    range.addEventListener('input', function () { userMoved = true; setSplit(+range.value); });
    cmp.tabIndex = -1;
    // a one-time sweep when it first scrolls into view, so people see it's live
    if (!reduce) {
      var sweep = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return; sweep.disconnect();
        var s = performance.now();
        (function f(t) {
          if (userMoved) return;
          var p = Math.min(1, (t - s) / 2400);
          setSplit(50 + Math.sin(p * Math.PI * 2) * 32 * (1 - p * 0.3));
          if (p < 1) requestAnimationFrame(f); else setSplit(46);
        })(s);
      }, { threshold: 0.6 });
      sweep.observe(cmp);
    }
    $$('.target', cmp).forEach(function (t) {
      t.addEventListener('click', function () {
        var left = parseFloat(t.style.left); userMoved = true;
        var from = parseFloat(getComputedStyle(cmp).getPropertyValue('--split')), to = Math.max(0, left - 14), s = performance.now();
        (function f(n) { var p = Math.min(1, (n - s) / 500), e = 1 - Math.pow(1 - p, 3); setSplit(from + (to - from) * e); if (p < 1) requestAnimationFrame(f); })(s);
      });
    });
  }

  /* ---------- platform: module tabs ---------- */
  var mods = [
    ['Reads scanned maps, survey reports and drill logs into structured geology.', 'Inputs · survey maps, reports, drill logs'],
    ['Maps alteration minerals from orbit with hyperspectral and multispectral satellites.', 'Inputs · EMIT · ASTER · Sentinel-2 · Landsat 9'],
    ['Samples, geophysics and sensor data, collected by our own crews.', 'Inputs · samples, geophysics, sensors'],
    ['Tracks royalties and provenance from pit to port.', 'Inputs · royalties, provenance records']
  ];
  var tabs = $$('.module'), mbar = $('.module-bar'), panel = $('.module-panel'), desc = $('[data-desc]'), inputs = $('[data-inputs]');
  var cur = 0, auto;
  function show(i) {
    if (i === cur && desc.textContent === mods[i][0]) return;
    cur = i;
    tabs.forEach(function (t, j) { t.classList.toggle('is-active', j === i); t.setAttribute('aria-selected', j === i); });
    mbar.style.transform = 'translateX(' + (i * 100) + '%)';
    panel.classList.add('swap');
    setTimeout(function () { desc.textContent = mods[i][0]; inputs.textContent = mods[i][1]; panel.classList.remove('swap'); }, 220);
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { clearInterval(auto); show(i); });
    t.addEventListener('mouseenter', function () { clearInterval(auto); show(i); });
  });
  if (!reduce) {
    var modObs = new IntersectionObserver(function (es) {
      clearInterval(auto);
      if (es[0].isIntersecting) auto = setInterval(function () { show((cur + 1) % mods.length); }, 3600);
    }, { threshold: 0.5 });
    modObs.observe(panel);
  }

  /* ---------- projects: list <-> map pins ---------- */
  var map = $('#map'), pins = $$('.pin'), items = $$('[data-site]');
  function focusSite(id) {
    pins.forEach(function (p) { p.classList.toggle('is-on', p.dataset.pin === id); });
    items.forEach(function (b) { b.classList.toggle('is-on', b.dataset.site === id); });
    map.classList.toggle('dim', !!id);
  }
  items.forEach(function (b) {
    b.addEventListener('mouseenter', function () { focusSite(b.dataset.site); });
    b.addEventListener('focus', function () { focusSite(b.dataset.site); });
    b.addEventListener('click', function () { focusSite(b.dataset.site); if (innerWidth < 980) map.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); });
  });
  $('.project-list').addEventListener('mouseleave', function () { focusSite(null); });
  pins.forEach(function (p) {
    p.addEventListener('mouseenter', function () { focusSite(p.dataset.pin); });
    p.addEventListener('mouseleave', function () { focusSite(null); });
    p.addEventListener('click', function () { focusSite(p.dataset.pin); });
  });
  var labelObs = new IntersectionObserver(function (es) {
    if (es[0].isIntersecting) { map.classList.add('labels'); setTimeout(function () { map.classList.remove('labels'); }, 2600); labelObs.disconnect(); }
  }, { threshold: 0.5 });
  labelObs.observe(map);

  /* ---------- elements: filters + tilt ---------- */
  var chips = $$('.chip'), tiles = $$('.tile');
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      chips.forEach(function (x) { x.classList.toggle('is-on', x === c); });
      var f = c.dataset.filter;
      tiles.forEach(function (t) { t.classList.toggle('is-out', f !== 'all' && t.dataset.status !== f); });
    });
  });
  if (!reduce && matchMedia('(hover: hover)').matches) {
    tiles.forEach(function (t) {
      t.addEventListener('pointermove', function (e) {
        var b = t.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
        t.style.transform = 'rotateY(' + (x * 12) + 'deg) rotateX(' + (-y * 12) + 'deg) translateZ(8px)';
      });
      t.addEventListener('pointerleave', function () { t.style.transform = ''; });
    });
    $$('.aud').forEach(function (a) {
      a.addEventListener('pointermove', function (e) {
        var b = a.getBoundingClientRect();
        a.style.setProperty('--ax', (e.clientX - b.left) + 'px'); a.style.setProperty('--ay', (e.clientY - b.top) + 'px');
      });
    });
  }

  /* ---------- careers parallax ---------- */
  var car = $('.careers'), cimg = $('.careers-img');
  if (car && !reduce) {
    addEventListener('scroll', function () {
      var b = car.getBoundingClientRect();
      if (b.bottom < 0 || b.top > innerHeight) return;
      var p = (b.top + b.height / 2 - innerHeight / 2) / innerHeight;
      cimg.style.setProperty('--cy', (p * -60) + 'px');
    }, { passive: true });
  }

  /* ---------- office clocks ---------- */
  var clocks = $$('[data-tz]');
  function tick() {
    var now = new Date();
    clocks.forEach(function (el) {
      try { el.textContent = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: el.dataset.tz }) + (el.dataset.tz === 'Asia/Karachi' ? ' PKT' : ' CT'); }
      catch (e) { el.textContent = '--:--'; }
    });
  }
  tick(); setInterval(tick, 20000);
})();
