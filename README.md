# Portfolio de Maram Sallami

Étudiante ingénieure en mécatronique, électronique et systèmes embarqués (ESEO Dijon et ESPRIT).

**Site en ligne : https://maram21163.github.io/maram-sallami-portfolio/**

Neuf projets présentés avec des vidéos, des images et des maquettes 3D à manipuler : pédale d'effets numérique, drone, perceuse robotique, tri par cobots, MES, télémétrie, Buzzer Game, entrepôt automatisé et maintenance prédictive.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html` | Contenu et styles de la page |
| `projets.js` | Textes, images et vidéos des cartes de projets, lecteur intégré |
| `scenes.js` | Maquettes 3D (three.js) |
| `pieces.js` | Pièces converties depuis les fichiers d'impression 3D et SolidWorks |
| `app.js` | Simulations : pédale audio, MES, tri, Buzzer Game |
| `media/` | Vidéos et images |

Pour ajouter une vidéo à un projet, placez le fichier `.mp4` et une image `.jpg` du même nom dans `media/`, puis ajoutez-les à la liste `m` du projet dans `projets.js`.

## Ouvrir en local

```
python -m http.server 8000
```

Puis ouvrir http://localhost:8000. Aucune installation ni compilation n'est nécessaire.

## Contact

[LinkedIn](https://www.linkedin.com/in/maram-sallami-607785289) · maram.sallami@reseau.eseo.fr
