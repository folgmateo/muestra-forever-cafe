/* For Ever Café · efectos de scroll (JS vanilla, sin librerías).
   Solo se mueve transform y opacity. Con prefers-reduced-motion no se activa nada de esto. */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine = window.matchMedia('(pointer: fine)');
  var mobile = window.matchMedia('(max-width: 600px)');

  // 0) Destaca el día actual en Guatemala (no depende de la zona horaria del visitante)
  var dayName = new Date().toLocaleDateString('en-US', { timeZone: 'America/Guatemala', weekday: 'short' });
  var todayIndex = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[dayName];
  document.querySelectorAll('.hours-list li').forEach(function (li) {
    if (li.getAttribute('data-days').split(',').indexOf(String(todayIndex)) !== -1) li.classList.add('is-today');
  });

  // 1) Reveal al hacer scroll
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce.matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  if (reduce.matches) return; // movimiento reducido: contenido visible y estático

  // 2) Pausa cuando la pestaña no está visible (el CSS pausa las animaciones)
  document.addEventListener('visibilitychange', function () {
    document.body.classList.toggle('is-hidden', document.hidden);
  });

  // 3) Parallax con capas + inclinación del hero (un solo listener passive + rAF)
  var parallax = Array.prototype.slice.call(document.querySelectorAll('[data-speed]'));
  var heroPhoto = document.querySelector('.hero-photo');
  var ring = document.getElementById('ring');
  var stage = document.getElementById('ring-stage');
  var menu = document.getElementById('productos');
  var cards = ring ? ring.querySelectorAll('.ring-card') : [];
  var pointerX = 0, pointerY = 0;
  var dragOffset = 0; // grados sumados por arrastre o botones
  var ticking = false;
  var visibleMenu = true;

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  // Anillo: radio según el ancho de la tarjeta para que no se corte en 320-360px
  function layoutRing() {
    if (!ring || !cards.length) return;
    var w = cards[0].offsetWidth;
    var n = cards.length;
    var r = (w / 2) / Math.tan(Math.PI / n) + 16;
    ring.style.setProperty('--r', r + 'px');
    ring.style.setProperty('--paso', (360 / n) + 'deg');
  }

  function update() {
    ticking = false;
    var vh = window.innerHeight;
    var speedMul = mobile.matches ? 0.6 : 1; // en móvil, menos intensidad

    parallax.forEach(function (el) {
      var box = el.getBoundingClientRect();
      if (box.bottom < -300 || box.top > vh + 300) return; // fuera de pantalla: no se mueve
      var speed = parseFloat(el.getAttribute('data-speed')) || 0;
      var center = box.top + box.height / 2 - vh / 2;
      var y = (-center * speed * speedMul).toFixed(1);
      el.style.transform = 'translate3d(0,' + y + 'px,0)';
    });

    if (heroPhoto) {
      var prog = clamp(window.scrollY / vh, 0, 1);
      var tiltX = (prog * 8 * speedMul) + pointerY * 6;
      var tiltY = pointerX * -8;
      heroPhoto.style.transform = 'rotateX(' + tiltX.toFixed(2) + 'deg) rotateY(' + tiltY.toFixed(2) + 'deg)';
    }

    if (ring && menu && visibleMenu) {
      var rect = menu.getBoundingClientRect();
      var total = menu.offsetHeight - vh;
      var p = total > 0 ? clamp(-rect.top / total, 0, 1) : 0;
      ring.style.setProperty('--rot', (p * 360 + dragOffset).toFixed(2) + 'deg');
    }
  }

  function requestUpdate() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', function () { layoutRing(); requestUpdate(); });

  // Visibilidad del bloque del anillo (no recalcular si no se ve)
  if ('IntersectionObserver' in window && menu) {
    new IntersectionObserver(function (entries) {
      visibleMenu = entries[0].isIntersecting;
    }).observe(menu);
  }

  // Inclinación con el puntero en escritorio
  if (fine.matches && heroPhoto) {
    var hero = document.querySelector('.hero');
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      pointerX = ((e.clientX - r.left) / r.width) - 0.5;
      pointerY = ((e.clientY - r.top) / r.height) - 0.5;
      requestUpdate();
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { pointerX = 0; pointerY = 0; requestUpdate(); });
  }

  // 4) Carrusel: botones, arrastre horizontal (con touch-action: pan-y el scroll vertical sigue libre)
  var step = function () { return 360 / (cards.length || 1); };
  var prev = document.getElementById('ring-prev');
  var next = document.getElementById('ring-next');
  if (prev) prev.addEventListener('click', function () { dragOffset += step(); requestUpdate(); });
  if (next) next.addEventListener('click', function () { dragOffset -= step(); requestUpdate(); });

  if (stage) {
    var startX = null, lastX = 0;
    stage.addEventListener('pointerdown', function (e) {
      startX = e.clientX; lastX = e.clientX;
      stage.classList.add('is-dragging');
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', function (e) {
      if (startX === null) return;
      dragOffset += (e.clientX - lastX) * 0.4;
      lastX = e.clientX;
      requestUpdate();
    });
    var endDrag = function () { startX = null; stage.classList.remove('is-dragging'); };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
  }

  layoutRing();
  requestUpdate();
})();
