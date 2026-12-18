/* HAFTEN — Bibliotecas técnicas por marca (/catalogos)
   Los PDF no se alojan en Haften. assets/data/docs/index.json lista las marcas y
   assets/data/docs/<marca>.json guarda título + ruta de cada documento.
   "Ver" abre el PDF del fabricante en otra pestaña; "Descargar" apunta al mismo
   PDF con el atributo download (los fabricantes bloquean servidores intermedios).
   Para agregar o actualizar una marca: python3 tools/bibliotecas.py importar <marca> <archivo.csv> */
(function () {
  'use strict';
  var root = document.getElementById('biblioteca');
  if (!root || !window.HFuzzy) return;
  var F = window.HFuzzy, norm = F.norm;
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { return Number(n).toLocaleString('es-MX'); };
  var TYPE = {
    ficha: 'Ficha técnica', ensamble: 'Ficha de ensamble', submittal: 'Submittal', instalacion: 'Instrucciones de instalación',
    manual: 'Manual', diagrama: 'Diagrama de cableado', especificacion: 'Especificación', catalogo: 'Catálogo',
    folleto: 'Folleto', certificado: 'Certificado', software: 'Software', guia: 'Guía', oem: 'Documento OEM',
    documentacion: 'Documentación técnica', apoyo: 'Material de apoyo', documento: 'Documento'
  };
  var LANG = { es: 'Español', en: 'Inglés', fr: 'Francés', de: 'Alemán', pt: 'Portugués', it: 'Italiano', 'es-mx': 'Español (México)', 'en-us': 'Inglés (EE. UU.)', 'en-gb': 'Inglés (R. U.)', 'es-es': 'Español (España)' };
  var langName = function (l) { return LANG[l] || LANG[(l || '').slice(0, 2)] || ''; };
  var PAGE = 24;

  var INDEX = null, BRANDS = [], loadingIdx = null, loadingAll = null, ready = false;
  var groups = [], lastKey = null, totalHits = 0;

  /* ── carga ── */
  function loadIndex() {
    return loadingIdx || (loadingIdx = fetch('/assets/data/docs/index.json', { cache: 'no-cache' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        INDEX = j;
        BRANDS = j.marcas.map(function (m) { return { id: m.id, name: m.nombre, logo: m.logo, site: m.sitio, n: m.n, keys: F.tokens(m.nombre + ' ' + m.id), docs: null }; });
        paintTeaser();
        document.dispatchEvent(new CustomEvent('biblioteca:ready'));
      }).catch(function () { INDEX = { marcas: [], total: 0 }; }));
  }
  function loadAll() {
    return loadingAll || (loadingAll = loadIndex().then(function () {
      return Promise.all(BRANDS.map(function (b) {
        return fetch('/assets/data/docs/' + b.id + '.json').then(function (r) { return r.json(); }).then(function (j) {
          b.base = j.base;
          b.docs = j.d.map(function (d) {
            var file = decodeURIComponent(d[1].split('/').pop());
            return { t: d[0], p: d[1], ty: d[2], l: d[3], m: d[4] || '', file: file, h: norm([d[0], decodeURIComponent(d[1]).replace(/[_/]/g, ' '), TYPE[d[2]] || '', d[2], langName(d[3]), d[3], d[4] || '', b.name].join(' ')) };
          });
          // el buscador de la página aprende las palabras de los documentos (para corregir errores)
          if (window.HCatVocab) b.docs.forEach(function (d) { window.HCatVocab.add(d.t + ' ' + d.m, 1); });
        }).catch(function () { b.docs = []; });
      }));
    }).then(function () {
      ready = true;
      if (window.HCatVocab) BRANDS.forEach(function (b) { window.HCatVocab.add(b.name, 50); });
      document.dispatchEvent(new CustomEvent('biblioteca:ready'));
    }));
  }

  /* ── pintado ── */
  function mark(text, words) {
    if (!words.length) return esc(text);
    var n = norm(text), spans = [];
    words.forEach(function (w) { var i = 0, k; while (w && (k = n.indexOf(w, i)) >= 0) { spans.push([k, k + w.length]); i = k + w.length; } });
    if (!spans.length) return esc(text);
    spans.sort(function (a, b) { return a[0] - b[0]; });
    var res = '', i = 0;
    spans.forEach(function (s) { if (s[0] < i) return; res += esc(text.slice(i, s[0])) + '<mark>' + esc(text.slice(s[0], s[1])) + '</mark>'; i = s[1]; });
    return res + esc(text.slice(i));
  }
  function flag(l) { var s = (l || '').slice(0, 2).toUpperCase(); return s ? '<b>' + s + '</b>' : ''; }
  function row(b, d, words) {
    var url = b.base + d.p;
    var meta = (TYPE[d.ty] || 'Documento') + (langName(d.l) ? ' · ' + langName(d.l) : '');
    return '<li class="bd-item">' +
      '<span class="bd-ico" aria-hidden="true">PDF' + flag(d.l) + '</span>' +
      '<span class="bd-txt"><span class="bd-name">' + mark(d.t, words) + '</span>' +
      '<span class="bd-meta">' + esc(meta) + '</span><span class="bd-file" title="' + esc(d.file) + '">' + mark(d.file, words) + '</span></span>' +
      '<span class="bd-acts">' +
      '<a class="bd-btn" href="' + esc(url) + '" target="_blank" rel="noopener" aria-label="Ver ' + esc(d.t) + ' en otra pestaña"><i class="fa-solid fa-eye" aria-hidden="true"></i><span>Ver</span></a>' +
      '<a class="bd-btn is-pri" href="' + esc(url) + '" download="' + esc(d.file) + '" target="_blank" rel="noopener" aria-label="Descargar ' + esc(d.t) + '"><i class="fa-solid fa-download" aria-hidden="true"></i><span>Descargar</span></a>' +
      '</span></li>';
  }
  function logo(b, cls) {
    return b.logo ? '<img class="' + cls + '" src="assets/logos/' + esc(b.logo) + '" alt="' + esc(b.name) + '" loading="lazy">' : '<span class="' + cls + ' is-txt">' + esc(b.name) + '</span>';
  }

  var teaser = document.createElement('div');
  teaser.className = 'bd-box bd-teaser';
  var results = document.createElement('div');
  results.className = 'bd-results';
  root.appendChild(teaser); root.appendChild(results);

  function paintTeaser() {
    var one = BRANDS.length === 1 ? BRANDS[0] : null;
    teaser.innerHTML =
      '<div class="bd-head">' + (one ? logo(one, 'bd-logo') : '<span class="bd-logo is-ico"><i class="fa-solid fa-folder-open" aria-hidden="true"></i></span>') +
      '<div class="bd-head-txt"><div class="cx-eyebrow"><i class="fa-solid fa-folder-open" aria-hidden="true"></i> Biblioteca técnica' + (one ? ' ' + esc(one.name) : '') + '</div>' +
      '<h2 class="bd-title"><span class="bd-total">' + fmt(INDEX.total) + '</span> documentos oficiales ' + (one ? esc(one.name) : 'de nuestras marcas') + '</h2>' +
      '<p class="bd-sub">Fichas técnicas, submittals, manuales e instrucciones de instalación, directo del fabricante. Escribe un modelo, un tipo de documento o el nombre de la marca — aunque lo escribas con algún error.</p></div></div>' +
      (one ? '' : '<div class="bd-brands">' + BRANDS.map(function (b) {
        return '<button type="button" class="bd-brand" data-bd-q="' + esc(b.name) + '">' + logo(b, 'bd-brand-logo') + '<span>Biblioteca ' + esc(b.name) + '<small>' + fmt(b.n) + ' documentos</small></span></button>';
      }).join('') + '</div>') +
      '<div class="bd-hint"><span>Prueba:</span>' +
      (one ? '<button type="button" class="bd-chip" data-bd-q="' + esc(one.name.toLowerCase()) + '">Todo ' + esc(one.name) + '</button>' : '') +
      '<button type="button" class="bd-chip" data-bd-q="submittal">Submittals</button>' +
      '<button type="button" class="bd-chip" data-bd-q="valvula mariposa">Válvula mariposa</button>' +
      '<button type="button" class="bd-chip" data-bd-q="instalacion">Instalación</button>' +
      '<button type="button" class="bd-chip" data-bd-q="español">En español</button>' +
      '<button type="button" class="bd-chip" data-bd-q="beilmo lmb24">“beilmo lmb24”</button></div>' +
      '<p class="bd-foot"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> Los documentos se abren desde el servidor oficial de cada fabricante, siempre en su versión más reciente.</p>';
  }

  function paintGroup(g) {
    var end = Math.min(g.hits.length, g.shown + PAGE), html = '';
    for (var i = g.shown; i < end; i++) html += row(g.b, g.hits[i], g.words);
    g.list.insertAdjacentHTML('beforeend', html);
    g.shown = end;
    var left = g.hits.length - g.shown;
    g.more.hidden = left <= 0;
    g.more.querySelector('span').textContent = 'Mostrar ' + Math.min(left, PAGE) + ' más · quedan ' + fmt(left);
  }

  function search(q) {
    var words = q.split(/\s+/).filter(Boolean);
    // palabras que nombran una marca ("belimo", "dwyer"…) filtran por marca
    var only = [];
    words = words.filter(function (w) {
      if (w.length < 3) return true;
      var hit = BRANDS.filter(function (b) { return b.keys.some(function (k) { return k.indexOf(w) === 0; }); });
      if (hit.length) { only = only.concat(hit); return false; }
      return true;
    });
    var out = [];
    BRANDS.forEach(function (b) {
      if (only.length && only.indexOf(b) < 0) return;
      if (!words.length && !only.length) return;
      var hits = !words.length ? b.docs.slice() : b.docs.filter(function (d) { return F.matchAll(d.h, words.join(' ')); });
      if (words.length) {
        var w0 = words[0];
        hits.sort(function (x, y) { return (norm(y.t).indexOf(w0) === 0) - (norm(x.t).indexOf(w0) === 0); });
      }
      if (hits.length) out.push({ b: b, hits: hits, words: words });
    });
    return out.sort(function (a, b) { return b.hits.length - a.hits.length; });
  }

  /* Filtra con la consulta (ya corregida). Devuelve cuántos documentos se muestran. */
  function filter(q, cat) {
    q = norm(q || '').trim();
    var visible = cat === 'all' || cat === 'fichas';
    if (!INDEX) { loadIndex(); }
    if (q && !ready) loadAll();
    teaser.hidden = !(visible && !q && INDEX && INDEX.total);
    var key = ready + '|' + q;
    if (key !== lastKey) {
      lastKey = key;
      groups = ready && q ? search(q) : [];
      totalHits = groups.reduce(function (n, g) { return n + g.hits.length; }, 0);
      results.innerHTML = '';
      groups.forEach(function (g) {
        var box = document.createElement('section');
        box.className = 'bd-box has-hits';
        box.id = 'biblioteca-' + g.b.id;
        box.innerHTML =
          '<div class="bd-head">' + logo(g.b, 'bd-logo') +
          '<div class="bd-head-txt"><div class="cx-eyebrow"><i class="fa-solid fa-folder-open" aria-hidden="true"></i> Biblioteca técnica ' + esc(g.b.name) + '</div>' +
          '<h2 class="bd-title">Documentos oficiales <span>' + esc(g.b.name) + '</span></h2>' +
          '<p class="bd-sub">' + fmt(g.b.n) + ' documentos en la biblioteca · PDF en ' + esc(g.b.site || 'el sitio del fabricante') + '</p></div>' +
          '<div class="bd-n"><b>' + fmt(g.hits.length) + '</b><span>resultado' + (g.hits.length === 1 ? '' : 's') + '</span></div></div>' +
          '<ul class="bd-list"></ul><button type="button" class="bd-more" hidden><i class="fa-solid fa-chevron-down" aria-hidden="true"></i><span></span></button>';
        g.list = box.querySelector('.bd-list'); g.more = box.querySelector('.bd-more'); g.shown = 0;
        g.more.addEventListener('click', function () { paintGroup(g); });
        results.appendChild(box);
        paintGroup(g);
      });
    }
    results.hidden = !visible || !groups.length;
    root.hidden = teaser.hidden && results.hidden;
    return visible ? totalHits : 0;
  }

  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-bd-q]');
    if (!b) return;
    var input = document.getElementById('searchInput');
    input.value = b.dataset.bdQ;
    input.dispatchEvent(new Event('input'));
    input.focus();
  });

  // carga perezosa: el índice al acercarse a la sección; los documentos al buscar
  var si = document.getElementById('searchInput');
  if (si) si.addEventListener('focus', function () { loadAll(); }, { once: true });
  loadIndex();

  // llegada desde el buscador del sitio (/catalogos?q=…#biblioteca)
  if (/^#(biblioteca|belimo)/.test(location.hash)) {
    document.addEventListener('biblioteca:ready', function go() {
      if (!ready) return;
      document.removeEventListener('biblioteca:ready', go);
      setTimeout(function () { if (!root.hidden) root.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
    });
  }

  window.Biblioteca = { filter: filter, load: loadAll, hits: function () { return totalHits; }, ready: function () { return ready; } };
})();
