// Projets : contenu des cartes et des fiches, lecteur de vidéos et d'images.
'use strict';
{
  const GH = 'https://github.com/maram21163/';
  // d : domaines (meca, emb, auto) ; c : couleur ; m : médias [fichier, légende] ; s : scène 3D ; a : ancre de la démo ; g : dépôt GitHub
  const P = [
    { id: 'pedale', t: 'Pédale d’effets numérique', r: 'Le son de la guitare, traité en temps réel par une carte Teensy 4.1.', d: 'emb', c: 'rose', cadre: 'Projet d’équipe, ESEO, 2026, en cours', s: 'pedale', a: 'pedale', p: 'pedale-3d.jpg', g: GH + 'pedale-effets-teensy',
      m: [['pedale-montage.jpg', 'Montage d’essai sur platine, octobre 2026.'], ['pedale-architecture.jpg', 'Chaîne audio du prototype, de la guitare à l’amplificateur.'], ['pedale-effets.jpg', 'Forme théorique du signal avant et après chaque effet.']],
      o: 'Concevoir une pédale compacte qui numérise le son de la guitare, le transforme sans retard perceptible et le renvoie vers l’amplificateur.',
      f: ['Six traitements en C++ : porte de bruit, sous-quantification, saturation, écho, delay et réverbération', 'Égaliseur quatre bandes, réglable de −12 à +12 dB', 'Réglage par cinq potentiomètres ou par application mobile en Wi-Fi', 'Circuit imprimé réalisé en équipe', 'Contrôle du signal traité sur PC par USB'],
      k: ['Teensy 4.1', 'Audio Shield SGTL5000', 'ESP32-C3', 'C++', 'I²S', 'I²C', 'UART'] },
    { id: 'drone', t: 'Drone à reconnaissance faciale', r: 'Un quadrirotor équipé d’une caméra, d’un GPS et d’une interface de suivi.', d: 'emb meca', c: 'ciel', cadre: 'Projet de l’équipe SkyWatch, ESPRIT, 2025-2026', s: 'drone', a: 'drone', v: 'drone', p: 'drone.jpg', g: GH + 'drone-skywatch',
      m: [['drone-presentation.mp4', 'Vidéo de présentation de l’équipe SkyWatch, en anglais sous-titré, 2 min 14. Activez le son dans le lecteur.'], ['drone.mp4', 'Le drone en 20 secondes : assemblage, soudure et scénario de surveillance mis en scène.'], ['drone-interface.jpg', 'Interface AERO : caméra, trajet, carte, télémétrie et capteur DHT22.']],
      o: 'Construire un drone de surveillance qui filme une zone, reconnaît les visages et transmet sa position en direct.',
      f: ['Quatre moteurs brushless A2212 et batterie LiPo 3S', 'Contrôleur de vol réglé sous Cleanflight', 'Carte ESP32-S3 avec caméra pour la vidéo et la reconnaissance faciale', 'Position par module GPS, température et humidité par capteur DHT22', 'Site web avec la vidéo, la carte et la télémétrie'],
      k: ['ESP32-S3', 'Cleanflight', 'GPS NEO-6M', 'MPU-9250', 'Arduino IDE', 'Moteurs brushless'] },
    { id: 'perceuse', t: 'Mini perceuse robotique', r: 'Un bras articulé imprimé en 3D, piloté depuis un téléphone.', d: 'meca emb', c: 'jaune', cadre: 'Projet de l’équipe MechaDrill, ESPRIT, 2025', s: 'perceuse', a: 'perceuse', v: 'perceuse', p: 'perceuse.jpg', g: GH + 'mini-perceuse-robotique',
      m: [['perceuse.mp4', 'Extraits de la vidéo de l’équipe : essais du bras, commande par téléphone, impression 3D et câblage.']],
      o: 'Faciliter le perçage, gagner en précision et réduire les risques pour l’opérateur.',
      f: ['Bras articulé à servomoteurs, modélisé et assemblé sous SolidWorks', 'Pièces de structure imprimées en 3D', 'Commande à distance par Bluetooth', 'Programme Arduino pour les servomoteurs, le perçage et la liaison sans fil'],
      k: ['SolidWorks', 'Arduino', 'Servomoteurs', 'Bluetooth', 'Proteus', 'Impression 3D'] },
    { id: 'tri', t: 'Tri de pièces avec deux cobots', r: 'Deux bras Niryo et un convoyeur rangent des pièces par forme et couleur.', d: 'meca auto', c: 'menthe', cadre: 'Projet de robotique, ESEO, 2026', s: 'cellule', a: 'tri', v: 'robot', p: 'robot.jpg', g: GH + 'tri-pieces-niryo',
      m: [['robot.mp4', 'La cellule réelle en fonctionnement.']],
      o: 'Trier des pièces selon leur forme et leur couleur, sans intervention humaine.',
      f: ['Repérage des pièces par caméra', 'Prise, transfert par convoyeur et rangement dans la bonne case', 'Arrêt automatique après deux passages complets sans pièce connue', 'Boîte de rangement et pièces de 40 mm dessinées sous SolidWorks'],
      k: ['Python', 'PyNiryo', 'Niryo Ned2', 'Vision Set', 'SolidWorks'] },
    { id: 'mes', t: 'MES de suivi de production', r: 'Les mesures de l’atelier deviennent des indicateurs de maintenance.', d: 'auto emb', c: 'ciel', cadre: 'Projet réalisé à l’ESPRIT', s: 'mes', a: 'mes', v: 'mes', p: 'mes.jpg', g: GH + 'mes-suivi-production',
      m: [['mes.mp4', 'L’application WINDEV, reliée à la carte simulée dans Proteus.']],
      o: 'Suivre une ligne de production en direct et mesurer ses arrêts, sa qualité et sa disponibilité.',
      f: ['Suivi des pièces conformes, de la matière consommée et des températures', 'Alerte au-dessus de 70 °C', 'Arrêts chronométrés par cause : alimentation, pression ou opérateur', 'MTTR, MTBF, disponibilité, maintenabilité et fiabilité tracés dans le temps', 'Historique en base de données, avec recherche par date'],
      k: ['WINDEV 28', 'WLangage', 'HFSQL', 'Arduino', 'Proteus', 'Liaison série'] },
    { id: 'telemetrie', t: 'Station de télémétrie', r: 'Quatre capteurs, un ESP32 et un tableau de bord web en temps réel.', d: 'emb auto', c: 'menthe', cadre: 'Projet IoT', s: 'telemetrie', a: 'telemetrie', p: 'telemetrie.jpg', g: GH + 'station-telemetrie-esp32',
      m: [['telemetrie.jpg', 'Le tableau de bord, ici avec des données simulées.'], ['telemetrie-architecture.jpg', 'Le chemin de la donnée, du capteur à l’écran.']],
      o: 'Mesurer la météo et la qualité de l’air autour de la station, puis suivre les valeurs à distance.',
      f: ['Température, humidité, pression, lumière et qualité de l’air', 'Lecture toutes les 3 secondes, puis envoi en Wi-Fi', 'Serveur Python qui vérifie les capteurs et garde la dernière mesure', 'Jauges, historique, alertes et export CSV dans le navigateur'],
      k: ['ESP32', 'C++', 'I²C', 'SPI', 'Python (Flask)', 'JavaScript'] },
    { id: 'buzzer', t: 'Buzzer Game', r: 'Un jeu de rapidité connecté, de l’électronique au site web.', d: 'emb', c: 'jaune', cadre: 'Stage d’ingénieure chez Maker Skills, 2026', s: 'buzzer', a: 'buzzer', p: 'buzzer-jeu.jpg', g: GH + 'Buzzer-game-',
      m: [['buzzer-jeu.jpg', 'Le site du jeu, pendant une manche.'], ['buzzer-schema.jpg', 'Schéma bloc : trois cartes joueur, une carte mère et le site.'], ['buzzer-accueil.jpg', 'L’écran d’accueil du jeu.']],
      o: 'Désigner le joueur le plus rapide et suivre la partie depuis un site web.',
      f: ['Carte mère ESP32-C3 qui compare les signaux des trois cartes joueur', 'Conception, câblage et intégration de l’électronique', 'Site du jeu : deux à quatre joueurs, thèmes de questions, classement, quatre langues', 'Tests de la liaison entre l’électronique et le site'],
      k: ['ESP32-C3', 'C++', 'JavaScript', 'HTML et CSS', 'Git'] },
    { id: 'entrepot', t: 'Entrepôt automatisé', r: 'Un transstockeur programmé sous TIA Portal range et sort des colis.', d: 'auto', c: 'rose', cadre: 'Projet d’automatisme', s: 'entrepot', a: 'entrepot', p: 'entrepot-3d.jpg', g: GH + 'entrepot-automatise-tia',
      m: [['entrepot-3d.jpg', 'Maquette 3D redessinée pour ce portfolio.']],
      o: 'Ranger et déstocker automatiquement des colis dans un rayonnage.',
      f: ['Cycle décrit en GRAFCET', 'Automate programmé sous TIA Portal', 'Fonctionnement validé dans Factory IO'],
      k: ['TIA Portal', 'GRAFCET', 'Factory IO'] },
    { id: 'maintenance', t: 'Maintenance prédictive', r: 'Un modèle qui prédit la panne d’un capteur 48 heures à l’avance.', d: 'auto', c: 'bleu', cadre: 'Projet de machine learning, ESPRIT', s: 'maintenance', a: 'maintenance', p: 'maintenance-3d.jpg', g: GH + 'maintenance-predictive-capteurs',
      m: [['maintenance-3d.jpg', 'Un cube par relevé : les 200 relevés gardés, dont ceux du test en jaune.']],
      o: 'Prédire la panne d’un capteur industriel 48 heures à l’avance.',
      f: ['500 relevés décrits par 27 variables', '200 relevés complets gardés après l’analyse et le nettoyage', 'Quatre modèles comparés : régression logistique, Random Forest, XGBoost et réseau de neurones', 'Réglages optimisés par GridSearch, 20 % des données réservées au test'],
      k: ['Python', 'XGBoost', 'Random Forest', 'GridSearch'] }
  ];

  const $ = i => document.getElementById(i), M = 'media/', calme = Scenes.calme, film = n => n.endsWith('.mp4');
  const formes = d => d.split(' ').sort().reverse().map(x => `<i class="f-${x}"></i>`).join('');

  /* ---------- cartes ---------- */
  $('cartes').innerHTML = P.map((p, i) => `<li class="carte" data-d="${p.d}" data-i="${i}" style="--c:var(--${p.c})"><div class="vue"><img src="${M + p.p}" alt="" width="1280" height="800" loading="lazy" decoding="async">${p.v ? '<video muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video><span class="duree">Vidéo</span>' : '<canvas aria-hidden="true"></canvas>'}</div><div class="corps"><h3><button type="button" aria-haspopup="dialog">${p.t}</button><em aria-hidden="true">${formes(p.d)}</em></h3><p>${p.r}</p><p class="outils">${p.k.slice(0, 4).join(', ')}</p></div></li>`).join('');
  const cartes = [...$('cartes').children];

  // au survol, la carte joue sa vidéo ou anime sa maquette 3D
  if (!calme && matchMedia('(hover: hover)').matches) for (const c of cartes) {
    const p = P[c.dataset.i], v = c.querySelector('video'), k = c.querySelector('canvas');
    c.addEventListener('pointerenter', () => {
      if (v) { if (!v.src) v.src = M + p.v + '.mp4'; v.play().then(() => c.classList.add('vif')).catch(() => { }); }
      else Scenes.apercu(k, p.s, () => c.classList.add('vif'));
    });
    c.addEventListener('pointerleave', () => { c.classList.remove('vif'); v ? v.pause() : Scenes.apercu(null); });
  }

  $('filtres').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; let n = 0;
    for (const x of $('filtres').querySelectorAll('button')) x.setAttribute('aria-pressed', x === b);
    const f = () => { for (const c of cartes) { c.hidden = b.dataset.f !== 'tous' && !c.dataset.d.includes(b.dataset.f); n += !c.hidden; } $('combien').textContent = n + ' projets'; };
    document.startViewTransition && !calme ? document.startViewTransition(f) : f();
  };

  /* ---------- fiche : lecteur et détails ---------- */
  const F = $('fiche'), ecran = $('f-ecran'); let n = 0;
  const liste = () => cartes.filter(c => !c.hidden).map(c => +c.dataset.i);
  function media(i, joue) {
    const [f, l] = P[n].m[i]; ecran.querySelector('video')?.pause();
    ecran.innerHTML = film(f) ? `<video controls muted playsinline preload="metadata" poster="${M + f.replace('.mp4', '.jpg')}" src="${M + f}" aria-label="Vidéo du projet ${P[n].t}"></video>` : `<a href="${M + f}" target="_blank" rel="noopener" title="Ouvrir l’image en grand"><img src="${M + f}" alt="${l}"></a>`;
    $('f-leg').textContent = l; [...$('f-min').children].forEach((b, j) => b.setAttribute('aria-pressed', i === j));
    if (joue && film(f) && !calme) ecran.firstChild.play().catch(() => { });
  }
  function remplir(i) {
    n = i; const p = P[i]; F.style.setProperty('--c', `var(--${p.c})`);
    $('f-titre').textContent = p.t; $('f-cadre').textContent = p.cadre; $('f-obj').textContent = p.o;
    $('f-fonc').innerHTML = p.f.map(x => `<li>${x}</li>`).join(''); $('f-tech').innerHTML = p.k.map(x => `<li>${x}</li>`).join('');
    $('f-min').innerHTML = p.m.length < 2 ? '' : p.m.map(([f], j) => `<button type="button" data-j="${j}" aria-label="${film(f) ? 'Vidéo' : 'Image'} ${j + 1} sur ${p.m.length}"><img src="${M + f.replace('.mp4', '.jpg')}" alt=""></button>`).join('');
    $('f-demo').href = '#' + p.a; $('f-git').hidden = !p.g; if (p.g) $('f-git').href = p.g; media(0, true); F.scrollTop = 0;
  }
  const pas = d => { const l = liste(); remplir(l[(l.indexOf(n) + d + l.length) % l.length]); };
  $('cartes').addEventListener('click', e => { const c = e.target.closest('.carte'); if (!c) return; Scenes.apercu(null); c.classList.remove('vif'); c.querySelector('video')?.pause(); remplir(+c.dataset.i); F.showModal(); });
  $('f-min').onclick = e => { const b = e.target.closest('button'); if (b) media(+b.dataset.j, true); };
  $('f-av').onclick = () => pas(-1); $('f-ap').onclick = () => pas(1); $('f-x').onclick = () => F.close();
  F.addEventListener('click', e => { if (e.target === F) F.close(); });
  F.addEventListener('close', () => { ecran.innerHTML = ''; });
  F.addEventListener('keydown', e => { if (e.target.closest('video')) return; if (e.key === 'ArrowRight') pas(1); if (e.key === 'ArrowLeft') pas(-1); });
  $('f-demo').onclick = () => F.close();
}
