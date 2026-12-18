/* HAFTEN — Biblioteca de documentos Belimo (/catalogos)
   Los PDF no se alojan en Haften: el índice (assets/data/belimo-docs.json) solo
   guarda título y ruta. "Ver" abre el PDF original de belimo.com en otra pestaña;
   "Descargar" lo baja a través de /docs/belimo/… (reescritura en vercel.json),
   para que el navegador lo guarde con su nombre en vez de solo abrirlo.
   Para regenerar el índice: python3 tools/belimo_docs.py crawl */
(function () {
  'use strict';
  var sec = document.getElementById('belimoDocs');
  if (!sec) return;

  var norm = function (s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var TYPE = {
    ficha: 'Ficha técnica', ensamble: 'Ficha de ensamble', submittal: 'Submittal', instalacion: 'Instrucciones de instalación',
    manual: 'Manual', diagrama: 'Diagrama de cableado', especificacion: 'Especificación', catalogo: 'Catálogo',
    folleto: 'Folleto', certificado: 'Certificado', oem: 'Documento OEM', documentacion: 'Documentación técnica',
    apoyo: 'Material de apoyo', documento: 'Documento'
  };
  var LANG = { 'en-us': 'Inglés (EE. UU.)', 'es-mx': 'Español (México)', 'es-es': 'Español', 'en-gb': 'Inglés', 'en': 'Inglés', 'es': 'Español' };
  var FLAG = { 'en-us': 'EN', 'en-gb': 'EN', 'es-mx': 'ES', 'es-es': 'ES' };
  var PAGE = 24;

  var list = document.getElementById('bdList');
  var more = document.getElementById('bdMore');
  var countEl = document.getElementById('bdCount');
  var totalEls = document.querySelectorAll('[data-bd-total]');
  var hint = document.getElementById('bdHint');

  var DOCS = null, BASE = '', loading = null;
  var hits = [], shown = 0, lastQ = null;

  function load() {
    if (loading) return loading;
    loading = fetch('/assets/data/belimo-docs.json', { cache: 'force-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        BASE = j.base;
        DOCS = j.d.map(function (d) {
          return { t: d[0], p: d[1], ty: d[2], l: d[3], h: norm(d[0] + ' ' + decodeURIComponent(d[1]).replace(/[_/]/g, ' ') + ' ' + (TYPE[d[2]] || '') + ' ' + d[2] + ' ' + (LANG[d[3]] || '')) };
        });
        var n = DOCS.length.toLocaleString('es-MX');
        totalEls.forEach(function (el) { el.textContent = n; });
        document.dispatchEvent(new CustomEvent('belimo-docs:ready'));
      })
      .catch(function () { DOCS = []; });
    return loading;
  }

  function mark(text, words) {
    var out = esc(text);
    if (!words.length) return out;
    var n = norm(text), spans = [];
    words.forEach(function (w) { var i = 0, k; while (w && (k = n.indexOf(w, i)) >= 0) { spans.push([k, k + w.length]); i = k + w.length; } });
    if (!spans.length) return out;
    spans.sort(function (a, b) { return a[0] - b[0]; });
    var res = '', i = 0;
    spans.forEach(function (s) { if (s[0] < i) return; res += esc(text.slice(i, s[0])) + '<mark>' + esc(text.slice(s[0], s[1])) + '</mark>'; i = s[1]; });
    return res + esc(text.slice(i));
  }

  function row(d, words) {
    var url = BASE + d.p;
    var dl = '/docs/belimo/' + d.p;
    var file = decodeURIComponent(d.p.split('/').pop());
    var meta = (TYPE[d.ty] || 'Documento') + (LANG[d.l] ? ' · ' + LANG[d.l] : '');
    return '<li class="bd-item">' +
      '<span class="bd-ico" aria-hidden="true">PDF' + (FLAG[d.l] ? '<b>' + FLAG[d.l] + '</b>' : '') + '</span>' +
      '<span class="bd-txt"><span class="bd-name">' + mark(d.t, words) + '</span>' +
      '<span class="bd-meta">' + esc(meta) + '</span><span class="bd-file" title="' + esc(file) + '">' + mark(file, words) + '</span></span>' +
      '<span class="bd-acts">' +
      '<a class="bd-btn" href="' + esc(url) + '" target="_blank" rel="noopener" aria-label="Ver ' + esc(d.t) + ' en otra pestaña"><i class="fa-solid fa-eye" aria-hidden="true"></i><span>Ver</span></a>' +
      '<a class="bd-btn is-pri" href="' + esc(dl) + '" download="' + esc(file) + '" aria-label="Descargar ' + esc(d.t) + '"><i class="fa-solid fa-download" aria-hidden="true"></i><span>Descargar</span></a>' +
      '</span></li>';
  }

  function paint(words) {
    var end = Math.min(hits.length, shown + PAGE);
    var html = '';
    for (var i = shown; i < end; i++) html += row(hits[i], words);
    list.insertAdjacentHTML('beforeend', html);
    shown = end;
    var left = hits.length - shown;
    more.hidden = left <= 0;
    more.querySelector('span').textContent = 'Mostrar ' + Math.min(left, PAGE) + ' más · quedan ' + left.toLocaleString('es-MX');
  }

  var curWords = [];
  /* Devuelve cuántos documentos coinciden (para el contador de la página). */
  function filter(rawQ, cat) {
    var q = norm(rawQ || '').trim();
    var visibleCat = cat === 'all' || cat === 'fichas';
    if (!DOCS) {
      if (q) load();
      sec.hidden = !(visibleCat && !q);
      return 0;
    }
    var words = q.split(/\s+/).filter(Boolean);
    var brand = words.some(function (w) { return 'belimo'.indexOf(w) === 0 && w.length >= 3; });
    words = words.filter(function (w) { return !('belimo'.indexOf(w) === 0 && w.length >= 3); });
    var key = q + '|' + brand;
    if (key !== lastQ) {
      lastQ = key;
      hits = !q ? [] : !words.length ? (brand ? DOCS : []) : DOCS.filter(function (d) {
        for (var i = 0; i < words.length; i++) if (d.h.indexOf(words[i]) < 0) return false;
        return true;
      });
      // los que empiezan con el término van primero
      if (words.length) {
        var w0 = words[0];
        hits = hits.slice().sort(function (a, b) { return (norm(b.t).indexOf(w0) === 0) - (norm(a.t).indexOf(w0) === 0); });
      }
      list.innerHTML = ''; shown = 0; curWords = words;
      if (hits.length) paint(words); else more.hidden = true;
    }
    var showList = visibleCat && hits.length > 0;
    sec.hidden = !(visibleCat && (!q || showList));
    sec.classList.toggle('has-hits', showList);
    hint.hidden = showList;
    countEl.textContent = hits.length.toLocaleString('es-MX');
    return visibleCat ? hits.length : 0;
  }

  more.addEventListener('click', function () { paint(curWords); });
  sec.addEventListener('click', function (e) {
    var b = e.target.closest('[data-bd-q]');
    if (!b) return;
    var input = document.getElementById('searchInput');
    input.value = b.dataset.bdQ;
    input.dispatchEvent(new Event('input'));
    input.focus();
  });

  // el índice se descarga cuando hace falta: al enfocar el buscador o si llega ?q=
  var si = document.getElementById('searchInput');
  if (si) si.addEventListener('focus', load, { once: true });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { load(); io.disconnect(); } }, { rootMargin: '400px' });
    io.observe(sec);
  } else load();

  // llegada desde el buscador del sitio (/catalogos?q=…#belimo): ir a los resultados cuando estén listos
  if (location.hash === '#belimo') {
    document.addEventListener('belimo-docs:ready', function () {
      setTimeout(function () { if (!sec.hidden) sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
    }, { once: true });
  }

  window.BelimoDocs = { filter: filter, load: load, hits: function () { return DOCS ? hits.length : 0; } };
})();
