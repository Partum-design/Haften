/* HAFTEN — búsqueda tolerante a errores de escritura
   "beilmo" → belimo, "vaisla" → vaisala, "valvula" → válvula / valve.
   Se usa en el buscador del sitio (buscar.js) y en /catalogos. */
(function () {
  'use strict';
  var norm = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  var tokens = function (s) { return norm(s).split(/[^a-z0-9]+/).filter(function (t) { return t.length > 1; }); };

  /* Sinónimos español ↔ inglés (los documentos de los fabricantes suelen estar en inglés) */
  var SYN = {
    valvula: ['valve'], valvulas: ['valve'], actuador: ['actuat'], actuadores: ['actuat'], mariposa: ['butterfly'],
    bola: ['ball'], esfera: ['ball'], ficha: ['datasheet'], fichas: ['datasheet'], hoja: ['datasheet'],
    manual: ['manual', 'instruction'], instalacion: ['installation'], instrucciones: ['instruction'],
    sensor: ['sensor'], sensores: ['sensor'], temperatura: ['temperature'], humedad: ['humidity'], presion: ['pressure'],
    flujo: ['flow'], caudal: ['flow'], energia: ['energy'], compuerta: ['damper'], damper: ['compuerta'],
    termostato: ['thermostat'], termostatos: ['thermostat'], medidor: ['meter'], medidores: ['meter'],
    variador: ['drive', 'vfd'], variadores: ['drive', 'vfd'], calidad: ['quality'], aire: ['air'], agua: ['water'],
    diagrama: ['wiring', 'diagram'], cableado: ['wiring'], especificacion: ['specification', 'spec'],
    folleto: ['brochure'], catalogo: ['catalog', 'catalogue'], español: ['es-mx', 'espanol'], ingles: ['en-us', 'english'],
    espanol: ['es-mx', 'espanol'], datasheet: ['ficha'], valve: ['valvula'], actuator: ['actuador']
  };

  /* distancia de edición con transposición (Damerau, versión OSA) */
  function dist(a, b, max) {
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    var p2 = null, p = [], c, i, j;
    for (j = 0; j <= lb; j++) p[j] = j;
    for (i = 1; i <= la; i++) {
      c = [i]; var best = i;
      for (j = 1; j <= lb; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        var v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + cost);
        if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        c[j] = v; if (v < best) best = v;
      }
      if (best > max) return max + 1;
      p2 = p; p = c;
    }
    return p[lb];
  }
  var allowed = function (w) { return w.length <= 3 ? 0 : w.length <= 5 ? 1 : 2; };

  /* Vocabulario: palabras conocidas con su frecuencia */
  function Vocab() { this.f = Object.create(null); this.list = null; }
  Vocab.prototype.add = function (text, weight) {
    var t = tokens(text), w = weight || 1;
    for (var i = 0; i < t.length; i++) this.f[t[i]] = (this.f[t[i]] || 0) + w;
    this.list = null;
    return this;
  };
  Vocab.prototype.words = function () { return this.list || (this.list = Object.keys(this.f)); };
  /* ¿la palabra ya aparece tal cual (o como inicio/parte de otra)? */
  Vocab.prototype.has = function (w) {
    if (this.f[w]) return true;
    var L = this.words();
    for (var i = 0; i < L.length; i++) if (L[i].indexOf(w) >= 0) return true;
    return false;
  };
  /* mejor corrección para una palabra (o null) */
  Vocab.prototype.fix = function (w) {
    var max = allowed(w);
    if (!max || /\d/.test(w)) return null; // los códigos de modelo no se corrigen
    var L = this.words(), best = null, bd = max + 1, bf = 0;
    for (var i = 0; i < L.length; i++) {
      var t = L[i];
      if (Math.abs(t.length - w.length) > max && t.length < w.length) continue;
      var d = dist(w, t, max);
      // también contra el inicio de palabras largas (el usuario sigue escribiendo: "beilm" → "belimo")
      if (d > max && t.length > w.length) d = dist(w, t.slice(0, w.length), max) + 0.5;
      if (d < bd || (d === bd && this.f[t] > bf)) { bd = d; best = t; bf = this.f[t]; }
    }
    return bd <= max ? best : null;
  };
  /* corrige una consulta completa: { q: "consulta corregida", fixed: true/false } */
  Vocab.prototype.correct = function (q) {
    var self = this, fixed = false;
    var out = norm(q).split(/\s+/).filter(Boolean).map(function (w) {
      if (self.has(w)) return w;
      var c = self.fix(w);
      if (c && c !== w) { fixed = true; return c; }
      return w;
    });
    return { q: out.join(' '), fixed: fixed };
  };

  /* ¿todas las palabras de q están en el texto (o algún sinónimo)? */
  function matchAll(hay, q) {
    var ws = norm(q).split(/\s+/).filter(Boolean);
    for (var i = 0; i < ws.length; i++) {
      var w = ws[i];
      if (hay.indexOf(w) >= 0) continue;
      var s = SYN[w], ok = false;
      if (s) for (var k = 0; k < s.length; k++) if (hay.indexOf(s[k]) >= 0) { ok = true; break; }
      if (!ok) return false;
    }
    return true;
  }

  window.HFuzzy = { norm: norm, tokens: tokens, dist: dist, Vocab: Vocab, matchAll: matchAll, SYN: SYN };
})();
