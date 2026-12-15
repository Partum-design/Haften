/* HAFTEN — visor 3D con escáner de rayos X.
   Modelo ilustrativo: deshumidificador desecante Bry-Air MiniPAC® 100 (Three.js r128).
   Lo que queda a la izquierda del plano de escaneo se ve en rayos X:
   rotor desecante, calentador de reactivación, ventiladores y los dos flujos de aire. */
(function () {
  'use strict';

  window.HaftenXray = function (stage) {
    var T = window.THREE;
    if (!T) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var noAnim = function () { return reduce || document.body.classList.contains('no-anim'); };

    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-label', 'Modelo 3D del deshumidificador desecante Bry-Air MiniPAC 100. Arrastra para girarlo.');
    canvas.setAttribute('role', 'img');
    stage.insertBefore(canvas, stage.firstChild);
    var renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) {
      stage.insertAdjacentHTML('beforeend', '<div class="xr-fallback">Tu navegador no admite la vista 3D.</div>');
      return;
    }
    var DPR = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(DPR);
    renderer.localClippingEnabled = true;
    renderer.setClearColor(0x000000, 0);
    var ANISO = renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;

    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 1.9, 10.2);
    camera.lookAt(0, 1.2, 0);

    scene.add(new T.HemisphereLight(0xffffff, 0x1b2a40, 0.9));
    var key = new T.DirectionalLight(0xffffff, 1.05); key.position.set(4, 7, 9); scene.add(key);
    var rim = new T.DirectionalLight(0xff8a76, 0.8); rim.position.set(-7, 3, -6); scene.add(rim);
    var fill = new T.DirectionalLight(0x9fc3ff, 0.35); fill.position.set(-5, -1, 6); scene.add(fill);

    /* planos de corte: sólido a la derecha, rayos X a la izquierda */
    var pSolid = new T.Plane(new T.Vector3(1, 0, 0), 0);
    var pXray = new T.Plane(new T.Vector3(-1, 0, 0), 0);

    var fresnelVS = [
      '#include <clipping_planes_pars_vertex>',
      'varying vec3 vN; varying vec3 vV;',
      'void main(){',
      '  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
      '  vN = normalize(normalMatrix * normal);',
      '  vV = normalize(-mvPosition.xyz);',
      '  gl_Position = projectionMatrix * mvPosition;',
      '  #include <clipping_planes_vertex>',
      '}'
    ].join('\n');
    var fresnelFS = [
      '#include <clipping_planes_pars_fragment>',
      'uniform vec3 uColor; uniform float uPow; uniform float uI; uniform float uBase;',
      'varying vec3 vN; varying vec3 vV;',
      'void main(){',
      '  #include <clipping_planes_fragment>',
      '  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPow);',
      '  float a = clamp(f * uI + uBase, 0.0, 1.0);',
      '  gl_FragColor = vec4(uColor * a, 1.0);',
      '}'
    ].join('\n');
    function xrayMat(color, pow, intensity, base) {
      return new T.ShaderMaterial({
        uniforms: {
          uColor: { value: new T.Color(color) },
          uPow: { value: pow || 2.2 },
          uI: { value: intensity || 1.1 },
          uBase: { value: base == null ? 0.05 : base }
        },
        vertexShader: fresnelVS,
        fragmentShader: fresnelFS,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        clipping: true,
        clippingPlanes: [pXray]
      });
    }
    function solidMat(color, metal, rough, map) {
      return new T.MeshStandardMaterial({ color: color, map: map || null, metalness: metal || 0, roughness: rough == null ? 0.5 : rough, clippingPlanes: [pSolid] });
    }
    var edgeMat = new T.LineBasicMaterial({ color: 0x9fc3ff, transparent: true, opacity: 0.26, blending: T.AdditiveBlending, depthWrite: false, clippingPlanes: [pXray] });

    var model = new T.Group();
    scene.add(model);
    var parts = {};      // id -> { xr: [materiales] }
    function tag(id, mat) {
      if (!id) return;
      (parts[id] || (parts[id] = { xr: [] })).xr.push(mat);
    }

    /* cascarón: sólido + rayos X + aristas */
    function shell(geo, mat, parent, id, edges, xrColor) {
      var g = new T.Group();
      g.add(new T.Mesh(geo, mat.isMaterial ? mat : solidMat(mat, 0.1, 0.55)));
      var xm = xrayMat(xrColor || 0x8fb8ff, 2.4, 1.1, 0.03);
      g.add(new T.Mesh(geo, xm));
      if (edges !== false) g.add(new T.LineSegments(new T.EdgesGeometry(geo, 28), edgeMat));
      (parent || model).add(g);
      tag(id, xm);
      return g;
    }
    /* pieza interna: solo existe del lado de rayos X */
    var coreMats = {};
    function coreMat(color, emissive, map) {
      var k = color + '|' + (emissive || 0) + '|' + (map ? map.uuid : '');
      return coreMats[k] || (coreMats[k] = new T.MeshStandardMaterial({ color: color, map: map || null, metalness: 0.35, roughness: 0.42, emissive: emissive || 0x1a0503, clippingPlanes: [pXray] }));
    }
    var coreXr = {};
    function core(geo, parent, id, color, opts) {
      opts = opts || {};
      var g = new T.Group();
      g.add(new T.Mesh(geo, opts.mat || coreMat(color || 0xaeb8c4, opts.emissive, opts.map)));
      var xm = coreXr[id];
      if (!xm) { xm = coreXr[id] = xrayMat(opts.xr || 0xff7a66, 1.8, 1.2, 0.07); tag(id, xm); }
      g.add(new T.Mesh(geo, xm));
      (parent || model).add(g);
      return g;
    }
    function tex(c) {
      var t = new T.CanvasTexture(c);
      t.anisotropy = ANISO;
      if (T.sRGBEncoding) t.encoding = T.sRGBEncoding;
      return t;
    }
    function rr(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    /* ── MEDIDAS DEL GABINETE ── */
    var W = 3.4, H = 2.0, D = 1.7;
    var Y0 = 0.45, Y1 = Y0 + H, X0 = -W / 2, ZF = D / 2;
    // de coordenadas del frente (u, v: 0..1 desde la esquina superior izquierda) al modelo
    function fx(u) { return X0 + u * W; }
    function fy(v) { return Y1 - v * H; }

    /* ── CALCOMANÍA DEL FRENTE (todo lo impreso) ── */
    var fc = document.createElement('canvas'); fc.width = 2048; fc.height = Math.round(2048 * H / W);
    var g2 = fc.getContext('2d'), CW = fc.width, CH = fc.height;
    function U(u) { return u * CW; }
    function V(v) { return v * CH; }
    g2.fillStyle = '#e3e4e5'; g2.fillRect(0, 0, CW, CH);
    // textura de pintura electrostática
    for (var n = 0; n < 9000; n++) {
      g2.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.035)';
      g2.fillRect(Math.random() * CW, Math.random() * CH, 2, 2);
    }
    var sh = g2.createLinearGradient(0, 0, 0, CH);
    sh.addColorStop(0, 'rgba(255,255,255,.18)'); sh.addColorStop(1, 'rgba(0,0,0,.06)');
    g2.fillStyle = sh; g2.fillRect(0, 0, CW, CH);
    // calcomanía Bry-Air
    g2.fillStyle = '#fbfbfb'; rr(g2, U(.012), V(.022), U(.205), V(.175), 10); g2.fill();
    g2.save();
    g2.translate(U(.115), V(.09));
    g2.beginPath(); g2.ellipse(0, 0, U(.055), V(.07), 0, 0, Math.PI * 2);
    g2.strokeStyle = '#3a3a3a'; g2.lineWidth = 3; g2.stroke();
    for (var m = -2; m <= 2; m++) { g2.beginPath(); g2.ellipse(0, 0, Math.abs(m) * U(.011) + 1, V(.07), 0, 0, Math.PI * 2); g2.lineWidth = 1.5; g2.stroke(); }
    g2.beginPath(); g2.moveTo(-U(.098), V(.012)); g2.lineTo(-U(.068), -V(.03)); g2.lineTo(U(.098), -V(.03)); g2.lineTo(U(.068), V(.012)); g2.closePath();
    g2.fillStyle = '#c4221c'; g2.fill(); g2.strokeStyle = '#2b2b2b'; g2.lineWidth = 4; g2.stroke();
    g2.fillStyle = '#fff'; g2.font = 'italic 800 ' + Math.round(V(.035)) + 'px Arial, Helvetica, sans-serif';
    g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('Bry-Air', 0, -V(.008));
    g2.restore();
    g2.fillStyle = '#333'; g2.font = Math.round(V(.017)) + 'px Arial, sans-serif'; g2.textAlign = 'center';
    g2.fillText('EST. 1964', U(.115), V(.176));
    // calcomanía MiniPAC 100
    g2.fillStyle = '#fdfdfd'; rr(g2, U(.386), V(.04), U(.57), V(.135), 8); g2.fill();
    g2.fillStyle = '#151515'; g2.textAlign = 'left'; g2.textBaseline = 'alphabetic';
    g2.font = 'italic 700 ' + Math.round(V(.115)) + 'px "Arial Narrow", Arial, Helvetica, sans-serif';
    g2.fillText('MiniPAC', U(.405), V(.152));
    var mw = g2.measureText('MiniPAC').width;
    g2.font = '700 ' + Math.round(V(.03)) + 'px Arial, sans-serif'; g2.fillText('®', U(.405) + mw + 4, V(.085));
    g2.font = '700 ' + Math.round(V(.118)) + 'px Arial, Helvetica, sans-serif'; g2.fillText('100', U(.80), V(.152));
    g2.font = Math.round(V(.017)) + 'px Arial, sans-serif'; g2.textAlign = 'right';
    g2.fillText('® TM of Bry-Air (Asia) Pvt. Ltd.', U(.952), V(.17));
    // etiqueta amarilla de precaución
    g2.fillStyle = '#f2d43a'; g2.fillRect(U(.006), V(.212), U(.11), V(.128));
    g2.strokeStyle = '#222'; g2.lineWidth = 3; g2.strokeRect(U(.009), V(.217), U(.104), V(.118));
    g2.fillStyle = '#2b2b2b';
    for (var l = 0; l < 13; l++) g2.fillRect(U(.016), V(.235) + l * V(.0072), U(.09) * (l % 4 === 3 ? 0.6 : 1), 2);
    // rótulos del tablero
    function plate(txt, u, v) {
      g2.fillStyle = '#3a4048'; g2.fillRect(U(u - .034), V(v), U(.068), V(.02));
      g2.fillStyle = '#eef0f2'; g2.font = '700 ' + Math.round(V(.0135)) + 'px Arial, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      g2.fillText(txt, U(u), V(v + .0105));
    }
    plate('SYSTEM FAULT', .059, .353);
    plate('HEATER ON', .059, .48);
    plate('AUTO  OFF  MANUAL', .059, .6);
    // panel rojo de acometida
    g2.fillStyle = '#c8302a'; g2.fillRect(0, V(.714), U(.255), V(.262));
    var rg = g2.createLinearGradient(0, V(.714), 0, V(.976)); rg.addColorStop(0, 'rgba(255,255,255,.18)'); rg.addColorStop(1, 'rgba(0,0,0,.1)');
    g2.fillStyle = rg; g2.fillRect(0, V(.714), U(.255), V(.262));
    g2.fillStyle = '#fff'; g2.font = '700 ' + Math.round(V(.02)) + 'px Arial, sans-serif'; g2.textAlign = 'center';
    g2.fillText('MAIN CABLE', U(.07), V(.77));
    g2.fillText('HUMIDISTAT', U(.185), V(.76)); g2.fillText('CABLE ENTRY', U(.185), V(.782));
    // letrero de peligro
    g2.fillStyle = '#fff'; g2.fillRect(U(.27), V(.766), U(.128), V(.204));
    g2.strokeStyle = '#111'; g2.lineWidth = 4; g2.strokeRect(U(.272), V(.769), U(.124), V(.198));
    g2.fillStyle = '#111'; g2.fillRect(U(.276), V(.774), U(.116), V(.06));
    g2.fillStyle = '#c8302a'; rr(g2, U(.282), V(.781), U(.104), V(.046), 20); g2.fill();
    g2.fillStyle = '#fff'; g2.font = '800 ' + Math.round(V(.036)) + 'px Arial, sans-serif'; g2.fillText('DANGER', U(.334), V(.805));
    g2.fillStyle = '#c8302a'; g2.textAlign = 'left'; g2.font = '800 ' + Math.round(V(.026)) + 'px Arial, sans-serif';
    g2.fillText('HIGH', U(.28), V(.86)); g2.fillText('VOLTAGE', U(.28), V(.888));
    g2.fillText('HAUTE', U(.28), V(.926)); g2.fillText('TENSION', U(.28), V(.954));
    g2.strokeStyle = '#111'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(U(.355), V(.875)); g2.lineTo(U(.368), V(.892)); g2.lineTo(U(.361), V(.895)); g2.lineTo(U(.378), V(.915)); g2.stroke();
    // puertos de prueba Temp/SP
    function port(v) {
      g2.fillStyle = '#9fb0c2'; rr(g2, U(.503), V(v), U(.092), V(.147), 8); g2.fill();
      g2.strokeStyle = '#334'; g2.lineWidth = 2; g2.stroke();
      g2.fillStyle = '#1d2733'; g2.textAlign = 'center'; g2.font = '700 ' + Math.round(V(.02)) + 'px Arial, sans-serif';
      g2.fillText('Temp/SP', U(.549), V(v + .03)); g2.fillText('Test Port', U(.549), V(v + .053));
      g2.setLineDash([4, 4]); g2.beginPath(); g2.moveTo(U(.51), V(v + .07)); g2.lineTo(U(.588), V(v + .07)); g2.stroke(); g2.setLineDash([]);
      g2.fillText("Port d'essai", U(.549), V(v + .1)); g2.fillText('Temp/SP', U(.549), V(v + .124));
    }
    port(.355); port(.788);
    // tornillos
    [[.549, .328], [.549, .76], [.393, .246], [.69, .49], [.92, .49], [.14, .03], [.97, .03]].forEach(function (s) {
      var gr = g2.createRadialGradient(U(s[0]) - 3, V(s[1]) - 3, 1, U(s[0]), V(s[1]), 13);
      gr.addColorStop(0, '#fafafa'); gr.addColorStop(1, '#8b9096');
      g2.fillStyle = gr; g2.beginPath(); g2.arc(U(s[0]), V(s[1]), 12, 0, Math.PI * 2); g2.fill();
      g2.strokeStyle = '#555'; g2.lineWidth = 2; g2.beginPath();
      g2.moveTo(U(s[0]) - 6, V(s[1])); g2.lineTo(U(s[0]) + 6, V(s[1])); g2.moveTo(U(s[0]), V(s[1]) - 6); g2.lineTo(U(s[0]), V(s[1]) + 6); g2.stroke();
    });
    // placas atornilladas (marcos de las cajas del frente)
    g2.strokeStyle = 'rgba(0,0,0,.18)'; g2.lineWidth = 3;
    g2.strokeRect(U(.165), V(.212), U(.298), V(.507));
    g2.strokeRect(U(.647), V(.468), U(.32), V(.488));
    var frontTex = tex(fc);

    /* ── GABINETE ── */
    var paint = solidMat(0xe2e3e4, 0.08, 0.62);
    // cuerpo: perfil extruido a lo ancho
    var prof = new T.Shape(), ch = 0.2;   // frente recto, arista trasera achaflanada
    prof.moveTo(-D / 2, 0); prof.lineTo(D / 2, 0); prof.lineTo(D / 2, H);
    prof.lineTo(-D / 2 + ch, H); prof.lineTo(-D / 2, H - ch); prof.closePath();
    var bodyGeo = new T.ExtrudeGeometry(prof, { depth: W, bevelEnabled: false, curveSegments: 1 });
    bodyGeo.rotateY(-Math.PI / 2);               // el ancho queda sobre X y el frente mira a +Z
    bodyGeo.translate(W / 2, Y0, 0);
    shell(bodyGeo, paint, null, 'body');
    // frente impreso
    var front = new T.Mesh(new T.PlaneGeometry(W, H), solidMat(0xffffff, 0.05, 0.58, frontTex));
    front.position.set(0, Y0 + H / 2, ZF + 0.004);
    model.add(front);
    // tapas laterales (marco más oscuro con tornillería)
    [-1, 1].forEach(function (s) {
      var cap = new T.Mesh(new T.BoxGeometry(0.02, H - 0.06, D - 0.06), solidMat(0xd6d8da, 0.1, 0.6));
      cap.position.set(s * (W / 2 + 0.008), Y0 + H / 2 - 0.03, 0);
      model.add(cap);
    });

    /* ── PIEZAS DEL FRENTE ── */
    // caja central con collarín redondo y compuerta (entrada de aire de reactivación)
    var cBox = shell(new T.BoxGeometry(fx(.43) - fx(.184), fy(.286) - fy(.7), 0.42), solidMat(0xe9eaeb, 0.08, 0.55), null, 'flow');
    cBox.position.set((fx(.43) + fx(.184)) / 2, (fy(.286) + fy(.7)) / 2, ZF + 0.21);
    var rIn = 0.27;
    var collarGeo = new T.CylinderGeometry(rIn, rIn, 0.32, 48, 1, true);
    var collar = shell(collarGeo, new T.MeshStandardMaterial({ color: 0xf2f2f2, metalness: 0.1, roughness: 0.45, side: T.DoubleSide, clippingPlanes: [pSolid] }), null, 'flow');
    collar.rotation.x = Math.PI / 2; collar.position.set(fx(.297), fy(.512), ZF + 0.58);
    var holeIn = new T.Mesh(new T.CircleGeometry(rIn - 0.01, 40), solidMat(0x1b2027, 0.2, 0.8));
    holeIn.position.set(fx(.297), fy(.512), ZF + 0.43); model.add(holeIn);
    var damper = new T.Mesh(new T.BoxGeometry(0.02, rIn * 1.9, 0.02), solidMat(0xbfc4c9, 0.4, 0.4));
    damper.position.set(fx(.297), fy(.512), ZF + 0.5); model.add(damper);
    // manija de la compuerta
    var hdl = new T.Group(); model.add(hdl);
    hdl.position.set(fx(.297), fy(.512) + rIn + 0.02, ZF + 0.62);
    var hBar = new T.Mesh(new T.BoxGeometry(0.62, 0.035, 0.07), solidMat(0x1f2328, 0.3, 0.5)); hBar.position.x = -0.12; hdl.add(hBar);
    var hNut = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.06, 16), solidMat(0xb9bec4, 0.7, 0.3)); hNut.position.y = 0.04; hdl.add(hNut);
    var hDial = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.02, 40), solidMat(0x2a2e33, 0.2, 0.5)); hdl.add(hDial);

    // caja inferior derecha con rejilla (entrada de aire de proceso)
    var gBox = shell(new T.BoxGeometry(fx(.967) - fx(.705), fy(.56) - fy(.985), 0.5), solidMat(0xe9eaeb, 0.08, 0.55), null, 'flow');
    gBox.position.set((fx(.967) + fx(.705)) / 2, (fy(.56) + fy(.985)) / 2, ZF + 0.25);
    var rOut = 0.28;
    var gCol = shell(new T.CylinderGeometry(rOut, rOut, 0.18, 48, 1, true), new T.MeshStandardMaterial({ color: 0xf2f2f2, metalness: 0.1, roughness: 0.45, side: T.DoubleSide, clippingPlanes: [pSolid] }), null, 'flow');
    gCol.rotation.x = Math.PI / 2; gCol.position.set(fx(.825), fy(.773), ZF + 0.59);
    var gc = document.createElement('canvas'); gc.width = gc.height = 256;
    var gx = gc.getContext('2d');
    gx.fillStyle = '#2a2f36'; gx.fillRect(0, 0, 256, 256);
    gx.strokeStyle = '#d9dcdf'; gx.lineWidth = 9;
    for (var gi = 22; gi < 256; gi += 42) { gx.beginPath(); gx.moveTo(gi, 0); gx.lineTo(gi, 256); gx.stroke(); gx.beginPath(); gx.moveTo(0, gi); gx.lineTo(256, gi); gx.stroke(); }
    var grille = new T.Mesh(new T.CircleGeometry(rOut - 0.01, 40), solidMat(0xffffff, 0.3, 0.5, tex(gc)));
    grille.position.set(fx(.825), fy(.773), ZF + 0.56); model.add(grille);

    // indicadores y selector
    var ledFault = new T.Mesh(new T.SphereGeometry(0.075, 20, 14), new T.MeshStandardMaterial({ color: 0xd0201a, emissive: 0x500805, roughness: 0.25, clippingPlanes: [pSolid] }));
    ledFault.scale.z = 0.6; ledFault.position.set(fx(.059), fy(.416), ZF + 0.03); model.add(ledFault);
    var ledHeat = new T.Mesh(new T.SphereGeometry(0.075, 20, 14), new T.MeshStandardMaterial({ color: 0xff8a1a, emissive: 0x803000, roughness: 0.25, clippingPlanes: [pSolid] }));
    ledHeat.scale.z = 0.6; ledHeat.position.set(fx(.059), fy(.542), ZF + 0.03); model.add(ledHeat);
    var sw = shell(new T.CylinderGeometry(0.085, 0.085, 0.06, 28), solidMat(0x15181c, 0.2, 0.5), null, 'panel');
    sw.rotation.x = Math.PI / 2; sw.position.set(fx(.059), fy(.665), ZF + 0.03);
    var swKnob = new T.Mesh(new T.BoxGeometry(0.03, 0.13, 0.05), solidMat(0x3ccf6a, 0.2, 0.5));
    swKnob.position.set(fx(.059), fy(.665), ZF + 0.07); model.add(swKnob);
    // prensaestopas de la acometida
    [[.07, .86, 0xe8e8e8], [.185, .86, 0x111111]].forEach(function (p) {
      var gl = new T.Mesh(new T.CylinderGeometry(0.05, 0.055, 0.1, 18), solidMat(p[2], 0.2, 0.5));
      gl.rotation.x = Math.PI / 2; gl.position.set(fx(p[0]), fy(p[1]), ZF + 0.05); model.add(gl);
    });

    // ducto lateral izquierdo (salida de aire seco) con su caja de transición
    var sideBox = shell(new T.BoxGeometry(0.22, 0.9, 0.9), solidMat(0xdcdedf, 0.1, 0.6), null, 'flow');
    sideBox.position.set(X0 - 0.11, fy(.2), 0.1);
    var sdGeo = new T.CylinderGeometry(0.25, 0.25, 0.42, 40, 1, true);
    var sideDuct = shell(sdGeo, new T.MeshStandardMaterial({ color: 0xeeeeee, metalness: 0.1, roughness: 0.5, side: T.DoubleSide, clippingPlanes: [pSolid] }), null, 'flow');
    sideDuct.rotation.z = Math.PI / 2; sideDuct.position.set(X0 - 0.43, fy(.2), 0.1);
    [[-0.33, 0.33], [0.33, 0.33], [-0.33, -0.33], [0.33, -0.33]].forEach(function (b) {
      var bt = new T.Mesh(new T.SphereGeometry(0.035, 10, 8), solidMat(0x1a1a1a, 0.3, 0.5));
      bt.position.set(X0 - 0.225, fy(.2) + b[1], 0.1 + b[0]); model.add(bt);
    });
    // ducto trasero (salida del aire húmedo de reactivación)
    var backDuct = shell(new T.CylinderGeometry(0.2, 0.2, 0.36, 36, 1, true), new T.MeshStandardMaterial({ color: 0xeeeeee, metalness: 0.1, roughness: 0.5, side: T.DoubleSide, clippingPlanes: [pSolid] }), null, 'flow');
    backDuct.rotation.x = Math.PI / 2; backDuct.position.set(0.95, Y1 - 0.45, -ZF - 0.18);
    // perillas del costado derecho
    [Y0 + 0.5, Y0 + 1.0, Y0 + 1.5].forEach(function (y) {
      var k = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.08, 14), solidMat(0x222222, 0.3, 0.5));
      k.rotation.z = Math.PI / 2; k.position.set(W / 2 + 0.05, y, 0.55); model.add(k);
    });

    // patas: dos soportes de tubo rectangular
    var legMat = solidMat(0xd9dbdd, 0.2, 0.5);
    [fx(.08), fx(.9)].forEach(function (x) {
      var foot = shell(new T.BoxGeometry(0.2, 0.09, D + 0.55), legMat, null, null, false);
      foot.position.set(x, 0.045, 0.1);
      [-1, 1].forEach(function (s) {
        var post = shell(new T.BoxGeometry(0.16, Y0 - 0.09, 0.14), legMat, null, null, false);
        post.position.set(x, 0.09 + (Y0 - 0.09) / 2, s * (D / 2 - 0.25));
      });
      var top = shell(new T.BoxGeometry(0.2, 0.06, D - 0.1), legMat, null, null, false);
      top.position.set(x, Y0 - 0.03, 0);
      [-1, 1].forEach(function (s) {
        var cap = new T.Mesh(new T.PlaneGeometry(0.16, 0.06), solidMat(0x3b4048, 0.2, 0.7));
        cap.position.set(x, 0.045, 0.1 + s * ((D + 0.55) / 2 + 0.001)); cap.rotation.y = s > 0 ? 0 : Math.PI; model.add(cap);
      });
    });

    /* ── INTERIOR ── */
    // rotor desecante: panal de gel de sílice que gira de frente al observador (eje Z)
    var RX = 0.1, RY = 1.45, RZ = -0.12, RR = 0.72, RT = 0.3;
    var hc = document.createElement('canvas'); hc.width = hc.height = 512;
    var hx = hc.getContext('2d');
    hx.fillStyle = '#c9cdd2'; hx.fillRect(0, 0, 512, 512);
    hx.strokeStyle = 'rgba(70,80,92,.55)'; hx.lineWidth = 2;
    for (var ry = 0; ry < 512 + 16; ry += 13) for (var rx = 0; rx < 512 + 16; rx += 15) {
      var ox = (Math.round(ry / 13) % 2) * 7.5;
      hx.beginPath(); hx.arc(rx + ox, ry, 5.2, 0, Math.PI * 2); hx.stroke();
    }
    hx.strokeStyle = 'rgba(40,48,58,.85)'; hx.lineWidth = 7;
    for (var sp = 0; sp < 8; sp++) { var sa = sp / 8 * Math.PI * 2; hx.beginPath(); hx.moveTo(256, 256); hx.lineTo(256 + Math.cos(sa) * 256, 256 + Math.sin(sa) * 256); hx.stroke(); }
    hx.beginPath(); hx.arc(256, 256, 60, 0, Math.PI * 2); hx.fillStyle = '#7d858f'; hx.fill();
    hx.beginPath(); hx.arc(256, 256, 250, 0, Math.PI * 2); hx.lineWidth = 10; hx.stroke();
    var rotorFace = tex(hc);
    var rotorPivot = new T.Group(); rotorPivot.position.set(RX, RY, RZ); model.add(rotorPivot);
    var rotorGeo = new T.CylinderGeometry(RR, RR, RT, 64);
    rotorGeo.rotateX(Math.PI / 2);
    var faceMat = new T.MeshStandardMaterial({ color: 0xffffff, map: rotorFace, metalness: 0.1, roughness: 0.7, emissive: 0x0c1420, clippingPlanes: [pXray] });
    var rotorMats = [new T.MeshStandardMaterial({ color: 0x8a939d, metalness: 0.55, roughness: 0.35, emissive: 0x0a0d12, clippingPlanes: [pXray] }), faceMat, faceMat];
    var rotorG = new T.Group(); rotorPivot.add(rotorG);
    rotorG.add(new T.Mesh(rotorGeo, rotorMats));
    var rotorXr = xrayMat(0x7fd0ff, 1.6, 1.25, 0.1); tag('rotor', rotorXr);
    rotorG.add(new T.Mesh(rotorGeo, rotorXr));
    // sello fijo del sector de reactivación (cuarto superior, en rojo) y sector de proceso (azul)
    function sector(a0, a1, color, op) {
      var sh = new T.Shape();
      sh.moveTo(0, 0); sh.absarc(0, 0, RR + 0.02, a0, a1, false); sh.lineTo(0, 0);
      var geo = new T.ShapeGeometry(sh, 32);
      [-1, 1].forEach(function (s) {
        var m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: color, transparent: true, opacity: op, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, clippingPlanes: [pXray] }));
        m.position.set(RX, RY, RZ + s * (RT / 2 + 0.012)); model.add(m);
      });
    }
    sector(Math.PI / 4, Math.PI * 3 / 4, 0xff3a22, 0.5);
    sector(Math.PI * 3 / 4, Math.PI * 9 / 4, 0x2a7dff, 0.22);
    var seal = core(new T.TorusGeometry(RR + 0.04, 0.035, 10, 64), null, 'rotor', 0x30363e, { xr: 0x7fd0ff });
    seal.position.set(RX, RY, RZ);
    [Math.PI / 4, Math.PI * 3 / 4].forEach(function (a) {
      var bar = core(new T.BoxGeometry(RR, 0.04, RT + 0.06), null, 'rotor', 0x30363e, { xr: 0xff8a70 });
      bar.position.set(RX + Math.cos(a) * RR / 2, RY + Math.sin(a) * RR / 2, RZ); bar.rotation.z = a;
    });
    // banda y motorreductor de giro del rotor
    var belt = core(new T.TorusGeometry(RR + 0.005, 0.02, 6, 80), rotorPivot, 'rotor', 0x111418, { xr: 0x7fd0ff });
    var gearMotor = core(new T.CylinderGeometry(0.1, 0.1, 0.24, 20), null, 'rotor', 0x4d5560, { xr: 0x7fd0ff });
    gearMotor.rotation.x = Math.PI / 2; gearMotor.position.set(RX - 0.55, RY - RR - 0.05, RZ);

    // calentador de reactivación: resistencias en espiral, delante del sector rojo
    var HX = 0.08, HY = 1.98, HZ = 0.34;
    var heaterG = new T.Group(); heaterG.position.set(HX, HY, HZ); model.add(heaterG);
    [-1, 1].forEach(function (s) { core(new T.BoxGeometry(0.05, 0.5, 0.3), heaterG, 'heater', 0x5d6570, { xr: 0xff9a60 }).position.x = s * 0.42; });
    var coilMat = new T.MeshStandardMaterial({ color: 0xff5a2a, emissive: 0xb02a08, metalness: 0.4, roughness: 0.35, clippingPlanes: [pXray] });
    for (var hk = 0; hk < 3; hk++) {
      var pts = [];
      for (var hp = 0; hp <= 160; hp++) {
        var ht = hp / 160, ha = ht * Math.PI * 2 * 12;
        pts.push(new T.Vector3(-0.4 + ht * 0.8, -0.15 + hk * 0.15 + Math.sin(ha) * 0.045, Math.cos(ha) * 0.045));
      }
      core(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 260, 0.013, 6), heaterG, 'heater', 0, { mat: coilMat, xr: 0xff9a60 });
    }

    // ventiladores centrífugos: proceso (atrás a la izquierda) y reactivación (atrás a la derecha)
    function blower(x, y, z, r, id) {
      var g = new T.Group(); g.position.set(x, y, z); model.add(g);
      var house = core(new T.CylinderGeometry(r + 0.06, r + 0.06, 0.3, 40, 1, true), g, id, 0x6b7480, { xr: 0x9ad0ff });
      house.rotation.z = Math.PI / 2;
      var wheel = new T.Group(); g.add(wheel);
      var hub = core(new T.CylinderGeometry(0.06, 0.06, 0.28, 16), wheel, id, 0x2b3038, { xr: 0x9ad0ff });
      hub.rotation.z = Math.PI / 2;
      var bladeGeo = new T.BoxGeometry(0.24, r * 0.55, 0.02);
      for (var b = 0; b < 14; b++) {
        var a = b / 14 * Math.PI * 2;
        var bl = core(bladeGeo, wheel, id, 0xb9c2cc, { xr: 0x9ad0ff });
        bl.position.set(0, Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66);
        bl.rotation.x = -a + 0.5;
      }
      var mot = core(new T.CylinderGeometry(0.11, 0.11, 0.24, 24), g, id, 0x7b241b, { xr: 0x9ad0ff });
      mot.rotation.z = Math.PI / 2; mot.position.x = 0.28;
      return wheel;
    }
    var fanProc = blower(-1.05, 1.5, -0.42, 0.3, 'fan');
    var fanReac = blower(0.92, 1.95, -0.48, 0.24, 'fan');

    // filtros plisados (entrada de proceso y de reactivación)
    var fcv = document.createElement('canvas'); fcv.width = 256; fcv.height = 64;
    var fcx = fcv.getContext('2d'); fcx.fillStyle = '#f1f3f5'; fcx.fillRect(0, 0, 256, 64);
    for (var fl = 0; fl < 256; fl += 10) { fcx.fillStyle = 'rgba(80,90,100,.45)'; fcx.fillRect(fl, 0, 3, 64); }
    var filterMap = tex(fcv);
    var fProc = core(new T.BoxGeometry(0.62, 0.62, 0.08), null, 'filter', 0xffffff, { map: filterMap, xr: 0xb8ffd4 });
    fProc.position.set(fx(.825), fy(.773), ZF - 0.08);
    var fReac = core(new T.BoxGeometry(0.5, 0.5, 0.06), null, 'filter', 0xffffff, { map: filterMap, xr: 0xb8ffd4 });
    fReac.position.set(fx(.297), fy(.512), ZF - 0.06);

    // tablero de control detrás de los indicadores
    var pcb = core(new T.BoxGeometry(0.05, 0.8, 0.6), null, 'panel', 0x0f4a3a, { xr: 0xffd27a });
    pcb.position.set(X0 + 0.25, 1.4, ZF - 0.4);
    for (var c = 0; c < 4; c++) {
      var chip = core(new T.BoxGeometry(0.03, 0.12, 0.12), null, 'panel', 0x111111, { xr: 0xffd27a });
      chip.position.set(X0 + 0.29, 1.15 + c * 0.17, ZF - 0.45 + (c % 2) * 0.14);
    }
    var contactor = core(new T.BoxGeometry(0.22, 0.26, 0.2), null, 'panel', 0x2c3139, { xr: 0xffd27a });
    contactor.position.set(X0 + 0.35, 0.82, ZF - 0.35);

    /* ── FLUJOS DE AIRE (partículas sobre trayectorias) ── */
    var dot = document.createElement('canvas'); dot.width = dot.height = 64;
    var dc = dot.getContext('2d'), grd = dc.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(.35, 'rgba(255,255,255,.6)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    dc.fillStyle = grd; dc.fillRect(0, 0, 64, 64);
    var dotTex = new T.CanvasTexture(dot);
    var flows = [];
    function flow(points, n, cA, cB, at, speed, spread) {
      var curve = new T.CatmullRomCurve3(points.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }));
      // el color cambia donde la trayectoria cruza la pieza (plano z = at.z, en el sentido at.dir)
      var split = 0.5, q = new T.Vector3();
      for (var s = 0; s <= 400; s++) { curve.getPointAt(s / 400, q); if ((q.z - at.z) * at.dir >= 0) { split = s / 400; break; } }
      var pos = new Float32Array(n * 3), col = new Float32Array(n * 3), u = new Float32Array(n), off = new Float32Array(n * 3);
      for (var i = 0; i < n; i++) {
        u[i] = Math.random();
        var a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * spread;
        off[i * 3] = Math.cos(a) * r; off[i * 3 + 1] = Math.sin(a) * r; off[i * 3 + 2] = (Math.random() - 0.5) * spread;
      }
      var geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      geo.setAttribute('color', new T.BufferAttribute(col, 3));
      var mat = new T.PointsMaterial({ size: 0.1, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, clippingPlanes: [pXray] });
      var pts = new T.Points(geo, mat);
      model.add(pts);
      var F = { curve: curve, n: n, pos: pos, col: col, u: u, off: off, geo: geo, mat: mat, a: new T.Color(cA), b: new T.Color(cB), split: split, speed: speed, tmp: new T.Vector3(), c: new T.Color() };
      flows.push(F);
      step(F, 0);
      return F;
    }
    function step(F, dt) {
      for (var i = 0; i < F.n; i++) {
        var uu = F.u[i] + dt * F.speed;
        if (uu > 1) uu -= 1;
        F.u[i] = uu;
        F.curve.getPointAt(uu, F.tmp);
        F.pos[i * 3] = F.tmp.x + F.off[i * 3];
        F.pos[i * 3 + 1] = F.tmp.y + F.off[i * 3 + 1];
        F.pos[i * 3 + 2] = F.tmp.z + F.off[i * 3 + 2];
        var k = Math.max(0, Math.min(1, (uu - F.split) / 0.08));
        F.c.copy(F.a).lerp(F.b, k);
        var fade = Math.min(1, uu / 0.06, (1 - uu) / 0.06);
        F.col[i * 3] = F.c.r * fade; F.col[i * 3 + 1] = F.c.g * fade; F.col[i * 3 + 2] = F.c.b * fade;
      }
      F.geo.attributes.position.needsUpdate = true;
      F.geo.attributes.color.needsUpdate = true;
    }
    // proceso: entra húmedo por la rejilla, cruza el rotor (sector azul) y sale seco por el ducto lateral
    var fProcess = flow([
      [fx(.825), fy(.773), ZF + 1.3], [fx(.825), fy(.773), ZF + 0.3], [0.85, 1.0, 0.35], [0.35, 1.05, 0.22],
      [RX - 0.05, 1.08, RZ], [-0.25, 1.15, -0.5], [-0.8, 1.45, -0.45], [-1.25, 1.8, -0.1], [X0 - 0.2, fy(.2), 0.1], [X0 - 1.1, fy(.2), 0.1]
    ], 280, 0x4fa3ff, 0xe8f6ff, { z: RZ, dir: -1 }, 0.12, 0.15);
    // reactivación: entra por el collarín, se calienta, cruza el sector rojo y sale húmeda por atrás
    var fReact = flow([
      [fx(.297), fy(.512), ZF + 1.3], [fx(.297), fy(.512), ZF + 0.2], [-0.45, 1.75, 0.55], [HX - 0.2, HY, HZ + 0.05],
      [RX, 2.0, RZ], [0.45, 2.0, -0.45], [0.92, 1.98, -0.5], [0.95, Y1 - 0.45, -ZF + 0.05], [0.95, Y1 - 0.45, -ZF - 1.0]
    ], 190, 0xffd9a8, 0xff5038, { z: HZ, dir: -1 }, 0.12, 0.1);

    /* ── LÁMINA DEL ESCÁNER ── */
    var sc = document.createElement('canvas'); sc.width = 4; sc.height = 256;
    var scx = sc.getContext('2d'), sg = scx.createLinearGradient(0, 0, 0, 256);
    sg.addColorStop(0, 'rgba(255,110,90,0)'); sg.addColorStop(.5, 'rgba(255,110,90,1)'); sg.addColorStop(1, 'rgba(255,110,90,0)');
    scx.fillStyle = sg; scx.fillRect(0, 0, 4, 256);
    var sheet = new T.Mesh(new T.PlaneGeometry(4.4, 5.2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc), transparent: true, opacity: 0.22, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
    sheet.rotation.y = Math.PI / 2; sheet.position.y = 1.25;
    scene.add(sheet);
    var lineMat = new T.LineBasicMaterial({ color: 0xff7a66, transparent: true, opacity: 0.9, blending: T.AdditiveBlending });
    var scanLine = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0, -1.35, 0), new T.Vector3(0, 3.85, 0)]), lineMat);
    scene.add(scanLine);

    model.position.set(0.15, -0.05, 0);

    /* ── ETIQUETAS ── */
    var LABELS = [
      { id: 'panel', n: '01', t: 'Panel de control', p: [fx(.08), fy(.86), ZF + 0.1] },
      { id: 'rotor', n: '02', t: 'Rotor desecante', p: [RX - 0.3, RY - 0.35, RZ + 0.2] },
      { id: 'heater', n: '03', t: 'Calentador', p: [HX - 0.1, HY + 0.3, HZ] },
      { id: 'fan', n: '04', t: 'Ventilador', p: [-1.05, 1.92, -0.42] },
      { id: 'flow', n: '05', t: 'Aire seco', p: [X0 - 0.55, fy(.2) + 0.35, 0.1] }
    ];
    var lblBox = stage.querySelector('.xr-labels');
    LABELS.forEach(function (L) {
      var el = document.createElement('span');
      el.className = 'xr-lbl';
      el.innerHTML = '<b>' + L.n + '</b><span>' + L.t + '</span>';
      lblBox.appendChild(el);
      L.el = el;
      L.v = new T.Vector3();
    });

    /* ── INTERACCIÓN ── */
    var rotY = -0.5, rotX = 0.12, dragging = false, lx = 0, ly = 0, idle = 0;
    canvas.addEventListener('pointerdown', function (e) { dragging = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      rotY += (e.clientX - lx) * 0.008;
      rotX = Math.max(-0.3, Math.min(0.6, rotX + (e.clientY - ly) * 0.005));
      lx = e.clientX; ly = e.clientY; idle = 0;
    });
    var up = function () { dragging = false; };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);

    var range = stage.querySelector('[data-xr-range]');
    var btns = [].slice.call(stage.querySelectorAll('[data-xr-mode]'));
    var CUT_MIN = -3.3, CUT_MAX = 3.3;
    var cut = CUT_MIN, cutTarget = CUT_MIN;
    function setTarget(v, fromRange) {
      v = Math.max(0, Math.min(100, v));
      cutTarget = CUT_MIN + (CUT_MAX - CUT_MIN) * v / 100;
      if (!fromRange && range) range.value = v;
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.xrMode === 'xray') === (v >= 50))); });
    }
    if (range) range.addEventListener('input', function () { setTarget(+range.value, true); });
    btns.forEach(function (b) { b.addEventListener('click', function () { setTarget(b.dataset.xrMode === 'xray' ? 100 : 0); }); });

    var hi = null;
    function highlight(id) {
      hi = id;
      LABELS.forEach(function (L) { L.el.classList.toggle('on', L.id === id); });
      if (id && cutTarget < 0.9) setTarget(100);
    }
    [].slice.call(document.querySelectorAll('[data-xr-part]')).forEach(function (li) {
      var id = li.getAttribute('data-xr-part');
      li.addEventListener('mouseenter', function () { highlight(id); li.classList.add('on'); });
      li.addEventListener('mouseleave', function () { highlight(null); li.classList.remove('on'); });
      li.addEventListener('click', function () { highlight(hi === id ? null : id); });
    });

    /* ── TAMAÑO Y VISIBILIDAD ── */
    var VW = 1, VH = 1;
    function resize() {
      VW = stage.clientWidth; VH = stage.clientHeight;
      renderer.setSize(VW, VH, false);
      camera.aspect = VW / VH;
      camera.fov = VW / VH < 1.05 ? 33 : 30;
      camera.updateProjectionMatrix();
    }
    resize();
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage); else window.addEventListener('resize', resize);
    var visible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) loop(); }, { threshold: 0 }).observe(stage);
    }
    // al aparecer: escaneo automático hasta pasar el rotor
    setTimeout(function () { if (cutTarget === CUT_MIN) setTarget(56); }, 900);

    /* ── ANIMACIÓN ── */
    var clock = new T.Clock(), t = 0, running = false;
    var white = new T.Color(0xffffff);
    function frame() {
      running = false;
      if (!visible || document.hidden) return;
      var dt = Math.min(clock.getDelta(), 0.05), still = noAnim();
      t += dt; idle += dt;

      cut += (cutTarget - cut) * (still ? 1 : Math.min(1, dt * 3.2));
      pSolid.constant = -cut;
      pXray.constant = cut;
      sheet.position.x = scanLine.position.x = cut;
      sheet.visible = scanLine.visible = Math.abs(cut) < 3.15;

      var sway = still || dragging ? 0 : Math.sin(t * 0.35) * 0.3 * Math.min(1, idle / 2);
      model.rotation.y += (rotY + sway - model.rotation.y) * (still ? 1 : 0.12);
      model.rotation.x += (rotX - model.rotation.x) * (still ? 1 : 0.12);

      if (!still) {
        rotorG.rotation.z -= dt * 0.5;          // el rotor gira lento
        belt.rotation.z = rotorG.rotation.z;
        fanProc.rotation.x -= dt * 9;
        fanReac.rotation.x += dt * 11;
        flows.forEach(function (F) { step(F, dt); });
      }
      var glow = still ? 0.8 : 0.7 + Math.sin(t * 2.2) * 0.3;
      coilMat.emissive.setRGB(0.69 * glow, 0.17 * glow, 0.03 * glow);
      ledHeat.material.emissive.setHex((t % 2.4) < 1.6 ? 0xc05000 : 0x301000);
      ledFault.material.emissive.setHex(0x3a0604);

      // resaltado de pieza
      Object.keys(parts).forEach(function (id) {
        var on = hi === id;
        parts[id].xr.forEach(function (m) {
          m.uniforms.uI.value += ((on ? 2.6 : (id === 'body' || id === 'flow' ? 1.1 : 1.2)) - m.uniforms.uI.value) * 0.15;
          if (!m.userData.base) m.userData.base = m.uniforms.uColor.value.clone();
          m.uniforms.uColor.value.lerp(on ? white : m.userData.base, 0.08);
        });
      });
      var fSize = hi === 'flow' ? 0.16 : 0.1;
      flows.forEach(function (F) { F.mat.size += (fSize - F.mat.size) * 0.15; });

      // etiquetas
      var show = cut > -1.4;
      lblBox.classList.toggle('show', show);
      if (show) {
        LABELS.forEach(function (L) {
          L.v.set(L.p[0], L.p[1], L.p[2]);
          model.localToWorld(L.v);
          var vis = L.v.x < cut + 0.35;
          L.v.project(camera);
          var sx = (L.v.x * 0.5 + 0.5) * VW, sy = (-L.v.y * 0.5 + 0.5) * VH;
          L.el.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0) translate(-50%,-50%)';
          L.el.style.opacity = vis ? '' : '0';
        });
      }

      renderer.render(scene, camera);
      loop();
    }
    function loop() { if (!running) { running = true; requestAnimationFrame(frame); } }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { clock.getDelta(); loop(); } });
    loop();
  };
})();
