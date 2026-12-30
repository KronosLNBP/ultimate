// Rol de juegos de torneos (Winter Cup y siguientes).
// Público: lee torneos/<slug>.json (slug por ?t=, por defecto winter-cup).
// Organizador (?organizar): arma categorías, grupos y equipos, genera el rol todos contra todos,
// captura marcadores y descarga el archivo JSON para publicarlo. El borrador vive en localStorage.
(function () {
  'use strict';
  var WA = '525591979701';
  var qs = new URLSearchParams(location.search);
  var SLUG = (qs.get('t') || 'winter-cup').replace(/[^a-z0-9-]/gi, '');
  var ORGANIZAR = qs.has('organizar');
  var KEY = 'ultimate-torneo-' + SLUG;
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  var T = null, publicado = null, filtroCat = '', filtroDia = '';

  function $(s, el) { return (el || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fecha(d) { var x = new Date(d + 'T12:00:00'); if (isNaN(x)) return d; var t = DIAS[x.getDay()] + ' ' + x.getDate() + ' de ' + MESES[x.getMonth()]; return t.charAt(0).toUpperCase() + t.slice(1); }
  function rango(f) {
    if (!f || !f.length) return 'Por confirmar';
    var a = new Date(f[0] + 'T12:00:00'), b = new Date(f[f.length - 1] + 'T12:00:00');
    if (f.length === 1) return a.getDate() + ' de ' + MESES[a.getMonth()];
    return a.getMonth() === b.getMonth() ? a.getDate() + ' al ' + b.getDate() + ' de ' + MESES[a.getMonth()] : a.getDate() + ' de ' + MESES[a.getMonth()] + ' al ' + b.getDate() + ' de ' + MESES[b.getMonth()];
  }
  function guardar() { try { localStorage.setItem(KEY, JSON.stringify(T)); } catch (e) { /* sin almacenamiento */ } }
  function leerBorrador() { try { var s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function canchaNombre(c) { var n = (T.canchas || [])[(+c) - 1]; return n || ('Cancha ' + c); }
  function catNombre(id) { var c = (T.categorias || []).find(function (x) { return x.id === id; }); return c ? c.nombre : id; }

  // ---------- Pintar ----------
  function cabecera() {
    document.querySelectorAll('[data-t]').forEach(function (el) {
      var k = el.getAttribute('data-t');
      el.textContent = k === 'fechas' ? rango(T.fechas) : (T[k] || el.textContent);
    });
    document.title = T.nombre + ' ' + (T.edicion || '') + ' · Rol de juegos | The Ultimate Basketball Academy';
  }

  function filtros() {
    var sel = $('#f-cat'), v = sel.value;
    sel.innerHTML = '<option value="">Todas</option>' + (T.categorias || []).map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.nombre) + '</option>'; }).join('');
    sel.value = v;
    var dias = T.fechas || [];
    $('#f-dia').innerHTML = ['<button type="button" data-dia="" aria-pressed="' + (filtroDia === '') + '">Todos</button>'].concat(dias.map(function (d) {
      return '<button type="button" data-dia="' + d + '" aria-pressed="' + (filtroDia === d) + '">' + esc(fecha(d)) + '</button>';
    })).join('');
  }

  function juegosFiltrados() {
    return (T.juegos || []).filter(function (j) { return (!filtroCat || j.cat === filtroCat) && (!filtroDia || j.fecha === filtroDia); })
      .sort(function (a, b) { return (a.fecha + a.hora + a.cancha).localeCompare(b.fecha + b.hora + b.cancha); });
  }

  function rol() {
    var js = juegosFiltrados(), box = $('#rol-lista');
    if (!(T.juegos || []).length) {
      box.innerHTML = '<div class="t-vacio"><b>El rol se publica pronto.</b><p>Estamos cerrando inscripciones. Aquí verás los horarios, las canchas y los resultados de cada juego.</p></div>';
      return;
    }
    if (!js.length) { box.innerHTML = '<div class="t-vacio"><p>No hay juegos con estos filtros.</p></div>'; return; }
    var porDia = {};
    js.forEach(function (j) { (porDia[j.fecha] = porDia[j.fecha] || []).push(j); });
    box.innerHTML = Object.keys(porDia).sort().map(function (d) {
      return '<div class="t-dia"><h3>' + esc(fecha(d)) + '</h3><ol class="t-juegos">' + porDia[d].map(juego).join('') + '</ol></div>';
    }).join('');
  }

  function juego(j) {
    var jugado = j.pl !== '' && j.pl != null && j.pv !== '' && j.pv != null;
    var gL = jugado && +j.pl > +j.pv, gV = jugado && +j.pv > +j.pl;
    var marc = function (lado, v) {
      return ORGANIZAR
        ? '<input class="t-pts" type="number" min="0" max="250" inputmode="numeric" value="' + (v == null ? '' : esc(v)) + '" data-j="' + esc(j.id) + '" data-lado="' + lado + '" aria-label="Puntos de ' + esc(lado === 'pl' ? j.local : j.visita) + '">'
        : '<b class="t-pts">' + (jugado ? esc(v) : '–') + '</b>';
    };
    return '<li class="t-juego' + (jugado ? ' jugado' : '') + '">' +
      '<div class="t-hora"><b>' + esc(j.hora) + '</b><span>' + esc(canchaNombre(j.cancha)) + '</span></div>' +
      '<div class="t-cat"><span>' + esc(catNombre(j.cat)) + '</span><small>' + esc(j.fase || '') + '</small></div>' +
      '<div class="t-eq' + (gL ? ' gana' : '') + '"><span>' + esc(j.local) + '</span>' + marc('pl', j.pl) + '</div>' +
      '<div class="t-eq' + (gV ? ' gana' : '') + '"><span>' + esc(j.visita) + '</span>' + marc('pv', j.pv) + '</div>' +
      '</li>';
  }

  function tabla(cat, grupo) {
    var pts = T.puntos || { gana: 2, pierde: 1 }, filas = {};
    grupo.equipos.forEach(function (e) { filas[e] = { e: e, jj: 0, jg: 0, jp: 0, pf: 0, pc: 0, pts: 0 }; });
    (T.juegos || []).forEach(function (j) {
      if (j.cat !== cat.id || j.grupo !== grupo.nombre) return;
      if (j.pl === '' || j.pl == null || j.pv === '' || j.pv == null) return;
      var L = filas[j.local], V = filas[j.visita]; if (!L || !V) return;
      var a = +j.pl, b = +j.pv;
      L.jj++; V.jj++; L.pf += a; L.pc += b; V.pf += b; V.pc += a;
      if (a > b) { L.jg++; V.jp++; L.pts += pts.gana; V.pts += pts.pierde; } else if (b > a) { V.jg++; L.jp++; V.pts += pts.gana; L.pts += pts.pierde; }
    });
    return Object.values(filas).sort(function (x, y) { return y.pts - x.pts || (y.pf - y.pc) - (x.pf - x.pc) || y.pf - x.pf || x.e.localeCompare(y.e); });
  }

  function posiciones() {
    var box = $('#pos-lista');
    var cats = (T.categorias || []).filter(function (c) { return !filtroCat || c.id === filtroCat; });
    if (!cats.length) { box.innerHTML = '<div class="t-vacio t-vacio-osc"><p>Las posiciones aparecen en cuanto se publique el rol.</p></div>'; return; }
    box.innerHTML = cats.map(function (c) {
      return '<div class="t-poscat"><h3>' + esc(c.nombre) + '</h3><div class="t-tablas">' + c.grupos.map(function (g) {
        var f = tabla(c, g);
        return '<div class="t-tabla-box"><table class="t-tabla"><caption>' + esc(c.grupos.length > 1 ? 'Grupo ' + g.nombre : 'Tabla general') + '</caption>' +
          '<thead><tr><th scope="col">#</th><th scope="col">Equipo</th><th scope="col" title="Juegos jugados">JJ</th><th scope="col" title="Ganados">G</th><th scope="col" title="Perdidos">P</th><th scope="col" title="Diferencia de puntos">Dif</th><th scope="col" title="Puntos en la tabla">Pts</th></tr></thead><tbody>' +
          f.map(function (r, i) { var d = r.pf - r.pc; return '<tr><td>' + (i + 1) + '</td><th scope="row">' + esc(r.e) + '</th><td>' + r.jj + '</td><td>' + r.jg + '</td><td>' + r.jp + '</td><td>' + (d > 0 ? '+' : '') + d + '</td><td><b>' + r.pts + '</b></td></tr>'; }).join('') +
          '</tbody></table></div>';
      }).join('') + '</div></div>';
    }).join('');
  }

  function equipos() {
    var box = $('#eq-lista');
    var cats = (T.categorias || []).filter(function (c) { return !filtroCat || c.id === filtroCat; });
    if (!cats.length) { box.innerHTML = '<div class="t-vacio"><p>Inscripciones abiertas. Aquí aparecerán los equipos confirmados por categoría.</p></div>'; return; }
    box.innerHTML = '<div class="t-eqgrid">' + cats.map(function (c) {
      return '<div class="t-eqcat"><h3>' + esc(c.nombre) + '</h3>' + c.grupos.map(function (g) {
        return (c.grupos.length > 1 ? '<p class="t-grupo">Grupo ' + esc(g.nombre) + '</p>' : '') + '<ul>' + g.equipos.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>';
      }).join('') + '</div>';
    }).join('') + '</div>';
  }

  function todo() { cabecera(); filtros(); rol(); posiciones(); equipos(); }

  // ---------- Generar el rol ----------
  // Todos contra todos por grupo (método del círculo) y reparto en horarios y canchas,
  // procurando que ningún equipo juegue dos turnos seguidos.
  function rondas(eqs) {
    var e = eqs.slice(); if (e.length % 2) e.push(null);
    var n = e.length, out = [];
    for (var r = 0; r < n - 1; r++) {
      var ronda = [];
      for (var i = 0; i < n / 2; i++) { var a = e[i], b = e[n - 1 - i]; if (a && b) ronda.push(r % 2 ? [b, a] : [a, b]); }
      out.push(ronda);
      e.splice(1, 0, e.pop());
    }
    return out;
  }
  function minutos(h) { var p = String(h || '0:0').split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  function hhmm(m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }

  function generar(cfg) {
    var pend = [];
    cfg.categorias.forEach(function (c) {
      c.grupos.forEach(function (g) {
        rondas(g.equipos).forEach(function (r, ri) { r.forEach(function (p) { pend.push({ cat: c.id, grupo: g.nombre, fase: (c.grupos.length > 1 ? 'Grupo ' + g.nombre + ' · ' : '') + 'Jornada ' + (ri + 1), ronda: ri, local: p[0], visita: p[1] }); }); });
      });
    });
    pend.sort(function (a, b) { return a.ronda - b.ronda; });
    var slots = [], ini = minutos(cfg.inicio), fin = minutos(cfg.fin), dur = Math.max(20, +cfg.duracion || 60);
    cfg.fechas.forEach(function (d) { for (var m = ini; m <= fin; m += dur) slots.push({ fecha: d, hora: hhmm(m) }); });
    var juegos = [], previos = {}, n = 1, total = pend.length, porDia = {};
    var tope = Math.ceil(total / Math.max(1, cfg.fechas.length));
    slots.forEach(function (s, si) {
      var enTurno = {};
      // Reparte los juegos parejo entre los días; el último día recibe lo que falte.
      var esUltimo = s.fecha === cfg.fechas[cfg.fechas.length - 1];
      for (var c = 1; c <= cfg.canchas && pend.length && (esUltimo || (porDia[s.fecha] || 0) < tope); c++) {
        var idx = pend.findIndex(function (p) { return !enTurno[p.local] && !enTurno[p.visita] && previos[p.local] !== si - 1 && previos[p.visita] !== si - 1; });
        if (idx < 0) idx = pend.findIndex(function (p) { return !enTurno[p.local] && !enTurno[p.visita]; });
        if (idx < 0) break;
        var p = pend.splice(idx, 1)[0];
        enTurno[p.local] = enTurno[p.visita] = true; previos[p.local] = previos[p.visita] = si;
        porDia[s.fecha] = (porDia[s.fecha] || 0) + 1;
        juegos.push({ id: 'J' + (n++), cat: p.cat, grupo: p.grupo, fase: p.fase, fecha: s.fecha, hora: s.hora, cancha: String(c), local: p.local, visita: p.visita, pl: '', pv: '' });
      }
    });
    return { juegos: juegos, sinLugar: pend.length };
  }

  // ---------- Panel del organizador ----------
  function catBloque(c) {
    var div = document.createElement('div');
    div.className = 't-catform';
    div.innerHTML = '<div class="t-grid3"><label>Categoría<input name="cat-nombre" placeholder="Ej. Varonil libre" value="' + esc(c ? c.nombre : '') + '"></label>' +
      '<label>Grupos<input name="cat-grupos" type="number" min="1" max="8" value="' + (c ? c.grupos.length : 1) + '"></label>' +
      '<button type="button" class="btn btn-line-dark btn-sm t-quitar">Quitar categoría</button></div>' +
      '<label>Equipos (uno por renglón)<textarea name="cat-equipos" rows="5" placeholder="Equipo 1&#10;Equipo 2&#10;Equipo 3">' + esc(c ? c.grupos.reduce(function (a, g) { return a.concat(g.equipos); }, []).join('\n') : '') + '</textarea></label>';
    div.querySelector('.t-quitar').addEventListener('click', function () { div.remove(); });
    return div;
  }

  function leerForm() {
    var f = $('#org-form');
    var cats = [].map.call(document.querySelectorAll('.t-catform'), function (b, i) {
      var nombre = b.querySelector('[name=cat-nombre]').value.trim() || ('Categoría ' + (i + 1));
      var eqs = b.querySelector('[name=cat-equipos]').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
      eqs = eqs.filter(function (e, k) { return eqs.indexOf(e) === k; });
      var ng = Math.max(1, Math.min(8, +b.querySelector('[name=cat-grupos]').value || 1));
      ng = Math.min(ng, Math.max(1, Math.floor(eqs.length / 2)));
      var grupos = []; for (var g = 0; g < ng; g++) grupos.push({ nombre: String.fromCharCode(65 + g), equipos: [] });
      eqs.forEach(function (e, k) { var fila = Math.floor(k / ng), col = fila % 2 ? ng - 1 - (k % ng) : k % ng; grupos[col].equipos.push(e); });
      return { id: nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || ('cat-' + (i + 1)), nombre: nombre, grupos: grupos };
    }).filter(function (c) { return c.grupos.some(function (g) { return g.equipos.length; }); });
    var fechas = f.fechas.value.split(/[,\s]+/).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); });
    var nombres = f.nombresCanchas.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    return { sede: f.sede.value.trim(), nombres: nombres, canchas: nombres.length || Math.max(1, +f.canchas.value || 1), duracion: +f.duracion.value || 60, inicio: f.inicio.value || '09:00', fin: f.fin.value || '20:00', fechas: fechas.length ? fechas : T.fechas, categorias: cats };
  }

  function estado(msg) { var el = $('#org-estado'); el.textContent = msg; }

  function textoWhatsApp() {
    var lineas = ['*' + T.nombre + ' ' + (T.edicion || '') + ' · Rol de juegos*', T.modalidad + ' · ' + rango(T.fechas) + (T.sede && T.sede !== 'Por confirmar' ? ' · ' + T.sede : ''), ''];
    var porDia = {};
    (T.juegos || []).slice().sort(function (a, b) { return (a.fecha + a.hora + a.cancha).localeCompare(b.fecha + b.hora + b.cancha); }).forEach(function (j) { (porDia[j.fecha] = porDia[j.fecha] || []).push(j); });
    Object.keys(porDia).forEach(function (d) {
      lineas.push('*' + fecha(d).replace(/^./, function (c) { return c.toUpperCase(); }) + '*');
      porDia[d].forEach(function (j) { lineas.push(j.hora + ' · ' + canchaNombre(j.cancha) + ' · ' + catNombre(j.cat) + ': ' + j.local + (j.pl !== '' ? ' ' + j.pl + '-' + j.pv + ' ' : ' vs ') + j.visita); });
      lineas.push('');
    });
    lineas.push(location.origin + location.pathname + (SLUG !== 'winter-cup' ? '?t=' + SLUG : ''));
    return lineas.join('\n');
  }

  function iniciarPanel() {
    var panel = $('#organizar'); panel.hidden = false;
    var f = $('#org-form');
    f.sede.value = T.sede && T.sede !== 'Por confirmar' ? T.sede : '';
    f.fechas.value = (T.fechas || []).join(', ');
    f.nombresCanchas.value = (T.canchas || []).join(', ');
    if (T.config) { f.canchas.value = T.config.canchas; f.duracion.value = T.config.duracion; f.inicio.value = T.config.inicio; f.fin.value = T.config.fin; }
    var box = $('#org-cats');
    (T.categorias && T.categorias.length ? T.categorias : (T.categoriasBase || []).length ? T.categoriasBase.map(function (n) { return { nombre: n, grupos: [{ equipos: [] }] }; }) : [null]).forEach(function (c) { box.appendChild(catBloque(c)); });
    $('#org-add-cat').addEventListener('click', function () { box.appendChild(catBloque(null)).querySelector('input').focus(); });

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var cfg = leerForm();
      if (!cfg.categorias.length) { estado('Escribe al menos una categoría con dos equipos o más.'); return; }
      if ((T.juegos || []).some(function (j) { return j.pl !== ''; }) && !confirm('Ya hay marcadores capturados. Generar el rol de nuevo los borra. ¿Continuar?')) return;
      var r = generar(cfg);
      T.sede = cfg.sede || 'Por confirmar'; T.canchas = cfg.nombres; T.fechas = cfg.fechas; T.categorias = cfg.categorias; T.juegos = r.juegos;
      T.config = { canchas: cfg.canchas, duracion: cfg.duracion, inicio: cfg.inicio, fin: cfg.fin };
      guardar(); todo();
      estado(r.juegos.length + ' juegos en el rol.' + (r.sinLugar ? ' Faltaron ' + r.sinLugar + ' juegos sin horario: agrega canchas, días o amplía el horario.' : ' Revísalo arriba y descarga el archivo para publicarlo.'));
      location.hash = 'rol';
    });

    document.addEventListener('change', function (e) {
      var inp = e.target.closest('.t-pts[data-j]'); if (!inp) return;
      var j = T.juegos.find(function (x) { return x.id === inp.dataset.j; }); if (!j) return;
      j[inp.dataset.lado] = inp.value === '' ? '' : String(Math.max(0, Math.round(+inp.value)));
      guardar(); posiciones();
      var li = inp.closest('.t-juego'); var jugado = j.pl !== '' && j.pv !== '';
      li.classList.toggle('jugado', jugado);
      var eqs = li.querySelectorAll('.t-eq'); eqs[0].classList.toggle('gana', jugado && +j.pl > +j.pv); eqs[1].classList.toggle('gana', jugado && +j.pv > +j.pl);
      estado('Marcador guardado en este navegador. Descarga el archivo para publicarlo.');
    });

    $('#org-descargar').addEventListener('click', function () {
      var limpio = JSON.parse(JSON.stringify(T));
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(limpio, null, 2)], { type: 'application/json' }));
      a.download = SLUG + '.json'; document.body.appendChild(a); a.click(); a.remove();
      estado('Archivo ' + SLUG + '.json descargado. Mándalo para subirlo al sitio y que todos vean el rol.');
    });
    $('#org-copiar').addEventListener('click', function () {
      var txt = textoWhatsApp();
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { estado('Rol copiado. Pégalo en WhatsApp.'); }, function () { prompt('Copia el rol:', txt); });
    });
    $('#org-abrir').addEventListener('change', function (e) {
      var file = e.target.files[0]; if (!file) return;
      file.text().then(function (s) { T = JSON.parse(s); guardar(); location.reload(); }).catch(function () { estado('Ese archivo no es un rol válido.'); });
    });
    $('#org-borrar').addEventListener('click', function () {
      if (!confirm('¿Borrar el borrador de este navegador y volver al rol publicado?')) return;
      try { localStorage.removeItem(KEY); } catch (e) { /* nada */ }
      location.reload();
    });
  }

  // ---------- Eventos públicos ----------
  document.addEventListener('change', function (e) { if (e.target.id === 'f-cat') { filtroCat = e.target.value; rol(); posiciones(); equipos(); } });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-dia]'); if (!b) return;
    filtroDia = b.getAttribute('data-dia'); filtros(); rol();
  });
  document.querySelectorAll('[data-wa]').forEach(function (a) { a.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(a.getAttribute('data-wa') || 'Hola, quiero información de la Winter Cup.'); a.target = '_blank'; a.rel = 'noopener'; });

  fetch('torneos/' + SLUG + '.json', { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) { publicado = d; })
    .catch(function () { publicado = { nombre: 'Torneo', fechas: [], categorias: [], juegos: [] }; })
    .then(function () {
      var borrador = ORGANIZAR ? leerBorrador() : null;
      T = borrador || publicado;
      todo();
      if (ORGANIZAR) iniciarPanel();
    });
})();
