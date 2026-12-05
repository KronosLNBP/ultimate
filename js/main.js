(function () {
  'use strict';
  var WA = '525591979701';
  function wa(text) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text || 'Hola, quiero información de Ultimate Academy y los campamentos.'); }
  document.querySelectorAll('[data-wa]').forEach(function (a) { a.href = wa(a.getAttribute('data-wa')); a.target = '_blank'; a.rel = 'noopener'; });

  var t = document.querySelector('.menu-toggle'), m = document.getElementById('menu');
  function close() { m.classList.remove('open'); t.setAttribute('aria-expanded', 'false'); t.setAttribute('aria-label', 'Abrir menú'); }
  t.addEventListener('click', function () { var o = !m.classList.contains('open'); m.classList.toggle('open', o); t.setAttribute('aria-expanded', String(o)); t.setAttribute('aria-label', o ? 'Cerrar menú' : 'Abrir menú'); });
  m.addEventListener('click', function (e) { if (e.target.tagName === 'A') close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  var y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();

  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.values article, .milestones article, .photo, .faq details, .form, .info-row div').forEach(function (el) { el.classList.add('reveal'); io.observe(el); });
  }

  var f = document.getElementById('form'), err = document.getElementById('form-error');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var n = f.nombre, ed = f.edad, bad = null;
    ed.value = ed.value.replace(/\D/g, '');
    [[n, n.value.trim().length >= 2], [ed, ed.value !== '']].forEach(function (p) { p[0].setAttribute('aria-invalid', p[1] ? 'false' : 'true'); if (!p[1] && !bad) bad = p[0]; });
    if (bad) { err.textContent = 'Escribe el nombre y la edad del jugador.'; err.hidden = false; bad.focus(); return; }
    err.hidden = true;
    var msg = ['Hola, me interesa: ' + f.interes.value, 'Jugador: ' + n.value.trim(), 'Edad: ' + ed.value + ' años', 'Nivel: ' + f.nivel.value];
    if (f.mensaje.value.trim()) msg.push('', f.mensaje.value.trim());
    window.open(wa(msg.join('\n')), '_blank', 'noopener');
  });
})();
