/*
  Зимний вид лендинга (LCP №1141 приложения; тот же слой — на главной
  beta.rolebaza.ru): с 20 декабря по 14 января по Москве, потом не делает
  ничего.

  - Полоса конкурса — та же долина зимой (картина в css/winter.css по
    [data-winter]): снег на картине, гирлянда из костей d4…d20 под верхней
    рамкой, ромбы рамки — снежинки; 31.12 гирлянда бежит огнями, с 23:50 до
    часу ночи — салют, 6.01 с 17:00 и 7.01 — Рождественская звезда.
  - Финал — те же герои у костра зимой: <img data-winter-src> подменяется
    до js/campfire.js (тот снимает маску света с картинки по load), поэтому
    этот скрипт стоит в разметке раньше.
  - Кубик логотипа — шапка снега; под подвалом — сугроб и снеговик-волшебник
    (путь к рисунку — data-winter-snowman на подвале).
  - Секреты (5): крит на золотом d20; все шесть костей; пять пойманных
    снежинок; снеговик трижды; слово «снег» (cytu, snow). Найденное — в
    localStorage под ключом сезона.
  - prefers-reduced-motion: снег стоит, кости не крутятся, частиц нет.
*/
(function () {
  'use strict';

  var MSK = 3 * 3600e3;
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var STORE = '';  // ключ сезона — в mount()
  function now() { return new Date(); }
  var stopped = false;  // сезон кончился у открытой вкладки (teardown)
  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function svgEl(markup) { var t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstChild; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function f1(n) { return Math.round(n * 10) / 10; }

  /* ── Даты: всё по Москве ── */
  function msk(d) { var t = new Date(d.getTime() + MSK); return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes() }; }
  function inSeason(d) { var p = msk(d); return (p.m === 11 && p.d >= 20) || (p.m === 0 && p.d <= 14); }
  function seasonYear(d) { var p = msk(d); return p.m === 0 ? p.y - 1 : p.y; }
  function greeting(d) {
    var p = msk(d);
    if (p.m === 11) return p.d === 31 ? 'С наступающим — уже сегодня!' : 'С наступающим!';
    if (p.m === 0 && p.d === 7) return 'С Рождеством!';
    if (p.m === 0 && (p.d === 13 || p.d === 14)) return 'Со старым Новым годом!';
    return 'С Новым годом!';
  }
  function plural(n, one, few, many) {
    var a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return one;
    if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
    return many;
  }
  function countdown(d) {
    var p = msk(d);
    if (p.m !== 11) return greeting(d);
    var ms = Date.UTC(p.y + 1, 0, 1) - MSK - d.getTime();
    if (ms > 86400e3) { var n = Math.ceil(ms / 86400e3); return 'До Нового года — ' + n + ' ' + plural(n, 'день', 'дня', 'дней') + '. ' + greeting(d); }
    if (ms > 3600e3) return 'До Нового года — ' + Math.floor(ms / 3600e3) + ' ч ' + Math.floor(ms % 3600e3 / 60e3) + ' мин.';
    if (ms > 60e3) return 'До Нового года — ' + Math.ceil(ms / 60e3) + ' мин! Кубики наготове?';
    return 'До Нового года — ' + Math.ceil(ms / 1000) + ' с!';
  }
  function isEve(d) { var p = msk(d); return p.m === 11 && p.d === 31; }
  function isFireworks(d) { var p = msk(d); return (p.m === 11 && p.d === 31 && p.h === 23 && p.mi >= 50) || (p.m === 0 && p.d === 1 && p.h < 1); }
  function isXmasStar(d) { var p = msk(d); return p.m === 0 && ((p.d === 6 && p.h >= 17) || p.d === 7); }

  /* ── Снежинка (для ромбов рамки и тоста) ── */
  function flakePath(cx, cy, r) {
    var d = '';
    for (var k = 0; k < 6; k++) {
      var a = Math.PI / 3 * k - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      d += 'M' + f1(cx) + ' ' + f1(cy) + 'L' + f1(cx + ca * r) + ' ' + f1(cy + sa * r);
      var bx = cx + ca * r * 0.58, by = cy + sa * r * 0.58, br = r * 0.32;
      for (var s = -1; s <= 1; s += 2) d += 'M' + f1(bx) + ' ' + f1(by) + 'L' + f1(bx + Math.cos(a + s * 0.85) * br) + ' ' + f1(by + Math.sin(a + s * 0.85) * br);
    }
    return d;
  }
  var TOAST_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + flakePath(12, 12, 9.5) + '"/></svg>';

  /* ── Секреты ── */
  var SECRETS = {
    crit: ['Крит на гирлянде', 'Двадцатка на золотом d20. В новом году — только такие броски.'],
    dice: ['Все кости в деле', 'd4, d6, d8, d10, d12 и d20 — и гирлянда побежала огнями.'],
    globe: ['Снежный шар', 'Пять пойманных снежинок — и долину замело заново.'],
    wizard: ['Снеговик-волшебник', 'Весь декабрь копил ману — и вот.'],
    blizzard: ['Метель', 'Сказали «снег» или тронули снежинку — получили снег.'],
  };
  var here = [];  // найденное в этом окне — если хранилище запрещено
  function found() {
    var f = [];
    try { f = JSON.parse(localStorage.getItem(STORE) || '[]'); } catch (e) { f = []; }
    if (!Array.isArray(f)) f = [];
    here.forEach(function (id) { if (f.indexOf(id) < 0) f.push(id); });
    return f;
  }
  function reveal(id) {
    var f = found();
    if (f.indexOf(id) >= 0) return false;
    f.push(id);
    here = f.slice();
    try { localStorage.setItem(STORE, JSON.stringify(f)); } catch (e) { /* хранилище запрещено — помним до перезагрузки */ }
    toast('Секрет ' + f.length + ' из 5 · ' + SECRETS[id][0], SECRETS[id][1]);
    if (f.length === 5) setTimeout(function () { toast('Все пять секретов', greeting(now()) + ' Пусть кости катятся к двадцатке.'); }, 4800);
    return true;
  }

  // Живая область создаётся пустой при сборке, до первого сообщения, — иначе
  // первый секрет диктор не объявит.
  var toastEl = null, toastTimer = 0;
  function toastHost() {
    if (!toastEl) {
      toastEl = el('div', 'w-toast');
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    return toastEl;
  }
  function toast(title, line) {
    if (stopped) return;
    // В скрытой вкладке тост никто не увидит — он ждёт возвращения.
    if (document.hidden) {
      var back = function () { if (document.hidden) return; document.removeEventListener('visibilitychange', back); toast(title, line); };
      document.addEventListener('visibilitychange', back);
      return;
    }
    toastHost();
    toastEl.innerHTML = TOAST_ICON + '<div><b></b><span></span></div>';
    toastEl.querySelector('b').textContent = title;
    toastEl.querySelector('span').textContent = line;
    toastEl.classList.remove('is-on');
    requestAnimationFrame(function () { requestAnimationFrame(function () { toastEl.classList.add('is-on'); }); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 4600);
  }

  /* ── Слой частиц поверх страницы: искры, звёзды, хлопья, метель ── */
  var fx = { cv: null, c: null, parts: [], raf: 0, last: 0, w: 0, h: 0 };
  function fxEnsure() {
    if (fx.cv && fx.cv.isConnected) return;
    fx.cv = el('canvas', 'w-fx');
    fx.cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(fx.cv);
    fx.c = fx.cv.getContext('2d');
    fxResize();
    addEventListener('resize', fxResize);
  }
  function fxResize() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    fx.w = innerWidth; fx.h = innerHeight;
    fx.cv.width = Math.round(fx.w * dpr); fx.cv.height = Math.round(fx.h * dpr);
    fx.c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function fxAdd(p) {
    if (reduce && !p.still) return;
    fxEnsure();
    p.age = 0;
    fx.parts.push(p);
    if (!fx.raf) { fx.last = performance.now(); fx.raf = requestAnimationFrame(fxTick); }
  }
  function star4(c, x, y, r) {
    c.beginPath();
    for (var i = 0; i < 8; i++) { var a = Math.PI / 4 * i, rr = i % 2 ? r * 0.32 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath(); c.fill();
  }
  function fxTick(t) {
    var dt = Math.min(0.05, (t - fx.last) / 1000), c = fx.c;
    fx.last = t;
    c.clearRect(0, 0, fx.w, fx.h);
    var keep = [];
    for (var i = 0; i < fx.parts.length; i++) {
      var p = fx.parts[i];
      p.age += dt;
      if (p.age >= p.life || p.y > fx.h + 40 || p.x > fx.w + 60) continue;
      p.vy += (p.g || 0) * dt;
      if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      var k = p.age / p.life, a = p.fadeIn && k < 0.1 ? k / 0.1 : k > 0.7 ? (1 - k) / 0.3 : 1;
      c.globalAlpha = Math.max(0, a) * (p.alpha || 1);
      if (p.kind === 'spark') {
        c.fillStyle = p.color; c.shadowColor = p.color; c.shadowBlur = 8;
        c.beginPath(); c.arc(p.x, p.y, p.r * (1 - k * 0.5), 0, 6.283); c.fill(); c.shadowBlur = 0;
      } else if (p.kind === 'star') {
        c.fillStyle = p.color; c.shadowColor = p.color; c.shadowBlur = 10;
        star4(c, p.x, p.y, p.r * (1 - k * 0.4)); c.shadowBlur = 0;
      } else if (p.kind === 'smoke') {
        c.fillStyle = 'rgba(150,150,160,0.5)';
        c.beginPath(); c.arc(p.x, p.y, p.r * (1 + k * 2.2), 0, 6.283); c.fill();
      } else {
        c.fillStyle = '#fff'; c.shadowColor = 'rgba(200,225,255,0.9)'; c.shadowBlur = p.r * 2;
        c.beginPath(); c.arc(p.still ? p.x : p.x + Math.sin(p.age * 3 + p.ph) * 6, p.y, p.r, 0, 6.283); c.fill(); c.shadowBlur = 0;
      }
      keep.push(p);
    }
    c.globalAlpha = 1;
    fx.parts = keep;
    fx.raf = keep.length ? requestAnimationFrame(fxTick) : 0;
    if (!fx.raf) { removeEventListener('resize', fxResize); fx.cv.remove(); fx.cv = null; fx.c = null; }
  }
  var SPARK_COLORS = ['#ffd35a', '#fff0b8', '#ffb347', '#ffe9a8'];
  function sparks(x, y, n, colors, speed) {
    for (var i = 0; i < n; i++) {
      var a = rnd(0, 6.283), v = rnd(60, speed || 260);
      fxAdd({ kind: 'spark', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 320, drag: 1.2, r: rnd(1.3, 2.8), life: rnd(0.7, 1.4), color: (colors || SPARK_COLORS)[i % (colors || SPARK_COLORS).length] });
    }
  }
  function stars(x, y, n) {
    for (var i = 0; i < n; i++) {
      var a = rnd(-2.6, -0.55), v = rnd(110, 330);
      fxAdd({ kind: 'star', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 150, drag: 0.9, r: rnd(2.5, 5.5), life: rnd(1.3, 2.2), color: i % 3 ? '#ffe28a' : '#bfe6ff' });
    }
  }
  function puff(x, y) {
    for (var i = 0; i < 7; i++) fxAdd({ kind: 'smoke', x: x + rnd(-3, 3), y: y, vx: rnd(-8, 8), vy: rnd(-34, -18), r: rnd(2, 3.5), life: rnd(1, 1.6), alpha: 0.7 });
  }
  function shake(x, y, w) {
    for (var i = 0; i < 9; i++) fxAdd({ kind: 'flake', x: x + rnd(0, w), y: y + rnd(0, 4), vx: rnd(-14, 14), vy: rnd(10, 40), g: 70, r: rnd(0.9, 1.8), life: rnd(1.1, 1.8), ph: rnd(0, 6) });
  }
  var blizzardUntil = 0;
  function blizzard() {
    fxEnsure();
    if (reduce) {
      for (var j = 0; j < 220; j++) fxAdd({ kind: 'flake', x: rnd(0, fx.w), y: rnd(0, fx.h), vx: 0, vy: 0, g: 0, r: rnd(0.9, 3), life: 3, fadeIn: true, alpha: rnd(0.5, 0.95), still: true });
      return;
    }
    var running = performance.now() < blizzardUntil;
    blizzardUntil = performance.now() + 5200;
    if (running) return;
    (function wave() {
      if (performance.now() > blizzardUntil) return;
      for (var i = 0; i < 9; i++) {
        var fromLeft = Math.random() < 0.45;
        fxAdd({ kind: 'flake', x: fromLeft ? rnd(-60, 0) : rnd(-fx.w * 0.3, fx.w), y: fromLeft ? rnd(0, fx.h) : rnd(-30, -5), vx: rnd(230, 420), vy: rnd(110, 260), g: 0, r: rnd(0.9, 3.4), life: 4, ph: rnd(0, 6), fadeIn: true, alpha: rnd(0.6, 1) });
      }
      setTimeout(wave, 32);
    })();
  }

  /* ── Снег на картине и пойманные снежинки ── */
  // Снежинку ловят на пустом небе: не на органах, не на карточке игры и не на тексте.
  var INTERACTIVE = 'a, button, input, select, textarea, label, [role="button"], [tabindex], img, .cbd-games, .w-bulb';
  function ownText(t) { for (var n = t.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim()) return true; return false; }
  function BandSnow(host, onGlobe) {
    var cv = el('canvas', 'w-snow');
    cv.setAttribute('aria-hidden', 'true');
    var shade = host.querySelector('.cbd-shade');
    host.insertBefore(cv, shade ? shade.nextSibling : host.firstChild);
    var c = cv.getContext('2d');
    var W = 0, H = 0, flakes = [], extra = [], marks = [], booms = [], time = 0, last = 0, raf = 0;
    var visible = true, swirl = 0, catches = 0, fireworks = false, nextBoom = 0;
    var SP = [0, 1, 2].map(function (l) {
      var r = [2.4, 3.6, 5.4][l], s = el('canvas'); s.width = s.height = Math.ceil(r * 4);
      var g = s.getContext('2d'), gr = g.createRadialGradient(r * 2, r * 2, 0, r * 2, r * 2, r * 2);
      gr.addColorStop(0, 'rgba(255,255,255,' + [0.75, 0.88, 0.95][l] + ')');
      gr.addColorStop(0.35, 'rgba(240,247,255,' + [0.5, 0.62, 0.7][l] + ')');
      gr.addColorStop(1, 'rgba(220,235,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, s.width, s.height);
      return s;
    });
    function flake(anywhere) {
      var l = Math.random() < 0.55 ? 0 : Math.random() < 0.72 ? 1 : 2;
      return { x: Math.random() * W, y: anywhere ? Math.random() * H : rnd(-12, -4), l: l, s: [1, 1.3, 1.7][l] * rnd(0.75, 1.2), vy: [13, 22, 36][l] * rnd(0.8, 1.3), ph: rnd(0, 6.28), w: rnd(0.4, 1.2), amp: [6, 10, 15][l], a: 1 };
    }
    function size() {
      W = host.clientWidth; H = host.clientHeight;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      var ab = host.querySelector('.cbd-artbox');
      var artH = ab ? ab.offsetTop + ab.offsetHeight : H;
      // Телефон: картина под текстом (шапка приложения) — снег тает над первыми строками.
      var txt = W < 640 && host.querySelector('.cbd-text');
      if (txt) artH = Math.min(artH, txt.getBoundingClientRect().top - host.getBoundingClientRect().top + 30);
      var cut = artH < H - 24 ? 'linear-gradient(#000 ' + Math.max(0, artH - 70) + 'px, transparent ' + artH + 'px)' : '';
      cv.style.webkitMaskImage = cv.style.maskImage = cut;
      var n = Math.max(36, Math.min(190, Math.round(W * Math.min(H, artH) / 6200)));
      while (flakes.length < n) flakes.push(flake(true));
      flakes.length = n;
      if (reduce) draw();
    }
    function drawFlake(f) {
      var sp = SP[f.l], d = sp.width * f.s * 0.42;
      c.globalAlpha = f.a;
      c.drawImage(sp, f.x - d / 2, f.y - d / 2, d, d);
    }
    function step(f, dt, k) {
      var fall = swirl > 0 ? 1 - swirl * 2.3 : 1;
      f.y += f.vy * dt * fall;
      f.x += (Math.cos(time * f.w + f.ph) * f.amp * k + swirl * Math.sin(time * 2.6 + f.ph) * 90) * dt;
      if (f.y > H + 8) { f.y = rnd(-12, -4); f.x = Math.random() * W; }
      if (f.y < -40) f.y = H + 6;
      if (f.x < -10) f.x += W + 20; else if (f.x > W + 10) f.x -= W + 20;
    }
    function draw() {
      c.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) drawFlake(flakes[i]);
      for (i = 0; i < extra.length; i++) drawFlake(extra[i]);
      c.globalAlpha = 1;
      // пойманная снежинка — шестилучевая вспышка
      for (i = 0; i < marks.length; i++) {
        var m = marks[i], k = m.age / 0.7, r = 4 + k * 14;
        c.globalAlpha = 1 - k; c.strokeStyle = '#eaf6ff'; c.lineWidth = 1.4; c.shadowColor = 'rgba(140,200,255,0.9)'; c.shadowBlur = 8;
        c.beginPath();
        for (var a = 0; a < 6; a++) { var an = Math.PI / 3 * a - Math.PI / 2; c.moveTo(m.x, m.y); c.lineTo(m.x + Math.cos(an) * r, m.y + Math.sin(an) * r); }
        c.stroke(); c.shadowBlur = 0;
      }
      // салют
      for (i = 0; i < booms.length; i++) {
        var b = booms[i];
        c.globalAlpha = Math.max(0, 1 - Math.pow(b.age / b.life, 2)); c.fillStyle = b.color; c.shadowColor = b.color; c.shadowBlur = 10;
        c.beginPath(); c.arc(b.x, b.y, b.r, 0, 6.283); c.fill(); c.shadowBlur = 0;
      }
      c.globalAlpha = 1;
    }
    var BOOM = ['#ffd35a', '#ff6b5e', '#6fd6ff', '#b48cff', '#7ef0a8', '#fff0b8'];
    function boom() {
      var x = rnd(W * 0.4, W * 0.95), y = rnd(H * 0.14, H * 0.42), col = BOOM[Math.floor(Math.random() * BOOM.length)], col2 = BOOM[Math.floor(Math.random() * BOOM.length)], n = 72;
      for (var i = 0; i < n; i++) { var a = 6.283 * i / n + rnd(-0.04, 0.04), v = rnd(110, 210) * (i % 2 ? 1 : 0.62); booms.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(1.6, 2.8), age: 0, life: rnd(1.4, 2.1), color: i % 2 ? col : col2 }); }
    }
    function tick(t) {
      var dt = Math.min(0.05, (t - last) / 1000);
      last = t; time += dt;
      if (swirl > 0) swirl = Math.max(0, swirl - dt / 5.5);
      var k = 1 + swirl * 2;
      for (var i = 0; i < flakes.length; i++) step(flakes[i], dt, k);
      for (i = extra.length - 1; i >= 0; i--) { var e = extra[i]; step(e, dt, k); if (swirl <= 0) { e.a -= dt * 0.5; if (e.a <= 0) extra.splice(i, 1); } }
      for (i = marks.length - 1; i >= 0; i--) { marks[i].age += dt; if (marks[i].age > 0.7) marks.splice(i, 1); }
      if (fireworks && time > nextBoom) { boom(); nextBoom = time + rnd(0.55, 1.4); }
      for (i = booms.length - 1; i >= 0; i--) { var b = booms[i]; b.age += dt; b.vy += 46 * dt; b.vx *= 1 - 0.9 * dt; b.vy *= 1 - 0.9 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.age > b.life) booms.splice(i, 1); }
      draw();
      raf = visible && !document.hidden && !stopped ? requestAnimationFrame(tick) : 0;
    }
    function run() { if (reduce || stopped || raf || !visible || document.hidden) return; last = performance.now(); raf = requestAnimationFrame(tick); }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; run(); }).observe(host);
    document.addEventListener('visibilitychange', run);
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(host); else addEventListener('resize', size);
    size();
    run();

    host.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target !== host && (e.target.closest(INTERACTIVE) || ownText(e.target))) return;
      var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      var reach = e.pointerType === 'touch' ? 30 : 22, best = -1, bd = reach * reach;
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i], dx = f.x - x, dy = f.y - y, d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = i; }
      }
      if (best < 0) return;
      var got = flakes[best];
      if (!reduce) marks.push({ x: got.x, y: got.y, age: 0 });
      flakes[best] = reduce ? flake(true) : flake(false);
      if (reduce) draw();
      catches++;
      var lab = el('span', 'w-catch');
      lab.setAttribute('aria-hidden', 'true');
      lab.textContent = catches >= 5 ? '5 / 5' : catches + ' / 5';
      lab.style.left = got.x + 'px'; lab.style.top = got.y + 'px';
      host.appendChild(lab);
      setTimeout(function () { lab.remove(); }, 1400);
      if (catches >= 5) { catches = 0; globe(); onGlobe(); }
    });

    function globe() {
      if (reduce) return;
      swirl = 1;
      for (var i = 0; i < 150; i++) { var f = flake(true); f.a = 1; extra.push(f); }
    }
    return {
      setFireworks: function (on) { if (on && !fireworks) nextBoom = time + 0.3; fireworks = on; },
      stop: function () { cancelAnimationFrame(raf); raf = 0; },
      flakes: function () {
        var r = cv.getBoundingClientRect();
        return flakes.filter(function (f) { return f.y > 30 && f.y < H - 10 && f.x > 10 && f.x < W - 10; }).map(function (f) { return { x: r.left + f.x, y: r.top + f.y }; });
      },
    };
  }

  /* ── Гирлянда из костей ── */
  var PAL = {
    gold: ['#fff0b8', '#ffc24a', '#a86a0e'], red: ['#ffc2b8', '#ff5a4e', '#9a1e1a'], green: ['#c8ffd9', '#4fd08a', '#1c6b41'],
    ice: ['#ddf6ff', '#6fd6ff', '#1f6e9a'], violet: ['#ebddff', '#b48cff', '#5b3aa8'], warm: ['#ffffff', '#ffe3a6', '#b98c3e'],
  };
  var OTHER = ['red', 'green', 'ice', 'violet', 'warm'];
  function poly(n, r, rot) { var p = []; for (var i = 0; i < n; i++) { var a = rot + 6.283 * i / n; p.push(f1(Math.cos(a) * r) + ',' + f1(Math.sin(a) * r)); } return p; }
  var D12o = poly(5, 8.4, -Math.PI / 2), D12i = poly(5, 4.3, -Math.PI / 2);
  var DIE = {
    4: { body: 'M0,-8.6L7.6,5.2L-7.6,5.2Z', facet: 'M0,-8.6L1.4,5.2', ty: 1.8 },
    6: { body: 'M0,-8L6.9,-4L6.9,4L0,8L-6.9,4L-6.9,-4Z', facet: 'M-6.9,-4L0,0L6.9,-4M0,0L0,8', ty: 2.6 },
    8: { body: 'M0,-9L6.8,0L0,9L-6.8,0Z', facet: 'M-6.8,0L6.8,0', ty: -2.6 },
    10: { body: 'M0,-9L7.4,-1.6L0,8.4L-7.4,-1.6Z', facet: 'M-7.4,-1.6L0,2.4L7.4,-1.6M0,2.4L0,8.4', ty: -1.8 },
    12: { body: 'M' + D12o.join('L') + 'Z', facet: 'M' + D12i.join('L') + 'Z' + D12i.map(function (p, i) { return 'M' + p + 'L' + D12o[i]; }).join(''), ty: 0.4 },
    20: { body: 'M0,-8.8L7.6,-4.4L7.6,4.4L0,8.8L-7.6,4.4L-7.6,-4.4Z', facet: 'M0,-4.6L4.2,2.8L-4.2,2.8ZM0,-4.6L0,-8.8M0,-4.6L-7.6,-4.4M0,-4.6L7.6,-4.4M4.2,2.8L7.6,4.4M4.2,2.8L0,8.8M-4.2,2.8L-7.6,4.4M-4.2,2.8L0,8.8', ty: 0.6 },
  };
  var TYPES = [4, 6, 8, 10, 12, 20];
  var DEFS = '<defs>' + Object.keys(PAL).map(function (k) {
    var c = PAL[k];
    return '<radialGradient id="w-g-' + k + '" cx="38%" cy="30%" r="78%"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".5" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></radialGradient>' +
      '<radialGradient id="w-h-' + k + '"><stop offset="0" stop-color="' + c[1] + '" stop-opacity=".9"/><stop offset=".4" stop-color="' + c[1] + '" stop-opacity=".28"/><stop offset="1" stop-color="' + c[1] + '" stop-opacity="0"/></radialGradient>';
  }).join('') + '</defs>';

  function Garland(host, phone) {
    var box = el('div', 'w-garland');
    box.setAttribute('aria-hidden', 'true');
    var strip = getComputedStyle(host).getPropertyValue('--cbd-strip');
    if (strip) box.style.setProperty('--w-strip', strip.trim());
    host.appendChild(box);
    var rolledTypes = {}, d20Rolls = 0, critDone = found().indexOf('crit') >= 0, diceDone = false, chaseUntil = 0, eve = false;
    var halos = [];

    function render() {
      var W = host.clientWidth;
      if (!W) return;
      var top = 2, sag = phone ? 15 : 18, S = phone ? 120 : Math.max(170, Math.min(230, W / 7));
      var kmin = -Math.ceil(W / 2 / S) - 1;
      var offsetType = (5 - (((-kmin) * 3 + 1) % 6) + 6) % 6;
      var wire = '', clasps = '', bulbs = '', glows = '', idx = 0;
      for (var k = kmin; k < -kmin; k++) {
        var x0 = W / 2 + k * S, x1 = x0 + S, cx = (x0 + x1) / 2, cy = top + 2 * sag;
        if (x1 < -S || x0 > W + S) continue;
        wire += 'M' + f1(x0) + ',' + top + 'Q' + f1(cx) + ',' + f1(cy) + ' ' + f1(x1) + ',' + top;
        if (x0 > 2 && x0 < W - 2) clasps += '<circle class="w-clasp" cx="' + f1(x0) + '" cy="' + top + '" r="1.8"/>';
        for (var j = 0; j < 3; j++) {
          var t = [0.24, 0.5, 0.76][j], u = 1 - t;
          var x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * top + 2 * u * t * cy + t * t * top;
          var g = (k - kmin) * 3 + j, n = TYPES[(g + offsetType) % 6];
          if (x < 10 || x > W - 10) continue;
          var col = n === 20 ? 'gold' : OTHER[g % 5], die = DIE[n];
          bulbs += '<g class="w-bulb" data-n="' + n + '" data-i="' + idx + '" transform="translate(' + f1(x) + ',' + f1(y) + ')">' +
            '<circle class="w-hit" cy="11" r="13"/>' +
            '<rect class="w-cap" x="-2.1" y="-0.6" width="4.2" height="3.4" rx=".8"/>' +
            '<g class="w-die" transform="translate(0,12)"><path class="w-body" d="' + die.body + '" fill="url(#w-g-' + col + ')"/>' +
            '<path class="w-facet" d="' + die.facet + '"/><ellipse class="w-shine" cx="-2.6" cy="-3.6" rx="1.6" ry="1"/>' +
            '<text class="w-num" x="0" y="' + die.ty + '"></text></g></g>';
          glows += '<circle class="w-halo" data-i="' + idx + '" style="--i:' + idx + ';animation-delay:' + f1(-idx * 0.83) + 's" cx="' + f1(x) + '" cy="' + f1(y + 12) + '" r="' + (phone ? 14 : 17) + '" fill="url(#w-h-' + col + ')"/>';
          idx++;
        }
      }
      box.innerHTML = '<svg class="w-glow" width="100%" height="100%">' + DEFS + glows + '</svg>' +
        '<svg width="100%" height="100%"><path class="w-wire" d="' + wire + '"/><path class="w-wire-hi" d="' + wire + '"/>' + clasps + bulbs + '</svg>';
      halos = [].slice.call(box.querySelectorAll('.w-halo'));
    }
    render();
    if ('ResizeObserver' in window) { var lastW = 0; new ResizeObserver(function () { if (host.clientWidth !== lastW) { lastW = host.clientWidth; render(); } }).observe(host); }

    function halo(i) { return halos[i]; }
    function chase(ms) {
      chaseUntil = performance.now() + ms;
      box.classList.add('is-chase');
      setTimeout(function () { if (performance.now() >= chaseUntil && !eve) box.classList.remove('is-chase'); }, ms + 20);
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.w-bulb');
      if (!b || b.classList.contains('is-rolling')) return;
      var n = +b.getAttribute('data-n'), i = +b.getAttribute('data-i'), h = halo(i);
      var v = 1 + Math.floor(Math.random() * n);
      if (n === 20) { d20Rolls++; if (!critDone && d20Rolls >= 5) v = 20; }
      var num = b.querySelector('.w-num');
      b.classList.remove('is-shown', 'is-out');
      if (h) h.classList.remove('is-out');
      var land = function () {
        b.classList.remove('is-rolling');
        num.textContent = String(v);
        b.classList.add('is-shown');
        if (h) { h.classList.remove('is-flare'); requestAnimationFrame(function () { h.classList.add('is-flare'); }); }
        var r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.62;
        if (n === 20 && v === 20) {
          sparks(x, y, 44);
          box.classList.add('is-gold');
          setTimeout(function () { box.classList.remove('is-gold'); }, 1300);
          critDone = true;
          reveal('crit');
        } else if (n === 20 && v === 1) {
          b.classList.add('is-out');
          if (h) h.classList.add('is-out');
          puff(x, y - 4);
          setTimeout(function () { b.classList.remove('is-out'); if (h) h.classList.remove('is-out'); }, 3000);
        } else {
          sparks(x, y, 6, null, 120);
        }
        setTimeout(function () { b.classList.remove('is-shown'); }, 1900);
        rolledTypes[n] = true;
        if (!diceDone && TYPES.every(function (tp) { return rolledTypes[tp]; })) {
          diceDone = true;
          setTimeout(function () { chase(4800); }, 500);
          reveal('dice');
        }
      };
      if (reduce) { land(); return; }
      b.classList.add('is-rolling');
      setTimeout(land, 640);
    });

    if (!reduce) setInterval(function () {
      if (document.hidden || !halos.length) return;
      var h = halos[Math.floor(Math.random() * halos.length)];
      h.classList.remove('is-flare');
      requestAnimationFrame(function () { h.classList.add('is-flare'); setTimeout(function () { h.classList.remove('is-flare'); }, 950); });
    }, 3200);

    return {
      setEve: function (on) { eve = on; box.classList.toggle('is-chase', on || performance.now() < chaseUntil); },
      bulbs: function () { return [].slice.call(box.querySelectorAll('.w-bulb')); },
    };
  }

  /* ── Рамка: ромбы → снежинки; Рождественская звезда ── */
  // Верхняя снежинка зовёт метель — тот же секрет, что слово «снег»: на
  // телефоне без клавиатуры иначе его не найти.
  function flakeGems(host) {
    [].forEach.call(host.querySelectorAll('.cbd-gem'), function (gem) {
      var top = gem.classList.contains('cbd-gem--top');
      var f = el('span', top ? 'w-flake-gem w-flake-gem--summons' : 'w-flake-gem');
      f.innerHTML = '<svg viewBox="-10 -10 20 20" aria-hidden="true"><circle r="7.4"/><path d="' + flakePath(0, 0, 7.6) + '"/></svg>';
      if (top) f.addEventListener('click', function () { blizzard(); reveal('blizzard'); });
      gem.appendChild(f);
    });
  }
  function xmasStar(art) {
    var s = el('span', 'w-xstar');
    s.setAttribute('aria-hidden', 'true');
    var rays = '';
    for (var i = 0; i < 8; i++) { var a = Math.PI / 4 * i - Math.PI / 2, L = i % 2 ? 16 : i === 4 ? 70 : 34; rays += 'M0,0L' + f1(Math.cos(a) * L) + ',' + f1(Math.sin(a) * L); }
    s.innerHTML = '<svg viewBox="-40 -40 80 80"><defs><radialGradient id="w-xs"><stop offset="0" stop-color="#fff8dc"/><stop offset=".25" stop-color="#ffe9a0" stop-opacity=".8"/><stop offset="1" stop-color="#ffd35a" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="w-xr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d0"/><stop offset="1" stop-color="#fff6d0" stop-opacity="0"/></linearGradient></defs>' +
      '<circle class="w-xstar-halo" r="30" fill="url(#w-xs)"/><path d="' + rays + '" stroke="#fff3c4" stroke-width="1.2" stroke-linecap="round" opacity=".85"/>' +
      '<path d="M0,-9L2.2,-2.2L9,0L2.2,2.2L0,9L-2.2,2.2L-9,0L-2.2,-2.2Z" fill="#fffbe8"/></svg>';
    s.hidden = true;
    art.appendChild(s);
    return s;
  }

  /* ── Шапка снега на кубике логотипа (viewBox кубика v2) ── */
  var CAP = '<svg class="w-snowcap" viewBox="59.896 54 80.208 92" aria-hidden="true"><defs><linearGradient id="w-capg" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#eef5ff"/><stop offset="1" stop-color="#c3d6ee"/></linearGradient></defs>' +
    '<path fill="url(#w-capg)" d="M60.6,78.4C59.6,75.6 62.6,74 65.4,73.2C67.6,70.6 71.4,70.2 74,68.4C76.4,65.6 80.6,65.2 83.4,63C86,60.2 89.6,59.6 92.4,57.8C94.8,54.6 98.6,52.2 102.2,53.4C105.4,53.8 107.6,56 110.4,57.4C113.6,58.6 116.6,60.2 119.2,62.2C122.6,63.2 125.6,65.4 128.6,67.4C131.8,68.6 135,70.4 137.6,73C140.2,74.4 140.6,77.4 139.2,78.6C137.4,79.8 134.8,78.6 132.6,77.4C129.6,75.8 126.6,74.4 123.4,72.4C120.2,70.4 116.4,68.8 112.6,66.8C109,64.8 104.6,63.8 100.2,64C95.8,64.2 91.6,66 87.8,68C84.2,70 80.4,71.6 76.8,73.6C73.6,75.4 70.2,76.6 67,78C64.8,79 61.8,80 60.6,78.4Z"/>' +
    '<path fill="#e4eefb" d="M62.6,78.8C62.4,81 62.9,83.4 63.6,84.6C64.2,83.2 64.5,80.8 64.4,78.6Z"/>' +
    '<path fill="#e4eefb" d="M136.6,78.4C136.9,80.6 136.6,82.6 136.1,83.6C135.4,82.4 135.1,80.4 135.2,78.6Z"/>' +
    '<path fill="#ffffff" opacity=".9" d="M93,59.6C95.6,57.6 98.6,56 101.6,56.4C99.4,57.2 96.6,58.6 94.4,60.4Z"/></svg>';
  function capLogo(img) {
    if (!img || img.parentNode.classList.contains('w-capwrap')) return;
    var wrap = el('span', 'w-capwrap');
    img.parentNode.insertBefore(wrap, img);
    wrap.appendChild(img);
    wrap.insertAdjacentHTML('beforeend', CAP);
    var busy = 0;
    wrap.addEventListener('pointerenter', function () {
      var t = performance.now();
      if (reduce || t < busy) return;
      busy = t + 2600;
      var r = wrap.getBoundingClientRect();
      shake(r.left + r.width * 0.12, r.top + r.height * 0.2, r.width * 0.76);
      wrap.classList.add('is-shaken');
      setTimeout(function () { wrap.classList.remove('is-shaken'); }, 1300);
    });
  }

  /* ── Подвал: сугроб и снеговик-волшебник ── */
  var JOKES = [
    'Мастер, снег — это труднопроходимая местность?',
    'Инициатива? Я снеговик, я хожу последним.',
    'Хиты: три кома. Сопротивление: холод. Уязвимость: весна.',
    'Кидаю Выживание: d20… морковка цела!',
    'Мой класс — волшебник. Школа — иллюзии холода.',
    'Ищу группу на новогодний ваншот. Огненных магов не брать.',
  ];
  function driftSvg() {
    var d = 'M0,34L0,18', x = 0, i = 0;
    while (x < 1000) { var nx = Math.min(1000, x + 70 + (i * 37) % 60), h = 8 + (i * 53) % 13; d += 'C' + f1(x + (nx - x) * 0.3) + ',' + (h - 4) + ' ' + f1(x + (nx - x) * 0.7) + ',' + (h - 4) + ' ' + nx + ',' + (10 + (i * 29) % 9); x = nx; i++; }
    d += 'L1000,34Z';
    return '<svg viewBox="0 0 1000 34" preserveAspectRatio="none"><defs><linearGradient id="w-dg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef4fc"/><stop offset=".55" stop-color="#d9e5f4"/><stop offset="1" stop-color="#b4c7df"/></linearGradient></defs>' +
      '<path d="' + d + '" fill="url(#w-dg)"/><path class="w-drift-top" d="' + d.replace(/L1000,34Z$/, '') + '"/></svg>';
  }
  // Полоса снега — отдельным блоком под подвалом, на всю ширину страницы:
  // внутри подвала снеговик налезал на его ссылки.
  function mountFooter(foot) {
    var snowman = foot.getAttribute('data-winter-snowman');
    if (!snowman) return;
    var floor = el('div', 'w-floor');
    if (innerWidth < 640) floor.classList.add('w-floor--phone');
    foot.parentNode.insertBefore(floor, foot.nextSibling);
    var drift = el('div', 'w-drift');
    drift.setAttribute('aria-hidden', 'true');
    drift.innerHTML = driftSvg();
    floor.appendChild(drift);
    var sm = el('button', 'w-snowman');
    sm.type = 'button';
    sm.setAttribute('aria-label', 'Снеговик-волшебник');
    sm.innerHTML = '<img alt="" draggable="false"><span class="w-orb"></span><span class="w-bubble" aria-live="polite"></span>';
    sm.querySelector('img').src = snowman;
    floor.appendChild(sm);
    var bubble = sm.querySelector('.w-bubble'), orb = sm.querySelector('.w-orb'), n = 0, hide = 0;
    function say(text) {
      bubble.textContent = text;
      bubble.classList.add('is-on');
      clearTimeout(hide);
      hide = setTimeout(function () { bubble.classList.remove('is-on'); }, 4200);
    }
    sm.addEventListener('click', function () {
      n++;
      sm.classList.remove('is-hop');
      requestAnimationFrame(function () { sm.classList.add('is-hop'); });
      if (n === 1) { say(countdown(now())); return; }
      if (n % 3 === 0) {
        sm.classList.remove('is-cast');
        requestAnimationFrame(function () { sm.classList.add('is-cast'); });
        var r = orb.getBoundingClientRect();
        stars(r.left + r.width / 2, r.top + r.height / 2, 34);
        if (n === 3) { say('Абракадабра! ' + greeting(now())); reveal('wizard'); return; }
      }
      say(JOKES[(n - 2) % JOKES.length]);
    });
  }

  /* ── Слово «снег» (и «cytu» — те же клавиши в латинской раскладке) ── */
  function keyboard() {
    var buf = '';
    addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || !e.key || e.key.length !== 1) return;
      var t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      buf = (buf + e.key.toLowerCase()).slice(-6);
      if (!stopped && /(снег|cytu|snow)$/.test(buf)) { buf = ''; blizzard(); reveal('blizzard'); }
    });
  }

  /* ── Финал лендинга: те же герои у костра, зимой ── */
  if (!inSeason(now())) return;
  STORE = 'rolebaza-winter-' + seasonYear(now()) + ':secrets';
  var swapped = [];
  [].forEach.call(document.querySelectorAll('img[data-winter-src]'), function (img) {
    swapped.push([img, img.getAttribute('src')]);
    img.src = img.getAttribute('data-winter-src');
  });

  /* ── Сборка ── */
  var bands = [], lastYear = null, refreshTimer = 0;
  // Вкладка, открытая с 14 января, к 15-му снимает зиму сама: слои, шапки,
  // сугроб, костёр — как было, без перезагрузки.
  function teardown() {
    stopped = true;
    clearInterval(refreshTimer);
    bands.forEach(function (b) { b.snow.stop(); b.host.removeAttribute('data-winter'); });
    [].forEach.call(document.querySelectorAll('.w-garland, .w-snow, .w-flake-gem, .w-xstar, .w-floor, .w-toast, .w-fx, .w-catch'), function (n) { n.remove(); });
    [].forEach.call(document.querySelectorAll('.w-capwrap'), function (w) {
      var img = w.querySelector('img');
      if (img) w.parentNode.insertBefore(img, w);
      w.remove();
    });
    swapped.forEach(function (s) { s[0].src = s[1]; });
  }
  function refresh() {
    var d = now(), y = msk(d).y;
    if (!inSeason(d)) { teardown(); return; }
    bands.forEach(function (b) {
      b.garland.setEve(isEve(d));
      b.snow.setFireworks(isFireworks(d));
      b.star.hidden = !isXmasStar(d);
    });
    if (lastYear !== null && y > lastYear && msk(d).m === 0) toast('С Новым годом!', 'Пусть кости катятся к двадцатке.');
    lastYear = y;
  }
  function mountBand(host) {
    var art = host.querySelector('.cbd-art');
    host.setAttribute('data-winter', '');
    var phone = host.hasAttribute('data-phone') || innerWidth < 640;
    var b = { host: host, snow: BandSnow(host, function () { reveal('globe'); }), garland: Garland(host, phone), star: art ? xmasStar(art) : el('span') };
    flakeGems(host);
    bands.push(b);
    // Локальный просмотр (tools/preview.mjs): проверке нужны снежинки на экране.
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) host.querySelector('.w-snow').winterFlakes = b.snow.flakes;
  }
  function mount() {
    [].forEach.call(document.querySelectorAll('section.contest-band'), mountBand);
    [].forEach.call(document.querySelectorAll('img.hero-logo, img.brand-logo'), capLogo);
    var foot = document.querySelector('footer.footer[data-winter-snowman]');
    if (foot) mountFooter(foot);
    keyboard();
    toastHost();
    refresh();
    refreshTimer = setInterval(refresh, 1000);
  }

  // Скрипт с defer идёт раньше js/contest-band.js (тот убирает полосу после
  // итогов) — полосу берём после всех скриптов страницы.
  document.addEventListener('DOMContentLoaded', mount);
})();
