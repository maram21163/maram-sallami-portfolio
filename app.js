// Logique de la page : tri, son de la pédale, supervision MES, Buzzer Game.
'use strict';
{
  const $ = i => document.getElementById(i), V = Scenes.vues, calme = Scenes.calme;
  const vue = (n, o) => Object.assign(V[n] ||= {}, o);
  const nb = (x, d = 0) => x.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });

  /* ---------- 0. carte de la pédale ---------- */
  const LI = { i2s: 'Le son entre par le codec SGTL5000, puis passe à la Teensy en I²S.', i2c: 'La Teensy configure le codec audio par le bus I²C.', adc: 'Cinq potentiomètres lus sur les entrées analogiques de la Teensy.', uart: 'L’ESP32-C3 reçoit les réglages en Wi-Fi et les transmet en UART.' };
  vue('carte', { info(id) { for (const b of $('liaisons').children) b.setAttribute('aria-pressed', b.dataset.l === id); $('l-info').textContent = LI[id]; } });
  $('liaisons').onclick = e => { const b = e.target.closest('button'); if (b) V.carte.suivre?.(b.dataset.l); };
  $('c-eclate').onclick = e => { const v = V.carte; v.eclate = !v.eclate; e.currentTarget.setAttribute('aria-pressed', v.eclate); };
  $('c-pause').onclick = e => { const v = V.carte; v.pause = !v.pause; e.currentTarget.textContent = v.pause ? 'Relancer' : 'Mettre en pause'; document.body.classList.toggle('pause', v.pause); };

  /* ---------- 1. tri ---------- */
  const pieces = [['rond', 'rouge'], ['carré', 'rouge'], ['rond', 'vert'], ['carré', 'vert'], ['rond', 'bleu'], ['carré', 'bleu']];
  $('choix').innerHTML = pieces.map(([f, c]) => `<button type="button" data-n="${f} ${c}" aria-label="Trier la pièce : ${f} ${c}"><i class="${f === 'rond' ? 'rd' : 'ca'} ${c}"></i></button>`).join('');
  const bPause = $('pause'), majPause = () => { bPause.textContent = V.cellule.pause ? 'Relancer' : 'Mettre en pause'; document.body.classList.toggle('pauset', !!V.cellule.pause); };
  vue('cellule', {
    info(n, P) {
      $('tries').textContent = n + ' sur 6';
      for (const b of $('choix').children) { const p = P.find(q => q.n === b.dataset.n); b.disabled = p.etat !== 'zone'; b.classList.toggle('att', V.cellule.attente(p.n)); }
      majPause();
    }
  });
  $('choix').onclick = e => { const b = e.target.closest('button'); if (b) V.cellule.demander?.(b.dataset.n); };
  bPause.onclick = () => { V.cellule.pause = !V.cellule.pause; majPause(); };

  /* ---------- 2. pédale : mêmes équations que le firmware Teensy ---------- */
  const E = { delay: .35, echo: 0, reverb: 0, saturation: .4, volume: .8, sq: false }, Fe = 44100, N = Fe * 5;
  const REG = [['delay', 'Delay', v => v < .01 ? 'coupé' : nb(60 + v * 390) + ' ms'], ['echo', 'Écho', v => v < .01 ? 'coupé' : 'g = ' + nb(.75 * v, 2)], ['reverb', 'Réverbération', v => v < .01 ? 'coupée' : nb(v * 100) + ' %'], ['saturation', 'Saturation', v => v < .02 ? 'coupée' : 'gain ' + nb(v * 10, 1)], ['volume', 'Volume', v => nb(v * 100) + ' %']];
  $('regl').innerHTML = REG.map(([id, n]) => `<label for="p-${id}"><span>${n}<output id="o-${id}"></output></span><input type="range" id="p-${id}" min="0" max="100"></label>`).join('');
  const affiche = () => { for (const [id, , f] of REG) { $('p-' + id).value = E[id] * 100; $('o-' + id).textContent = f(E[id]); } $('sq').setAttribute('aria-pressed', E.sq); };
  let minu; const regle = (id, v) => { E[id] = v; affiche(); clearTimeout(minu); minu = setTimeout(onde, 90); };
  for (const [id] of REG) $('p-' + id).oninput = e => regle(id, e.target.value / 100);
  $('sq').onclick = () => regle('sq', !E.sq);
  // corde pincée (Karplus-Strong), quatre notes de la corde de mi
  const sec = (() => {
    const y = new Float32Array(N); let g = 7; const al = () => (g = g * 16807 % 2147483647) / 1073741823 - 1;
    [[0, 82.4], [.55, 98], [1.1, 110], [1.65, 82.4]].forEach(([t, f], k) => {
      const P = Math.round(Fe / f), L = new Float32Array(P), d = Math.round(t * Fe), fin = Math.round((k < 3 ? .53 : 1.8) * Fe); let lp = 0;
      for (let i = 0; i < P; i++) L[i] = lp += .35 * (al() - lp);
      for (let i = 0, j = 0; i < fin; i++) { const n = (j + 1) % P, v = L[j]; L[j] = .4985 * (L[j] + L[n]); j = n; y[d + i] += v * .8 * Math.min(1, (fin - i) / 900); }
    });
    let m = 0; for (const v of y) m = Math.max(m, Math.abs(v)); for (let i = 0; i < N; i++) y[i] *= .7 / m; return y;
  })();
  function traiter(n) {
    const o = new Float32Array(n), D = 2 / 256, kE = Math.round(.25 * Fe), eL = new Float32Array(kE), g = E.echo < .01 ? 0 : .75 * E.echo, dn = Math.round((.06 + E.delay * .39) * Fe), dL = new Float32Array(dn), dr = E.saturation < .02 ? 0 : E.saturation * 10;
    const gD = E.delay < .01 ? 0 : E.delay * .16, gR = E.reverb < .01 ? 0 : E.reverb * .14, dir = Math.max(.2, 1 - gD - E.echo * .16 - gR), a = 1 - Math.exp(-2 * Math.PI * (8000 - 500 * dr) / Fe);
    const w = 2 * Math.PI * 2500 / Fe, al = Math.sin(w) / 1.4142, c = Math.cos(w), a0 = 1 + al, b0 = (1 - c) / 2 / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0;
    const pg = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map(l => ({ b: new Float32Array(l), i: 0, f: 0 })), pt = [556, 441, 341, 225].map(l => ({ b: new Float32Array(l), i: 0 })), fb = .7 + .28 * (.25 + E.reverb * .7);
    let ten = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0, lp = 0, p = 0, q = 0;
    for (let i = 0; i < n; i++) {
      let x = sec[i];
      if (E.sq) { if (i % 8 === 0) ten = D * (Math.floor(x / D) + .5); const y = b0 * ten + 2 * b0 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = ten; y2 = y1; y1 = y; x = y; }  // sous-quantification 8 bits, Fe/8
      lp += a * (x * (1 + dr) / (1 + dr * Math.abs(x)) / (1 + .15 * dr) - lp); x = lp;                      // y = x(1+d) / (1+d|x|)
      const de = dL[p]; dL[p] = x; if (++p >= dn) p = 0; const ek = eL[q]; eL[q] = x + g * ek; if (++q >= kE) q = 0;   // y[n] = x[n] + g·y[n−k]
      let r = 0; if (gR) { for (const f of pg) { const v = f.b[f.i]; f.f = v * .8 + f.f * .2; f.b[f.i] = x * .12 + f.f * fb; if (++f.i >= f.b.length) f.i = 0; r += v; } for (const f of pt) { const v = f.b[f.i]; f.b[f.i] = r + v * .5; r = v - r; if (++f.i >= f.b.length) f.i = 0; } }
      o[i] = Math.max(-1, Math.min(1, (dir * x + gD * de + g * ek + gR * r * .8) * E.volume)) * Math.min(1, (N - i) / 13000);   // fondu de fin
    }
    return o;
  }
  const cv = $('onde'); let ac, src, t0 = 0;
  function onde() {
    const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(2, devicePixelRatio || 1), x = cv.getContext('2d'); if (!w) return; cv.width = w * k; cv.height = h * k; x.scale(k, k);
    const n = Math.round(Fe * .045), d = Math.round(Fe * .2), y = traiter(d + n), tr = (s, c, l) => { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); for (let i = 0; i <= w; i++) x.lineTo(i, h / 2 - s[d + Math.min(n - 1, Math.floor(i / w * n))] * h * .62); x.stroke(); };
    tr(sec, '#a9b1be', 1.5); tr(y, '#0f4fc4', 2.2);
  }
  const bj = $('jouer'), arret = () => { try { src?.stop(); } catch { } src = null; V.pedale.joue = false; bj.textContent = 'Jouer la basse'; };
  async function jouer() {
    if (src) return arret();
    try {
      ac ||= new (window.AudioContext || webkitAudioContext)(); await ac.resume(); const y = traiter(N), b = ac.createBuffer(1, N, Fe); b.copyToChannel(y, 0);
      const s = src = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.onended = () => { if (src === s) arret(); }; s.start(); V.pedale.joue = true; bj.textContent = 'Arrêter';
    } catch { bj.textContent = 'Son indisponible ici'; }
  }
  bj.onclick = jouer; vue('pedale', { etat: E, regle, jouer }); affiche(); const roO = new ResizeObserver(onde); roO.observe(cv);

  /* ---------- 3. MES : mêmes trames série que la carte Arduino ---------- */
  const S = { temp: 54, matiere: 78, defaut: 0, arret: null, force: false }, K = { ok: 42, nc: 3, marche: 240, arrets: [{ d: 11.4 }, { d: 6.8 }] }, trace = ['===== PROJET MES =====', 'PRODUCTION;42;3', 'MESURE;54;78'];
  const dit = l => { trace.push(l); if (trace.length > 60) trace.shift(); const e = $('trace'); e.textContent = trace.slice(-7).join('\n'); };
  const kpi = () => {
    const tot = K.ok + K.nc, n = K.arrets.length, d = K.arrets.reduce((a, b) => a + b.d, 0), mttr = d / n, mtbf = K.marche / n;
    $('k-ok').textContent = K.ok; $('k-nc').textContent = K.nc; $('k-q').textContent = nb(100 * K.ok / tot, 1) + ' %'; $('k-n').textContent = n;
    $('k-r').textContent = nb(mttr, 1) + ' s'; $('k-b').textContent = nb(mtbf, 0) + ' s'; $('k-d').textContent = nb(100 * mtbf / (mtbf + mttr), 1) + ' %'; $('b-ok').style.width = 100 * K.ok / tot + '%';
  };
  const mesure = () => { $('o-temp').textContent = S.temp + ' °C'; $('o-mat').textContent = S.matiere + ' %'; $('m-mat').value = S.matiere; $('alerte').hidden = S.temp <= 70; $('vide').hidden = S.matiere > 0; };
  let tM; const envoie = () => { clearTimeout(tM); tM = setTimeout(() => dit(`MESURE;${S.temp};${S.matiere}`), 250); };
  $('m-temp').oninput = e => { const av = S.temp; S.temp = +e.target.value; if (S.temp > 70 && av <= 70) dit('ALERTE : Temperature > 70 C'); mesure(); envoie(); };
  $('m-mat').oninput = e => { S.matiere = +e.target.value; mesure(); envoie(); };
  $('defaut').onclick = () => { S.defaut++; S.force = true; };
  $('arrets').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const n = b.dataset.a;
    if (S.arret) { if (S.arret.n !== n) return; const d = (performance.now() - S.arret.t) / 1000; K.arrets.push({ d }); dit(`ARRET_FIN;${n};${d.toFixed(3)}`); S.arret = null; S.force = true; }
    else { S.arret = { n, t: performance.now() }; dit('ARRET_DEBUT;' + n); }
    for (const x of $('arrets').querySelectorAll('button')) { const on = S.arret?.n === x.dataset.a; x.setAttribute('aria-pressed', on); x.textContent = on ? 'Fin d’arrêt' : x.dataset.t; x.disabled = !!S.arret && !on; } kpi();
  };
  vue('mes', { etat: S, matiere() { S.matiere = Math.max(0, S.matiere - 1); mesure(); }, piece(ok) { ok ? K.ok++ : K.nc++; K.marche += 1.5; dit(`PRODUCTION;${K.ok};${K.nc}`); kpi(); } });
  dit('MESURE;54;77'); kpi(); mesure();

  /* ---------- 4. autres projets ---------- */
  const bp = $('percer'), be = $('eclate'); vue('perceuse', { fini() { bp.disabled = false; } });
  bp.onclick = () => { if (!V.perceuse.percer) return; be.setAttribute('aria-pressed', false); V.perceuse.percer(); bp.disabled = true; };
  be.onclick = () => { const v = V.perceuse; v.eclate = !v.eclate; be.setAttribute('aria-pressed', v.eclate); };
  const bv = $('vol'); vue('drone', {}); bv.textContent = calme ? 'Décoller' : 'Atterrir'; bv.onclick = () => { const v = V.drone; v.vol = !v.vol; bv.textContent = v.vol ? 'Atterrir' : 'Décoller'; };

  vue('entrepot', { info(s, n, t) { $('stock').textContent = `${s}. ${n} emplacements occupés sur ${t}.`; } });
  $('entrer').onclick = () => V.entrepot.ordre?.('in'); $('sortir').onclick = () => V.entrepot.ordre?.('out');
  const fl = [...$('flux').querySelectorAll('button')]; vue('maintenance', { info(i) { fl.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); } });
  fl.forEach((b, i) => b.onclick = () => V.maintenance.aller?.(i));

  /* ---------- 5. Buzzer Game ---------- */
  const bs = $('b-etat'), bl = $('b-lancer'); let depart = 0, tB, phase = 0; const jeu = vue('buzzer', { gagnant: 0, go: false });
  bl.onclick = () => { clearTimeout(tB); jeu.gagnant = 0; jeu.go = false; phase = 1; bs.textContent = 'Attendez que le voyant jaune s’allume…'; tB = setTimeout(() => { phase = 2; jeu.go = true; depart = performance.now(); bs.textContent = 'Buzzez !'; }, 1200 + Math.random() * 2200); };
  jeu.appui = i => {
    if (phase === 1) { clearTimeout(tB); phase = 0; bs.textContent = `Joueur ${i} : faux départ. Relancez une manche.`; }
    else if (phase === 2) { phase = 0; jeu.go = false; jeu.gagnant = i; bs.textContent = `Joueur ${i} gagne en ${nb(performance.now() - depart)} ms.`; }
    else bs.textContent = 'Lancez une manche pour jouer.';
  };
  $('b-j').onclick = e => { const b = e.target.closest('button'); if (b) jeu.appui(+b.dataset.j); };

  /* ---------- contact ---------- */
  $('copier').onclick = async e => { try { await navigator.clipboard.writeText('maram.sallami@reseau.eseo.fr'); e.target.textContent = 'Adresse copiée'; } catch { e.target.textContent = 'Sélectionnez l’adresse'; } setTimeout(() => e.target.textContent = 'Copier l’adresse', 2200); };

  /* ---------- menu du téléphone ---------- */
  const menu = $('menu'), ouvre = o => { menu.setAttribute('aria-expanded', o); $('liens').classList.toggle('ouvert', o); };
  menu.onclick = () => ouvre(menu.getAttribute('aria-expanded') !== 'true'); $('liens').onclick = () => ouvre(false);
  addEventListener('keydown', e => { if (e.key === 'Escape') ouvre(false); });

  /* ---------- mouvement ---------- */
  if (!calme) {
    const he = document.querySelector('.hero'); he.addEventListener('pointermove', e => { he.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3)); he.style.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3)); }, { passive: true });
    // les vidéos démarrent, sans son, quand elles sont à l'écran ; une pause manuelle est respectée
    if (!navigator.connection?.saveData) {
      const oV = new IntersectionObserver(l => { for (const { target: v, isIntersecting: i } of l) { if (i && !v.dataset.stop) v.play().catch(() => { }); else if (!i && !v.paused) { v.dataset.auto = 1; v.pause(); } } }, { threshold: .6 });
      for (const v of document.querySelectorAll('figure video')) { v.onpause = () => { if (!v.dataset.auto && !v.ended) v.dataset.stop = 1; delete v.dataset.auto; }; oV.observe(v); }
    }
  }
  const liens = [...document.querySelectorAll('#liens a')], cibles = liens.map(a => document.querySelector(a.hash));
  const suivre = () => { let k = -1; cibles.forEach((c, i) => { if (c.getBoundingClientRect().top < innerHeight * .4) k = i; }); if (innerHeight + scrollY > document.documentElement.scrollHeight - 8) k = cibles.length - 1; liens.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
  addEventListener('scroll', suivre, { passive: true }); suivre();

  Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 1500))]).then(Scenes.pret);
}
