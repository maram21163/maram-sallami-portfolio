// Scènes 3D du portfolio (three.js r128).
// Un seul moteur WebGL dessine toutes les scènes ; chacune est recopiée dans son <canvas> 2D.
// Une scène n'est construite et animée que lorsqu'elle est visible à l'écran.
'use strict';
const Scenes = (() => {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vues = {}, recettes = {};
  if (!window.THREE) {
    document.querySelectorAll('.v3').forEach(e => e.classList.add('sans3d'));
    return { vues, calme, pret: () => {}, apercu: () => {} };
  }
  const T = THREE, PI = Math.PI;
  const BLEU = '#0f55cc', ROUGE = '#d3261a', VERT = '#23893a', BOULEAU = '#d9b27c',
        NOIR = '#1d2025', BLANC = '#f1f2f3', JAUNE = '#eda915';
  const COUL = { rouge: ROUGE, vert: VERT, bleu: '#1d5fd6' };

  /* ---------- outils de modélisation ---------- */
  const mats = {};
  const lin = c => new T.Color(c).convertSRGBToLinear();          // couleurs CSS vers l'espace de calcul
  const mat = (c, r = .55, m = 0) => mats[c + r + m] ||= r < .5 && !m
    ? new T.MeshPhysicalMaterial({ color: lin(c), roughness: r, clearcoat: .45, clearcoatRoughness: .2, envMapIntensity: .5 })   // pièces peintes ou vernies
    : new T.MeshStandardMaterial({ color: lin(c), roughness: r, metalness: m ? Math.max(.8, m) : 0, envMapIntensity: m ? 1 : .6 });
  const lampe = c => new T.MeshStandardMaterial({ color: lin(c), emissive: lin(c), emissiveIntensity: 0, roughness: .35 });
  const M = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); return o; };
  const boite = (w, h, d, m, x, y, z) => M(new T.BoxGeometry(w, h, d), m, x, y, z);
  const cyl = (r, h, m, x, y, z, r2 = r) => M(new T.CylinderGeometry(r2, r, h, 40), m, x, y, z);
  const G = (...o) => { const g = new T.Group(); if (o.length) g.add(...o); return g; };
  const rond = (w, d, r) => {
    const s = new T.Shape(), a = w / 2, b = d / 2;
    s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -PI / 2, 0);
    s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, PI / 2);
    s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, PI / 2, PI);
    s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, PI, 1.5 * PI); return s;
  };
  const extr = (s, h, b) => new T.ExtrudeGeometry(s, { depth: Math.max(.01, h - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 20 }).translate(0, 0, b);
  // pavé à bords arrondis, posé sur y
  const pave = (w, h, d, r, m, x = 0, y = 0, z = 0, b = Math.min(.35, h / 4)) =>
    M(extr(rond(w - 2 * b, d - 2 * b, Math.max(.05, r - b)), h, b).rotateX(-PI / 2), m, x, y, z);
  // bras en forme de gélule, de l'origine vers +x
  const gelule = (L, r, e, m, z = 0) => {
    const s = new T.Shape(), b = .5, q = r - b;
    s.absarc(L, 0, q * .9, -PI / 2, PI / 2); s.absarc(0, 0, q, PI / 2, 1.5 * PI);
    return M(extr(s, e, b).translate(0, 0, -e / 2), m, 0, 0, z);
  };
  const vis = (R, n, y, r = .32) => G(...[...Array(n)].map((_, i) => cyl(r, .22, mat('#aeb4bd', .3, .8), R * Math.cos(i * 2 * PI / n), y, R * Math.sin(i * 2 * PI / n))));
  const cable = (pts, r, m) => M(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 48, r, 10), m);
  const couche = (o, axe = 'x') => { o.rotation[axe] = PI / 2; return o; };
  function toile(w, h, dessin) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    const o = { t, dessine: (...a) => { x.clearRect(0, 0, w, h); dessin(x, ...a); t.needsUpdate = true; } };
    return o;
  }
  // texte posé à plat (ou debout)
  const texte = (s, h, c = '#fff', debout = false, gras = 600) => {
    const m = document.createElement('canvas').getContext('2d'), f = gras + ' 64px "IBM Plex Sans",Arial,sans-serif'; m.font = f;
    const w = Math.ceil(m.measureText(s).width) + 12, k = toile(w, 84, x => { x.font = f; x.fillStyle = c; x.textBaseline = 'middle'; x.fillText(s, 6, 44); }); k.dessine();
    const o = new T.Mesh(new T.PlaneGeometry(h * w / 84, h), new T.MeshBasicMaterial({ map: k.t, transparent: true, depthWrite: false, toneMapped: false }));
    if (!debout) o.rotation.x = -PI / 2; o.userData.plat = 1; return o;
  };
  const stl = (nom, f) => {               // relit une pièce de pieces.js ; f place chaque sommet
    const s = atob(PIECES[nom]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    const q = new Int16Array(u.buffer), p = new Float32Array(q.length);
    for (let i = 0; i < q.length; i += 3) p.set(f(q[i] / 100, q[i + 1] / 100, q[i + 2] / 100), i);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
  };
  const doux = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const mix = (a, b, k) => a + (b - a) * k;
  // bras à deux segments : angles absolus de l'épaule et du coude
  const ik = (x, y, A, B) => {
    const d = Math.min(Math.hypot(x, y), A + B - .01), s = Math.atan2(y, x) + Math.acos(Math.max(-1, Math.min(1, (d * d + A * A - B * B) / (2 * d * A))));
    return [s, Math.atan2(y - A * Math.sin(s), x - A * Math.cos(s))];
  };
  function* attendre(s) { while (s > 0) s -= yield; }
  function* anime(s, f) { let t = 0; while (t < s) { t += yield; f(doux(Math.min(1, t / s))); } }

  /* ---------- moteur commun ---------- */
  let rendu, studio, RW = 0, RH = 0;
  // studio photo : une pièce claire et des panneaux lumineux, pour les reflets
  function eclairage() {
    const s = new T.Scene(), p = (w, h, x, y, z, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new T.Color(.42, .44, .47); p(14, 14, 0, 11, 0, 3.2); p(7, 12, -13, 5, 5, 3.6); p(5, 12, 13, 4, -4, 2.2); p(16, 3, 0, 5, 14, 1.8); p(40, 40, 0, -9, 0, .55);
    const g = new T.PMREMGenerator(rendu), t = g.fromScene(s, .035).texture; g.dispose(); return t;
  }
  let DPR = Math.min(2, devicePixelRatio || 1), mesures = [];
  // si l'affichage ralentit, on réduit la finesse du rendu plutôt que la fluidité
  const adapter = ms => {
    if (ms > 200) return; mesures.push(ms); if (mesures.length < 45) return;
    const m = mesures.sort((a, b) => a - b)[22]; mesures = []; if (m > 25 && DPR > .8) DPR = Math.max(.8, DPR * .78);
  };
  function creer(el) {
    const nom = el.dataset.s, r = recettes[nom], c = el.querySelector('canvas');
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 1, 1200), o = r.vue;
    const v = vues[nom] = Object.assign(vues[nom] || {}, { el, c, x: c.getContext('2d'), sc, cam, lacet: o.lacet, tangage: o.tangage, nee: 0, gens: [], run(g) { g.next(); this.gens.push(g); } });
    sc.add(new T.HemisphereLight('#ffffff', '#cfd4db', .22));
    const s = new T.DirectionalLight('#fff8ee', 1.55), k = o.dist * .3; s.position.set(-k * .7, k * 1.7, k * .8); s.castShadow = true;
    s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -.0006; s.shadow.normalBias = .04; s.shadow.radius = 5;
    Object.assign(s.shadow.camera, { left: -k, right: k, top: k, bottom: -k, near: 1, far: k * 5 }); sc.add(s); sc.environment = studio;
    if (o.ombre !== 0) { const p = M(new T.PlaneGeometry(400, 400), new T.ShadowMaterial({ opacity: o.ombre || .2 })); p.rotation.x = -PI / 2; p.receiveShadow = true; p.userData.plat = 1; sc.add(p); }
    v.maj = r.faire(sc, v) || (() => {});
    sc.traverse(m => { if (m.isMesh && !m.userData.plat) { m.castShadow = m.receiveShadow = true; } });
    orbite(v); el.classList.add('pret');
  }
  function orbite(v) {
    const c = v.c, ray = new T.Raycaster(); let p = null;
    const vise = e => {
      const b = c.getBoundingClientRect();
      ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, v.cam);
      for (const h of ray.intersectObjects(v.sc.children, true)) { let o = h.object; if (o.userData.plat) continue; while (o && !o.userData.prise) o = o.parent; return o; }
    };
    c.addEventListener('pointerdown', e => { p = { x: e.clientX, y: e.clientY, d: 0, o: vise(e) }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => {
      if (!p) { c.style.cursor = vise(e) ? 'pointer' : 'grab'; return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.d += Math.abs(dx) + Math.abs(dy);
      if (p.o && v.glisse?.(p.o.userData.prise, dx, dy)) return;
      v.lacet -= dx * .008; v.tangage = Math.max(.08, Math.min(1.4, v.tangage + dy * .006));
    });
    const fin = e => { if (p && p.d < 6 && p.o && e.type === 'pointerup') v.clic?.(p.o.userData.prise); p = null; };
    c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
    c.addEventListener('keydown', e => {
      const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (!k) return;
      v.lacet += k[0]; v.tangage = Math.max(.08, Math.min(1.4, v.tangage + k[1])); e.preventDefault();
    });
  }
  // la caméra suit la souris et le défilement ; ap = carte de projet survolée
  const souris = { x: 0, y: 0, X: 0, Y: 0 }; let ap = null;
  if (!calme && matchMedia('(pointer: fine)').matches) addEventListener('pointermove', e => { souris.X = e.clientX / innerWidth * 2 - 1; souris.Y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  function dessiner(v, dt, t, vers = v) {
    const c = vers.c, x = vers.x, w = Math.round(c.clientWidth * DPR), h = Math.round(c.clientHeight * DPR); if (!w || !h) return;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    let lacet = v.lacet, tangage = v.tangage, zoom = 1;
    if (!calme) {
      const b = c.getBoundingClientRect(), s = Math.max(-.8, Math.min(.8, (b.top + b.height / 2) / innerHeight - .5)), e = 1 - doux(Math.min(1, vers.nee / 1.5));
      lacet += souris.x * .17 + s * .55 + e * 1.1 + (vers === v ? 0 : Math.sin(vers.nee * .45) * .45); tangage = Math.max(.08, Math.min(1.45, tangage + souris.y * .07 + e * .25)); zoom = 1 + e * .45;
    }
    if (w > RW || h > RH) { RW = Math.max(w, RW); RH = Math.max(h, RH); rendu.setSize(RW, RH, false); }
    if (dt) { v.gens = v.gens.filter(g => !g.next(dt).done); v.maj(dt, t); }
    const o = recettes[v.el.dataset.s].vue, a = w / h, re = v.recul || 0, d = o.dist * zoom * (1 + .5 * re) * Math.max(1, (o.large || 1.4) / a), q = [o.cible[0], o.cible[1] + 6 * re, o.cible[2]], cp = Math.cos(tangage);
    v.cam.aspect = a; v.cam.position.set(q[0] + d * cp * Math.sin(lacet), q[1] + d * Math.sin(tangage), q[2] + d * cp * Math.cos(lacet));
    v.cam.lookAt(...q); v.cam.updateProjectionMatrix();
    rendu.setViewport(0, RH - h, w, h); rendu.setScissor(0, RH - h, w, h); rendu.clear(); rendu.render(v.sc, v.cam);
    x.clearRect(0, 0, w, h); x.drawImage(rendu.domElement, 0, 0, w, h, 0, 0, w, h);
  }
  function pret() {
    try { rendu = new T.WebGLRenderer({ antialias: true, alpha: true }); }
    catch { document.querySelectorAll('.v3').forEach(e => e.classList.add('sans3d')); return; }
    studio = eclairage(); rendu.toneMapping = T.ACESFilmicToneMapping; rendu.toneMappingExposure = .86; rendu.setPixelRatio(1); rendu.outputEncoding = T.sRGBEncoding; rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFSoftShadowMap;
    rendu.setScissorTest(true); rendu.setClearColor(0, 0);
    const vus = new Set(), oeil = new IntersectionObserver(l => l.forEach(e => e.isIntersecting ? vus.add(e.target) : vus.delete(e.target)), { rootMargin: '80px' });
    document.querySelectorAll('.v3').forEach(e => oeil.observe(e));
    let av = performance.now();
    const tour = n => {
      const reel = Math.min(.4, (n - av) / 1000), dt = Math.min(.05, reel); av = n; if (vus.size || ap) adapter(reel * 1000);
      for (const k of ['x', 'y']) souris[k] += (souris[k.toUpperCase()] - souris[k]) * Math.min(1, dt * 4);
      for (const e of vus) { const v = vues[e.dataset.s]; if (!v?.sc) { creer(e); continue; } v.nee += reel; dessiner(v, dt, n / 1000); }
      if (ap) {
        const v = vues[ap.nom]; if (!v?.sc) creer(document.querySelector(`.v3[data-s="${ap.nom}"]`));
        else { ap.nee += reel; dessiner(v, vus.has(v.el) ? 0 : dt, n / 1000, ap); ap.fait?.(); ap.fait = null; }
      }
      requestAnimationFrame(tour);
    };
    requestAnimationFrame(tour);
  }

  /* ---------- 0. carte de la pédale : modules empilés et liaisons ---------- */
  recettes.carte = {
    vue: { cible: [0, 2.8, .4], dist: 60, lacet: -.3, tangage: .84, large: 1.42, ombre: .26 },
    faire(sc, v) {
      const noir = mat(NOIR, .5), alu = mat('#d2d5da', .28, .7), or = mat('#d8b04a', .35, .6), top = 2.1;
      sc.add(pave(30, .5, 19, 1, mat('#0c4a35', .5), 0, 1.6, 0, .08));
      for (const x of [-13.8, 13.8]) for (const z of [-8.3, 8.3]) sc.add(cyl(.62, .08, or, x, top + .03, z), cyl(.5, 1.6, alu, x, .8, z));
      const ecrit = (s, h, x, z, c = '#e9f5ee') => { const t = texte(s, h, c); t.position.set(x, top + .05, z); sc.add(t); };
      // pistes : une couleur par liaison, un point lumineux suit le signal
      const L = {}, piste = (id, ...pts) => {
        const l = L[id] ||= { m: new T.MeshStandardMaterial({ color: lin('#1d7a57'), emissive: lin('#ffc400'), emissiveIntensity: 0, roughness: .4 }), p: [] };
        const d = []; let s = 0;
        for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, e] = pts[i], n = Math.hypot(c - a, e - b), o = boite(n + .26, .07, .26, l.m, (a + c) / 2, top + .02, (b + e) / 2); o.rotation.y = -Math.atan2(e - b, c - a); o.userData.plat = 1; sc.add(o); d.push([s, n, a, b, c, e]); s += n; }
        const o = M(new T.SphereGeometry(.3, 16, 12), new T.MeshBasicMaterial({ color: '#fff6cf', toneMapped: false })); o.visible = false; o.userData.plat = 1; sc.add(o);
        l.p.push({ o, s, va(k) { const q = k * s, f = d.find(g => q <= g[0] + g[1]) || d[d.length - 1], r = (q - f[0]) / f[1]; o.position.set(mix(f[2], f[4], r), top + .28, mix(f[3], f[5], r)); } });
      };
      piste('i2s', [-13, -4.4], [-9.6, -4.4], [-8.4, -3.2], [-6.6, -3.2]); piste('i2s', [4.4, -4.4], [6, -6.9], [11.2, -6.9], [13, -5]);
      piste('i2c', [-6.4, -1.1], [-6.4, .5], [2.8, .5], [2.8, -1.1]);
      piste('uart', [4.4, -3.3], [7.4, -3.3]); piste('uart', [4.4, -2.3], [7.4, -2.3]);
      [-10.4, -5.2, 0, 5.2, 10.4].forEach((x, i) => piste('adc', [x, 3.6], [x, 2.6 - Math.abs(i - 2) * .55], [-5 + i * 1.7, 2.6 - Math.abs(i - 2) * .55], [-5 + i * 1.7, -1]));
      // modules : ils se soulèvent dans la vue éclatée
      const mods = [], module = (id, x, z, haut, ...o) => { const g = G(...o); g.position.set(x, top, z); g.userData.prise = id; g.userData.h = haut; sc.add(g); mods.push(g); return g; };
      const sur = (g, s, h, x, y, z, c = '#fff') => { const t = texte(s, h, c); t.position.set(x, y, z); g.add(t); };
      const broches = (n, w, z, y, h = .7) => [...Array(n)].map((_, i) => boite(.2, h, .2, or, -w / 2 + i * w / (n - 1), y, z));
      const te = module('adc', -1.2, -2.8, 2.6, pave(12.2, .32, 3.7, .2, mat('#1f6b52', .4), 0, .75, 0, .05), pave(2.6, .4, 2.6, .12, noir, .6, 1.07, 0, .05), pave(1.5, .7, 1.7, .2, alu, -5.6, 1.05, 0, .08), pave(1.7, .3, 1.8, .1, alu, 5.2, 1.05, 0, .05), boite(.7, .3, .5, BLANC, 3.4, 1.2, 0), ...broches(22, 11.4, -1.6, .4), ...broches(22, 11.4, 1.6, .4));
      sur(te, 'Teensy 4.1', 1, 3.6, 1.09, 1.15);
      const au = module('i2s', -3.7, -2.8, 6.4, pave(6.6, .32, 3.7, .2, mat('#1d4fa8', .4), 0, 2.15, 0, .05), pave(1.5, .3, 1.5, .08, noir, -.6, 2.47, -.2, .04), pave(1.5, .9, 1.5, .1, noir, 2.4, 2.47, -.3, .05), boite(.3, .28, .5, or, -2.4, 2.6, -.8), boite(.3, .28, .5, or, -2.4, 2.6, .1), ...broches(12, 6, -1.6, 1.7, .9), ...broches(12, 6, 1.6, 1.7, .9));
      sur(au, 'Audio Shield', 1.1, .1, 2.49, 1.15);
      const es = module('uart', 9.6, -2.8, 3.4, pave(4.6, .32, 4.2, .2, noir, 0, .75, 0, .05), pave(2.3, .45, 2.3, .1, alu, -.3, 1.07, -.5, .05), pave(1.1, .5, 1.5, .18, alu, 2, 1.05, 0, .06), ...broches(8, 3.8, -1.9, .4), ...broches(8, 3.8, 1.9, .4));
      sur(es, 'ESP32-C3', 1.1, -.1, 1.09, 1.35); const led = lampe('#2f8bff'); es.add(boite(.35, .2, .3, led, 1.6, 1.15, -1.5));
      [['Delay', '#2f6a86'], ['Écho', '#d29a2f'], ['Réverb', '#3c7d68'], ['Saturation', '#a3281c'], ['Volume', '#2b2e34']].forEach(([n, c], i) => {
        const x = -10.4 + i * 5.2; module('adc', x, 5, 1.8, pave(2.7, 1, 2.7, .2, alu, 0, .1, 0, .08), cyl(.42, 1.1, alu, 0, 1.6, 0), cyl(1.15, 1.2, c, 0, 2.3, 0, 1.02), boite(.16, .08, .95, BLANC, 0, 2.94, -.5)); ecrit(n, 1.25, x, 7.7);
      });
      for (const [s, z] of [[-1, -4.4], [1, -4.4]]) { const g = module('i2s', s * 14, z, 1.6, pave(3.4, 2.2, 3, .3, noir, 0, .1, 0, .12)); const b = cyl(.75, 1.4, alu, s * 2.3, 1.2, 0); b.rotation.z = PI / 2; g.add(b); }
      ecrit('Entrée', 1.2, -12.2, -1.4); ecrit('Sortie', 1.2, 12.6, -.2);
      const noms = ['i2s', 'i2c', 'adc', 'uart']; v.actif ||= 'i2s'; let age = 0, fige = calme, e = 0;
      v.suivre = id => { v.actif = id; fige = true; age = 0; v.info?.(id); }; v.clic = v.suivre; v.info?.(v.actif);
      return (dt, t) => {
        if (v.pause) dt = 0; age += dt;
        if (!fige && age > 4) { age = 0; v.actif = noms[(noms.indexOf(v.actif) + 1) % 4]; v.info?.(v.actif); }
        e = calme ? +!!v.eclate : e + ((v.eclate ? 1 : 0) - e) * Math.min(1, dt * 4); v.recul = e * .3;
        for (const g of mods) g.position.y = top + g.userData.h * e;
        led.emissiveIntensity = v.actif === 'uart' ? 1.4 : .1;
        for (const id of noms) { const on = v.actif === id; L[id].m.emissiveIntensity = on ? 1.5 : 0; for (const p of L[id].p) { p.o.visible = on && !calme; p.k = ((p.k || 0) + dt * 7 / p.s) % 1; p.va(p.k); } }
      };
    }
  };

  /* ---------- 1. cellule de tri : deux Ned2, convoyeur, boîte réelle ---------- */
  function ned2() {
    const g = G(), tour = G(), L1 = 22, L2 = 24, H = 17, W = 13, noir = mat(NOIR, .5), bleu = mat(BLEU, .38), alu = mat('#c4c8ce', .32, .55);
    g.add(pave(16, 9, 16, 3, bleu), M(new T.TorusGeometry(6.6, .42, 12, 48).rotateX(PI / 2), Object.assign(lampe('#1fe0b0'), { emissiveIntensity: .9 }), 0, 9.3, 0), boite(7, 1.7, .2, noir, 0, 3.4, 8));
    tour.position.y = 9.2; tour.add(cyl(6.1, 2.6, noir, 0, 1.3, 0), vis(5.2, 8, 2.65));
    const nom = texte('Ned2', 2.1, '#fff', true); nom.position.set(0, 6.3, 8.03); g.add(nom, pave(16.8, .7, 16.8, 3.2, noir), boite(.3, 1, .12, '#e8b21a', 5, 3.4, 8.1));
    for (const z of [-3.9, 3.9]) { const j = gelule(7.8, 4.6, 2, bleu, z); j.rotation.z = PI / 2; j.position.y = 1.4; tour.add(j); }
    const a = G(couche(cyl(3.7, 9.4, noir)), gelule(L1, 4.3, 5.4, bleu), couche(cyl(2.9, 5.9, noir, L1 * .5, 0, 0)));
    for (const [o, x, R, z] of [[a, 0, 2.9, 4.72], [a, L1 * .5, 2.2, 2.97]]) for (const s of [1, -1]) { const k = couche(vis(R, 6, 0, .26)); k.position.set(x, 0, s * z); o.add(k); }
    const b = G(couche(cyl(3.9, 7.4, noir)), gelule(6, 3.9, 5.8, bleu)), t = cyl(2, L2 - 5, alu, (L2 + 4) / 2, 0, 0); t.rotation.z = PI / 2; b.add(t, couche(cyl(2.9, 5.2, bleu, L2, 0, 0)));
    const p = G(cyl(2.3, 4, bleu, 0, -2.6, 0), cyl(2.6, 1.5, noir, 0, -5.2, 0), cyl(2.36, .35, alu, 0, -4.3, 0), couche(cyl(.62, 1, mat('#2c3a55', .1), 0, -7, 4.4)), pave(8, 2.4, 3.6, .8, noir, 0, -8.2, 0), boite(2.2, 2, 2.4, noir, 0, -7, 3)), m1 = boite(.9, 5, 2, noir, 0, -10.6, 0), m2 = m1.clone(); p.add(m1, m2);
    a.position.y = H - 9.2; tour.add(a, b, p); g.add(tour);
    const r = { g, a: PI / 2, r: 24, y: 20, pince: 1, H };
    r.maj = () => {
      const h = H - 9.2, Y = r.y + W - H, [s, e] = ik(r.r, Y, L1, L2); a.rotation.z = s; b.position.set(L1 * Math.cos(s), h + L1 * Math.sin(s), 0); b.rotation.z = e;
      p.position.set(r.r, h + Y, 0); p.rotation.y = r.a; tour.rotation.y = -r.a; m1.position.x = -(m2.position.x = 2.5 + r.pince * 1.1);
    };
    r.tcp = () => [g.position.x + r.r * Math.cos(r.a), r.y, g.position.z + r.r * Math.sin(r.a)];
    r.vers = function* (x, y, z, s) {
      const dx = x - g.position.x, dz = z - g.position.z, d = [r.a, r.r, r.y]; let A = Math.atan2(dz, dx); if (A < -PI / 2) A += 2 * PI; const R = Math.hypot(dx, dz);
      yield* anime(s, k => { r.a = mix(d[0], A, k); r.r = mix(d[1], R, k); r.y = mix(d[2], y, k); });
    };
    r.serre = function* (v) { const d = r.pince; yield* anime(.22, k => r.pince = mix(d, v, k)); };
    r.maj(); return r;
  }
  recettes.cellule = {
    vue: { cible: [-1, 11, 0], dist: 158, lacet: .16, tangage: .46, large: 1.62, ombre: .22 },
    faire(sc, v) {
      const r3 = ned2(), r1 = ned2(); r3.g.position.set(-20, 0, -10); r1.g.position.set(15, 0, -10); r3.a = 2.4; sc.add(r3.g, r1.g);
      const noir = mat(NOIR, .7), alu = mat('#c9ccd1', .35, .5);
      // zone de travail avec ses quatre repères de vision
      const zx = -47, zz = -4; sc.add(pave(25, 1, 25, 1.5, noir, zx, 0, zz), pave(20.5, .35, 20.5, .6, mat('#fdfdfc'), zx, .95, zz, .1));
      for (const a of [-1, 1]) for (const b of [-1, 1]) { [[1.7, '#fff'], [1.25, NOIR], [.8, '#fff'], [.38, NOIR]].forEach(([r, c], i) => sc.add(cyl(r, .1, c, zx + a * 10.9, 1.02 + i * .06, zz + b * 10.9))); }
      // convoyeur
      sc.add(pave(57, 3.6, 11.5, .4, alu, 2.5, 1.4, 16), pave(56, 1, 9, .4, noir, 2.5, 4.6, 16, .3)); for (const x of [-22, 27]) sc.add(boite(5, 1.6, 13, noir, x, .8, 16));
      sc.add(boite(5, 4.4, 4, noir, 33, 3.6, 9), couche(cyl(1.6, 3, alu, 33, 3.6, 12)));
      const traits = [...Array(8)].map((_, i) => { const o = boite(.25, .04, 8.2, mat('#3a3e45'), 0, 5.62, 16); o.userData.x = i * 7; sc.add(o); return o; });
      // boîte « Boite 2027 » : vrai STL, retourné comme sur la cellule
      const bx = 44, bz = -5, B = M(stl('boite', (x, y, z) => [(x - 100) / 10, (54 - z) / 10, (y - 110) / 10]), mat('#2b2e34', .75), bx, 0, bz); sc.add(B);
      const rang = { rouge: -7.3, vert: 0, bleu: 7.3 }; for (const c in rang) sc.add(boite(4.4, .12, 1.7, COUL[c], bx, 5.45, bz + rang[c]));
      const gC = stl('carre', (x, y, z) => [(x - 20) / 10, (z - 6) / 10, (20 - y) / 10]), gR = stl('cercle', (x, y, z) => [(x - 20) / 10, (z - 6) / 10, (20 - y) / 10]);
      const P = [], ordre = ['carré bleu', 'rond vert', 'rond rouge', 'carré rouge', 'rond bleu', 'carré vert'];
      ordre.forEach((n, i) => {
        const [f, c] = n.split(' '), o = M(f === 'rond' ? gR : gC, mat(COUL[c], .5)); o.userData.prise = n;
        const p = { n, o, x0: zx + (i % 3 - 1) * 6.6, z0: zz + (i < 3 ? -4 : 4), hx: bx + (f === 'rond' ? 5 : -5), hz: bz + rang[c], etat: 'zone' };
        o.position.set(p.x0, 1.9, p.z0); sc.add(o); P.push(p);
      });
      const file = []; let tapis = 0, tries = 0; v.pause = calme;
      const suit = (r, p) => { const q = r.tcp(); p.o.position.set(...q); };
      const dire = () => v.info?.(tries, P);
      v.demander = n => { const p = P.find(q => q.n === n); if (p?.etat === 'zone' && !file.includes(p)) { file.push(p); v.pause = false; dire(); } };
      v.clic = v.demander; v.attente = n => file.some(p => p.n === n);
      v.run((function* () {                                   // robot 3 : vision et prise
        yield; for (; ;) {
          const p = file.shift() || P.find(q => q.etat === 'zone');
          if (!p) { if (P.every(q => q.etat === 'boite')) { yield* attendre(2.5); yield* anime(.4, k => P.forEach(q => q.o.scale.setScalar(1 - k + .001))); P.forEach(q => { q.o.position.set(q.x0, 1.9, q.z0); q.etat = 'zone'; }); tries = 0; dire(); yield* anime(.4, k => P.forEach(q => q.o.scale.setScalar(k))); } yield* attendre(.1); continue; }
          p.etat = 'prise'; dire(); yield* r3.vers(p.x0, 12, p.z0, .9); yield* r3.vers(p.x0, 1.9, p.z0, .5); yield* r3.serre(0); p.tenu = r3;
          yield* r3.vers(p.x0, 13, p.z0, .5); yield* r3.vers(-21, 13, 16, .9); while (P.some(q => q.etat === 'tapis' && q.o.position.x < -13)) yield;
          yield* r3.vers(-21, 6.3, 16, .4); p.tenu = null; p.etat = 'tapis'; yield* r3.serre(1); yield* r3.vers(-21, 13, 16, .4);
        }
      })());
      v.run((function* () {                                   // robot 1 : reprise et rangement
        yield; for (; ;) {
          const p = P.find(q => q.etat === 'tapis' && q.o.position.x >= 15); if (!p) { yield; continue; }
          p.etat = 'reprise'; yield* r1.vers(15, 13, 16, .4); yield* r1.vers(15, 6.3, 16, .4); yield* r1.serre(0); p.tenu = r1;
          yield* r1.vers(15, 15, 16, .5); yield* r1.vers(p.hx, 15, p.hz, .95); yield* r1.vers(p.hx, 6.6, p.hz, .4); p.tenu = null; v.run(r1.serre(1));
          yield* anime(.28, k => p.o.position.y = mix(6.6, .7, k)); p.etat = 'boite'; tries++; dire(); yield* r1.vers(p.hx, 15, p.hz, .35); yield* r1.vers(15, 14, 16, .7);
        }
      })());
      const gens = v.gens; v.gens = []; dire();
      return dt => {
        if (v.pause) dt = 0; if (dt) { gens.push(...v.gens.splice(0)); for (let i = gens.length; i--;) if (gens[i].next(dt).done) gens.splice(i, 1); }
        const s = P.filter(q => q.etat === 'tapis').sort((a, b) => b.o.position.x - a.o.position.x); let max = 15;
        for (const p of s) { p.o.position.x = Math.min(max, p.o.position.x + 13 * dt); max = p.o.position.x - 5.5; }
        if (!s.length || s[0].o.position.x < 15) tapis += 13 * dt;
        traits.forEach(o => o.position.x = -25 + (o.userData.x + tapis) % 56); P.forEach(p => p.tenu && suit(p.tenu, p)); r3.maj(); r1.maj();
      };
    }
  };

  /* ---------- 2. pédale d'effets ---------- */
  recettes.pedale = {
    vue: { cible: [0, 1.6, .3], dist: 40, lacet: -.36, tangage: .86, large: 1.25, ombre: .24 },
    faire(sc, v) {
      const E = v.etat, corps = mat('#a81f16', .28), noir = mat(NOIR, .5), alu = mat('#d5d8dd', .25, .75);
      sc.add(pave(15, 3.6, 11.5, 1.1, corps, 0, .3, 0, .4)); for (const x of [-5.8, 5.8]) for (const z of [-4.2, 4.2]) sc.add(cyl(.8, .4, noir, x, .2, z));
      const top = 3.9, B = {};
      const pot = (id, x, z, r, c, nom) => {
        const g = G(cyl(r * 1.05, .25, noir, 0, .12, 0), cyl(r, 1.15, c, 0, .75, 0, r * .9), cyl(r * .72, .12, '#f4efe4', 0, 1.37, 0), boite(.16, .1, r * .85, NOIR, 0, 1.45, -r * .42));
        g.position.set(x, top, z); g.userData.prise = id; const t = texte(nom, .82); t.position.set(x, top + .02, z + r + .62); sc.add(g, t); B[id] = g;
      };
      pot('delay', -5.25, .3, .98, '#2f6a86', 'Delay'); pot('echo', -1.75, .3, .98, '#d29a2f', 'Écho'); pot('reverb', 1.75, .3, .98, '#3c7d68', 'Réverb'); pot('saturation', 5.25, .3, .98, '#7a1f16', 'Saturation');
      pot('volume', 5.1, -3.5, 1.15, '#2b2e34', 'Volume');
      const ec = toile(512, 170, (x, a, b) => { x.fillStyle = '#bfe05a'; x.fillRect(0, 0, 512, 170); x.fillStyle = '#1d2a08'; x.font = '600 58px "IBM Plex Mono",Consolas,monospace'; x.fillText(a, 22, 70); x.fillText(b, 22, 142); });
      const e = new T.Mesh(new T.PlaneGeometry(6.4, 2.12), new T.MeshBasicMaterial({ map: ec.t, toneMapped: false })); e.rotation.x = -PI / 2; e.position.set(-2.9, top + .33, -3.6); e.userData.plat = 1; sc.add(pave(7.2, .3, 2.9, .2, noir, -2.9, top, -3.6, .08), e);
      const L = ['#ff2a1c', '#ffc21c', '#29d14a'].map((c, i) => { const m = lampe(c); sc.add(M(new T.SphereGeometry(.34, 20, 14), m, 2.1, top + .1, -4.5 + i * .95)); return m; });
      const pied = (id, x, nom) => { const g = G(cyl(1, .3, alu, 0, .15, 0), cyl(.62, 1, alu, 0, .7, 0, .56)); g.position.set(x, top, 3.6); g.userData.prise = id; const t = texte(nom, .8); t.position.set(x, top + .02, 5.05); sc.add(g, t); return g; };
      const sq = pied('sq', -3.6, '8 bits'), jeu = pied('jouer', 3.6, 'Jouer');
      for (const s of [-1, 1]) { const j = cyl(.75, 2.6, alu, s * 8.4, 2, -1.6); j.rotation.z = PI / 2; const k = cyl(.95, 2.4, noir, s * 10.4, 2, -1.6); k.rotation.z = PI / 2; sc.add(j, k, cable([[s * 11.4, 2, -1.6], [s * 14, 1.6, -2], [s * 16.5, .35, -5], [s * 17, .35, -11], [s * 22, .35, -18]], .34, noir)); }
      v.glisse = (id, dx, dy) => { if (!(id in E) || id === 'sq') return false; v.regle(id, Math.max(0, Math.min(1, E[id] - dy * .007 + dx * .004))); return true; };
      v.clic = id => { if (id === 'sq') v.regle('sq', !E.sq); if (id === 'jouer') v.jouer(); };
      let av = '';
      return () => {
        for (const id in B) B[id].rotation.y = -(E[id] - .5) * 5.2;
        const n = ['delay', 'echo', 'reverb', 'saturation'].filter(k => E[k] > .02).length + (E.sq ? 1 : 0), p = x => String(Math.round(E[x] * 100)).padStart(3);
        [n === 0, n > 1, n === 1].forEach((on, i) => L[i].emissiveIntensity = on ? 1.1 : 0); sq.position.y = top - (E.sq ? .25 : 0); jeu.position.y = top - (v.joue ? .25 : 0);
        const s = `D${p('delay')} E${p('echo')} R${p('reverb')}|S${p('saturation')} V${p('volume')} ${E.sq ? '8BIT' : '    '}`; if (s !== av) { av = s; ec.dessine(...s.split('|')); }
      };
    }
  };

  /* ---------- 3. ligne supervisée par le MES ---------- */
  recettes.mes = {
    vue: { cible: [1, 11.5, 0], dist: 98, lacet: -.42, tangage: .4, large: 1.35, ombre: .2 },
    faire(sc, v) {
      const E = v.etat, noir = mat(NOIR, .6), alu = mat('#cfd3d8', .35, .45), bl = mat(BLANC, .5), bleu = mat(BLEU, .4);
      sc.add(pave(44, 2.6, 8, .4, alu, -2, 4, 0), pave(43.4, .7, 6.4, .3, noir, -2, 6.4, 0, .2)); for (const x of [-20, -2, 16]) for (const z of [-3, 3]) sc.add(boite(1.2, 4, 1.2, noir, x, 2, z));
      // presse
      for (const z of [-5.4, 5.4]) for (const x of [-9.4, -2.6]) sc.add(pave(1.5, 17, 1.5, .3, bl, x, 0, z)); sc.add(pave(9, 5, 13, .8, bleu, -6, 16.5, 0)); const vr = G(cyl(1.2, 8, alu, 0, 4, 0), pave(5, 1.4, 5, .5, noir, 0, -.7, 0)); sc.add(vr); vr.position.set(-6, 13, 0);
      const chaud = M(new T.CylinderGeometry(2.2, 2.2, .5, 32), lampe('#ff5a1c'), -6, 11.9, 0);
      // trémie de matière première
      const tr = new T.MeshStandardMaterial({ color: lin('#dfe8f5'), transparent: true, opacity: .38, roughness: .1, side: T.DoubleSide }), tm = M(new T.CylinderGeometry(4, 4, 9, 40, 1, true), tr, -18, 20, 0); tm.userData.plat = 1;
      const niv = cyl(3.75, 8.8, BOULEAU, -18, 20, 0); sc.add(tm, niv, cyl(1, 5, alu, -18, 13.2, 0, 4), boite(1, 15, 1, noir, -21.4, 7.5, -4.6), boite(1, 15, 1, noir, -14.6, 7.5, -4.6), boite(8, 1, 1, noir, -18, 15, -4.6));
      // contrôle qualité
      sc.add(boite(1, 14, 1, noir, 6, 7, -5), boite(1, 1, 6, noir, 6, 13.6, -2.4), pave(2.4, 2.4, 3, .4, noir, 6, 11.4, 0)); const oeil = lampe('#3aa0ff'); sc.add(cyl(.7, .4, oeil, 6, 11.3, 0));
      const pous = boite(3.4, 1.6, 1, bleu, 13, 8.2, -4.4); sc.add(pous, boite(4.5, 6, 2, noir, 13, 5, -7));
      const bac = (x, z, c) => { const m = mat(c, .5); return G(boite(9, .4, 9, m, x, .2, z), boite(9, 5, .4, m, x, 2.5, z - 4.4), boite(9, 5, .4, m, x, 2.5, z + 4.4), boite(.4, 5, 9, m, x - 4.4, 2.5, z), boite(.4, 5, 9, m, x + 4.4, 2.5, z)); };
      sc.add(bac(25.5, 0, VERT), bac(13, 10.5, ROUGE));
      // colonne lumineuse
      sc.add(cyl(.5, 6, alu, -6, 24.5, 0)); const feux = [VERT, JAUNE, ROUGE].map((c, i) => { const m = lampe(c); sc.add(cyl(1.3, 2, m, -6, 26.6 + i * 2.1, 0)); return m; });
      const ps = [], gP = new T.CylinderGeometry(1.9, 1.9, 1.3, 32); let att = 0, ram = 0; sc.add(chaud);
      return (dt, t) => {
        const ar = E.arret, marche = !ar && E.matiere > 0 && !(calme && !E.force); feux[0].emissiveIntensity = marche && E.temp <= 70 ? 1 : 0; feux[1].emissiveIntensity = E.temp > 70 ? 1 : 0; feux[2].emissiveIntensity = ar ? (calme ? 1 : .5 + .5 * Math.sin(t * 7)) : 0;
        chaud.material.emissiveIntensity = Math.max(0, (E.temp - 40) / 80); niv.scale.y = Math.max(.01, E.matiere / 100); niv.position.y = 15.6 + 4.4 * niv.scale.y;
        if (!marche) return; const d = dt * 7;
        if ((att -= dt) <= 0) { att = 1.5; const o = M(gP, mat('#d8a45a', .5), -18, 7.75, 0); o.castShadow = true; sc.add(o); ps.push({ o, nc: false, t: 0 }); v.matiere?.(); }
        let pr = 0;
        for (const p of [...ps]) {
          const q = p.o.position;
          if (p.fin) { p.t += dt; q.y -= 22 * p.t * dt; if (p.nc) { q.z += 9 * dt; } else q.x += 7 * dt; if (q.y < 1.2) { sc.remove(p.o); ps.splice(ps.indexOf(p), 1); } continue; }
          q.x += d; const u = Math.abs(q.x + 6); if (u < 3) pr = Math.max(pr, 1 - u / 3); if (q.x > -6 && !p.vu) { p.vu = 1; p.o.scale.y = .7; q.y = 7.55; p.o.material = mat(BLEU, .4); }
          if (q.x > 6 && !p.ctl) { p.ctl = 1; if (E.defaut > 0) { E.defaut--; p.nc = true; p.o.material = mat(ROUGE, .4); } oeil.emissiveIntensity = 1.4; }
          if (p.nc && q.x > 12) { p.fin = 1; ram = 1; v.piece?.(false); } else if (q.x > 20.5) { p.fin = 1; v.piece?.(true); }
        }
        oeil.emissiveIntensity *= .93; ram *= .9; pous.position.z = -4.4 + 5 * ram; vr.position.y = 13 - 3.6 * doux(pr);
      };
    }
  };

  /* ---------- 4. mini perceuse : pièces imprimées réelles ---------- */
  recettes.perceuse = {
    vue: { cible: [0, 8.5, 9], dist: 74, lacet: .95, tangage: .26, large: 1.35 },
    faire(sc, v) {
      const k = .1, bl = mat(BLEU, .45), cl = mat(BLANC, .55), noir = mat(NOIR, .5), alu = mat('#c9ccd1', .3, .7), D = [0, -34, 0];
      const socle = M(stl('base', (x, y, z) => [(x - 60) * k, y * k, (z - 60) * k]), cl), rot = G(), pl = M(stl('plateau', (x, y, z) => [(x - 51.5) * k, y * k, (z - 51.5) * k]), bl); rot.position.y = 5; rot.add(pl);
      const plan = G(); plan.rotation.y = PI / 2; rot.add(plan);           // plan de travail des bras
      const seg = (n, m) => M(stl(n, (x, y, z) => [(x - 28) * k, (y - 21) * k, (z - 7.9) * k]), m), axe = z => couche(cyl(1.15, .5, noir, 0, 0, z));
      const b2 = G(seg('bras2', cl), axe(.7)), b1 = G(seg('bras1', bl), axe(.7)), sp = G(M(stl('support', (x, y, z) => [(x - 23.2) * k, (y - 21) * k, (z - 23.5) * k]), cl), axe(-.7));
      const foret = G(cyl(1.32, 5, noir, 0, 0, 0), cyl(.7, 1.2, alu, 0, -3.1, 0, 1.1), cyl(.18, 3.4, alu, 0, -5.2, 0)); foret.rotation.z = PI / 2; foret.position.set(0, 6.8, .15); sp.add(foret);
      const ax = 1.23, ay = 4.68, zb = .3; plan.add(b2, b1, sp); sc.add(socle, rot);
      const cale = pave(12, 1.4, 14, .4, BOULEAU, 0, 0, 0), trous = []; sc.add(cale); cale.position.set(0, 0, 18.5);
      for (const z of [-3.6, 0, 3.6]) { const o = cyl(.32, .06, NOIR, z, 1.42, 18.5 + (z ? -.3 : 0)); o.visible = false; o.userData.plat = 1; sc.add(o); trous.push(o); }
      // l'avant du robot regarde +z : l'angle 0 vise la cale
      let r = 11.7, h = 9, ec = 0, w = 0; v.angle = 0; v.eclate = false; v.occupe = false;
      v.percer = () => { if (v.occupe) return; v.occupe = true; v.eclate = false; v.run(cycle()); };
      function* cycle() {
        yield; trous.forEach(o => o.visible = false);
        for (const o of trous) {
          const x = o.position.x, z = o.position.z, a0 = v.angle, a1 = Math.atan2(x, z) + .45 / Math.hypot(x, z), r0 = r, r1 = Math.hypot(x, z) - 6.8; w = 30;
          yield* anime(.8, q => { v.angle = mix(a0, a1, q); r = mix(r0, r1, q); }); yield* anime(.7, q => h = mix(9, 7.4, q)); o.visible = true; yield* anime(.5, q => h = mix(7.4, 9, q));
        }
        w = 0; v.occupe = false; v.fini?.();
      }
      if (!calme) v.percer();
      return dt => {
        ec += ((v.eclate ? 1 : 0) - ec) * Math.min(1, dt * 5); v.recul = ec; rot.rotation.y = PI + v.angle; foret.rotation.x += w * dt;
        const [s, e] = ik(r - ax, h - 5 - ay, 12, 12), P = (o, x, y, z, a) => { o.position.set(x, y, z); o.rotation.z = a; };
        // repère du plan : x local = direction de travail
        P(b2, ax, ay + ec * 5, zb + ec * 3, s - PI / 2); P(b1, ax + 12 * Math.cos(s), ay + 12 * Math.sin(s) + ec * 7, zb + 1.25 + ec * 8, e - PI / 2); P(sp, r + ec * 5, h - 5 + ec * 4, zb - ec * 2, -PI / 2);
        rot.position.y = 5 + ec * 4;
      };
    }
  };

  /* ---------- 5. drone ---------- */
  recettes.drone = {
    vue: { cible: [0, 7, 0], dist: 84, lacet: .55, tangage: .42, large: 1.4 },
    faire(sc, v) {
      const d = G(), car = mat('#2a2d33', .4, .2), alu = mat('#d0a060', .3, .6), hel = []; sc.add(d); v.vol = !calme;
      d.add(pave(8, .5, 12, 1.2, car, 0, 0, 0, .15), pave(7, .5, 10, 1.2, car, 0, 3, 0, .15)); for (const x of [-2.8, 2.8]) for (const z of [-4, 4]) d.add(cyl(.3, 2.8, alu, x, 1.7, z));
      d.add(pave(4.2, 2.4, 8.4, .4, JAUNE, 0, 3.5, 0), boite(4.3, 2.5, 1, NOIR, 0, 4.7, 1.6), pave(4.4, .3, 4.4, .2, VERT, 0, 1, 0, .05), pave(3, 2.4, 1.2, .3, NOIR, 0, .7, 6.2), couche(cyl(.75, .8, '#46505e', 0, 1.9, 7.2)), pave(2.6, .8, 2.6, .3, BLANC, 0, 5.9, -2.8));
      const a = texte('ESP32-S3', .9, '#fff', true); a.position.set(2.13, 4.7, -1.6); a.rotation.set(0, PI / 2, 0); d.add(a);
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z], i) => {
        const b = gelule(17, 1.25, .8, car); b.rotation.set(-PI / 2, 0, Math.atan2(-z, x)); b.position.y = .4; d.add(b); const X = x * 12, Z = z * 12, h = G(); h.position.set(X, 3.6, Z);
        for (const s of [0, PI]) { const p = M(new T.BoxGeometry(7.2, .12, 1.15), mat(z > 0 ? ROUGE : NOIR, .4), 0, 0, 0); p.geometry.translate(3.6, 0, 0); p.rotation.set(.2, s, 0, 'YXZ'); h.add(p); } h.add(cyl(.55, .8, alu, 0, .1, 0));
        const fl = M(new T.CircleGeometry(7.2, 48).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: lin(z > 0 ? ROUGE : NOIR), transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }), X, 3.66, Z); fl.userData.plat = 1;
        d.add(cyl(1.6, 1.8, NOIR, X, 1.6, Z), cyl(1.65, .7, alu, X, 2.7, Z), h, fl, cyl(.3, 3.4, NOIR, X, -1.3, Z)); hel.push({ h, fl, s: i % 3 ? 1 : -1 });
      });
      let g = 0; return (dt, t) => { g += ((v.vol ? 1 : 0) - g) * Math.min(1, dt * 1.6); hel.forEach(o => { o.h.rotation.y += o.s * g * 34 * dt; o.fl.material.opacity = g * .13; }); d.position.y = 3 + g * (7 + Math.sin(t * 1.4)); d.rotation.z = g * .05 * Math.sin(t * 1.1); d.rotation.x = g * .05 * Math.cos(t * .9); };
    }
  };

  /* ---------- 6. entrepôt automatisé ---------- */
  recettes.entrepot = {
    vue: { cible: [-2, 10, -2], dist: 92, lacet: -.45, tangage: .34, large: 1.5 },
    faire(sc, v) {
      const N = 6, R = 4, X = i => -9 + i * 6.4, Y = j => 1.6 + j * 5.6, bleu = mat(BLEU, .45), or = mat('#ef7d1a', .45), noir = mat(NOIR, .6), alu = mat('#cfd3d8', .35, .45), cases = {}; sc.add(boite(66, .5, 1.4, noir, 0, .25, 2));
      for (let i = 0; i <= N; i++) for (const z of [-9.5, -4]) sc.add(boite(.6, 24, .6, bleu, X(i) - 3.2, 12, z)); for (let j = 0; j < R; j++) for (const z of [-9.5, -4]) sc.add(boite(N * 6.4, .7, .5, or, X(2.5), Y(j) - .4, z));
      sc.add(pave(16, 1.2, 6, .3, alu, -23, 2.4, -6.7), pave(15.6, .5, 4.8, .2, noir, -23, 3.5, -6.7, .1)); for (const x of [-29, -17]) sc.add(boite(1, 2.6, 5, noir, x, 1.3, -6.7));
      const colis = () => { const o = G(boite(4.4, 3.4, 4.4, '#d9a866', 0, 1.7, 0), boite(.7, .04, 4.42, '#b98343', 0, 3.41, 0)); o.traverse(m => m.castShadow = m.receiveShadow = true); sc.add(o); return o; };
      const cr = G(boite(4.6, 1.4, 3, noir, 0, 1, 0), boite(1, 25, 1, bleu, -2.5, 13.5, 0), boite(1, 25, 1, bleu, 2.5, 13.5, 0), boite(6, 1, 1.4, bleu, 0, 26, 0)); cr.position.set(-17, 0, 2); const pl = G(boite(4.4, .6, 3.6, JAUNE, 0, -.4, 0)), fo = boite(3, .3, 5, alu, 0, -.02, 0); pl.add(fo); cr.add(pl); sc.add(cr); pl.position.y = 4.2;
      let charge = null; const entree = [-20, 3.95, -6.7]; for (const [i, j] of [[0, 0], [1, 0], [3, 0], [2, 1], [4, 1], [1, 2], [5, 0]]) { const o = colis(); o.position.set(X(i), Y(j), -6.7); cases[i + '-' + j] = o; }
      const suit = () => { if (charge) charge.position.set(cr.position.x, pl.position.y + .15, 2 + fo.position.z); };
      const aller = function* (x, y) { const a = cr.position.x, b = pl.position.y; yield* anime(Math.max(.5, Math.abs(x - a) / 18, Math.abs(y - b) / 12), k => { cr.position.x = mix(a, x, k); pl.position.y = mix(b, y, k); suit(); }); };
      const fourche = function* (z) { const a = fo.position.z; yield* anime(.55, k => { fo.position.z = mix(a, z, k); suit(); }); };
      const prendre = function* (x, y, o) { yield* aller(x, y - .3); yield* fourche(-8.7); charge = o; yield* aller(x, y + .5); yield* fourche(0); };
      const poser = function* (x, y) { yield* aller(x, y + .5); yield* fourche(-8.7); yield* aller(x, y); charge.position.y = y; charge = null; yield* fourche(0); };
      const op = []; v.ordre = s => { if (op.length < 4) op.push(s); }; const dire = s => v.info?.(s, Object.keys(cases).length, N * R);
      v.run((function* () {
        yield; let s = 1; for (; ;) {
          let o = op.shift(); if (!o) { if (calme) { yield; continue; } yield* attendre(1); o = op.shift() || ((s = !s) ? 'out' : 'in'); }
          const pris = Object.keys(cases), libre = []; for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) if (!cases[i + '-' + j]) libre.push([i, j]);
          if (o === 'in' && libre.length) {
            const [i, j] = libre[Math.floor(Math.random() * Math.min(8, libre.length))], c = colis(); c.position.set(-28, 3.95, -6.7); dire(`Entrée : colonne ${i + 1}, niveau ${j + 1}`); yield* anime(1, k => c.position.x = mix(-28, entree[0], k));
            yield* prendre(...entree.slice(0, 2), c); yield* poser(X(i), Y(j)); cases[i + '-' + j] = c; dire('Colis stocké');
          } else if (o === 'out' && pris.length > 1) {
            const n = pris[Math.floor(Math.random() * pris.length)], [i, j] = n.split('-').map(Number), c = cases[n]; dire(`Sortie : colonne ${i + 1}, niveau ${j + 1}`); yield* prendre(X(i), Y(j), c); delete cases[n]; yield* poser(...entree.slice(0, 2)); dire('Colis expédié'); yield* anime(1, k => c.position.x = mix(entree[0], -28, k)); sc.remove(c);
          }
        }
      })()); dire('Prêt');
    }
  };

  /* ---------- 7. station de télémétrie ---------- */
  recettes.telemetrie = {
    vue: { cible: [0, .6, .4], dist: 48, lacet: -.38, tangage: .84, large: 1.5 },
    faire(sc, v) {
      const noir = mat(NOIR, .5), alu = mat('#d2d5da', .28, .7), or = mat('#d8b04a', .35, .6); sc.add(pave(9.2, .9, 13, .3, BLANC, 0, 0, 0, .1)); for (let i = 0; i < 14; i++) for (const x of [-3.7, 3.7]) sc.add(cyl(.12, .06, noir, x, .92, -5.4 + i * .83));
      sc.add(pave(5.2, .35, 10, .3, noir, 0, 1.3, 0, .06), pave(3.4, .6, 3.9, .15, alu, 0, 1.65, -2, .05), boite(3.2, .08, 1.3, '#3a3e45', 0, 1.7, -4.5), pave(1.6, .6, 1.3, .15, alu, 0, 1.65, 4.5, .05)); for (const x of [-2.3, 2.3]) for (let i = 0; i < 15; i++) sc.add(boite(.22, .5, .22, or, x, 1.2, -4.4 + i * .63));
      const t = texte('ESP32', .95, '#50555d'); t.position.set(0, 2.27, -2); sc.add(t); const led = lampe('#2f8bff'); sc.add(boite(.4, .2, .3, led, 1.3, 1.72, 2));
      const cap = (x, z, w, d, c, nom, tetes, fil) => { sc.add(pave(w, .3, d, .2, c, x, .2, z, .05), ...tetes); const n = texte(nom, 1, '#16243c'); n.position.set(x, .05, z + d / 2 + .9); sc.add(n); const s = Math.sign(x); for (let i = 0; i < 3; i++) sc.add(cable([[x - s * w / 2, .5, z + i * .4 - .4], [x - s * (w / 2 + 1.4), 1.6, z + i * .4 - .4], [s * 4.6, 2, z * .55 + i * .5], [s * 3.7, .95, z * .5 + i * .5]], .1, mat([ROUGE, NOIR, fil][i], .5))); };
      cap(-11, -4.4, 4, 5, mat('#e9edf2'), 'DHT22', [pave(3.2, 1.6, 3.8, .3, '#f3f4f2', -11, .5, -4.4), ...[...Array(5)].map((_, i) => boite(2.4, .06, .25, '#9aa0a8', -11, 2.12, -5.6 + i * .6))], JAUNE);
      cap(-11, 3.4, 3.4, 3, mat('#5a3ea6'), 'BMP280', [pave(1.2, .5, 1.2, .1, alu, -11, .5, 3.4, .05)], VERT); cap(11, -4.4, 3.6, 3.4, mat('#1d5fd6'), 'BH1750', [cyl(.75, .4, '#f5e9b8', 11, .7, -4.4)], '#e68a1c');
      const g = M(new T.SphereGeometry(1.45, 32, 16, 0, 2 * PI, 0, PI / 2), alu, 11, 1.3, 3.4); cap(11, 3.4, 4.4, 4, mat('#1b56b8'), 'MQ-135', [cyl(1.7, .9, alu, 11, .9, 3.4), g], '#8d3fc0');
      return (dt, t) => { led.emissiveIntensity = calme ? 1 : (t % 3 < .25 ? 1.6 : .1); };
    }
  };

  /* ---------- 8. Buzzer Game ---------- */
  recettes.buzzer = {
    vue: { cible: [0, 1, 1], dist: 60, lacet: .1, tangage: .72, large: 1.7 },
    faire(sc, v) {
      const noir = mat(NOIR, .5), Bz = [['#1d5fd6', -13], [VERT, 0], [ROUGE, 13]].map(([c, x], i) => {
        const m = lampe(c), b = G(cyl(3.5, 1.5, m, 0, .75, 0, 3.2), M(new T.SphereGeometry(3.2, 40, 12, 0, 2 * PI, 0, PI / 2).scale(1, .32, 1), m, 0, 1.5, 0)); b.userData.prise = i + 1; b.position.set(x, 3.3, 5);
        const t = texte('Joueur ' + (i + 1), 1.25, '#16243c'); t.position.set(x, .06, 11.4); sc.add(pave(9, 3, 9, 1.2, BLANC, x, 0, 5), cyl(4.1, .5, noir, x, 3.2, 5), b, t, cable([[x, 1, .4], [x, .5, -2], [x * .6, .3, -3.5], [x * .28, .8, -5.6]], .22, noir)); return { b, m };
      });
      sc.add(pave(11, 1, 6, .4, BLANC, 0, 0, -8), pave(7, .3, 3.6, .2, noir, 0, 1, -8, .05), pave(2.2, .5, 2.2, .1, mat('#d2d5da', .3, .7), -1.4, 1.3, -8, .04)); const st = lampe('#ffd23a'); sc.add(M(new T.SphereGeometry(.9, 24, 16), st, 3.6, 1.7, -8)); const n = texte('Carte mère ESP32-C3', 1.1, '#16243c'); n.position.set(14.5, .06, -8); sc.add(n);
      v.clic = i => v.appui?.(i); return dt => Bz.forEach(({ b, m }, i) => { const on = v.gagnant === i + 1; m.emissiveIntensity += ((on ? .9 : 0) - m.emissiveIntensity) * Math.min(1, dt * 12); b.position.y += ((on ? 2.5 : 3.3) - b.position.y) * Math.min(1, dt * 18); st.emissiveIntensity = v.go ? 1.6 : 0; });
    }
  };

  /* ---------- 9. maintenance prédictive : un cube par relevé ---------- */
  recettes.maintenance = {
    vue: { cible: [0, 0, 0], dist: 128, lacet: .62, tangage: .6, large: 1.3, ombre: .28 },
    faire(sc, v) {
      const N = 500, m = new T.InstancedMesh(new T.BoxGeometry(1.5, 1, 1.5).translate(0, .5, 0), new T.MeshStandardMaterial({ roughness: .5, envMapIntensity: .55 }), N), o = new T.Object3D();
      // 200 relevés gardés, dont 40 pour le test ; leur place dans la grille est tirée au sort
      let g = 11; const al = () => (g = g * 16807 % 2147483647) / 2147483647, rang = [...Array(N).keys()]; for (let i = N - 1; i; i--) { const j = Math.floor(al() * (i + 1)); [rang[i], rang[j]] = [rang[j], rang[i]]; }
      const C = { base: lin('#7fa8ff'), nul: lin('#1c4fae'), garde: lin('#ffffff'), test: lin('#ffc21a') }, q = [...Array(N)].map((_, i) => ({ h: .1, b: 1.2 + al() * 3.4, c: C.base.clone(), r: rang[i], x: (i % 25 - 12) * 2, z: (Math.floor(i / 25) - 9.5) * 2 }));
      m.frustumCulled = false; sc.add(m); v.etape = calme ? 1 : 0; let age = 0, fige = calme; v.aller = i => { v.etape = i; age = 0; fige = true; v.info?.(i); };
      const maj = (dt, t) => {
        age += dt; if (!fige && age > 3.4) { age = 0; v.etape = (v.etape + 1) % 4; v.info?.(v.etape); }
        const E = v.etape, k = calme ? 1 : Math.min(1, dt * 5);
        q.forEach((p, i) => {
          const garde = p.r < 200, onde = !calme && E === 2 && garde ? Math.max(0, Math.sin(p.x * .16 - t * 5)) * 3 : 0;
          const h = E && !garde ? .12 : p.b * (E ? 1.7 : 1) + onde + (E === 3 && p.r < 40 ? 4 : 0);
          p.h += (h - p.h) * k; p.c.lerp(!E ? C.base : !garde ? C.nul : E === 3 && p.r < 40 ? C.test : C.garde, k);
          o.position.set(p.x, 0, p.z); o.scale.y = p.h; o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, p.c);
        });
        m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
      };
      maj(.001, 0); v.info?.(v.etape); return maj;
    }
  };

  // anime la maquette d'un projet dans la carte survolée ; fait() est appelé à la première image
  const apercu = (c, nom, fait) => { ap = c ? { c, x: c.getContext('2d'), nom, nee: 1.5, fait } : null; };
  const pas = (nom, s, dt = 1 / 60) => { const v = vues[nom]; for (let t = 0; t < s; t += dt) { v.gens = v.gens.filter(g => !g.next(dt).done); v.maj(dt, t); } v.nee = 9; const a = performance.now(); dessiner(v, 0, 0); return performance.now() - a; };
  return { vues, calme, pret, pas, apercu };
})();
