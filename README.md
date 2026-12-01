# Fauconnerie du Pèlerin

Site vitrine de la **Fauconnerie du Pèlerin** — maison de fauconnerie fondée en 1987, au pied des falaises. Haut-vol, bas-vol, dressage et spectacles de rapaces.

Page unique, statique, sans dépendance de build. Trois fichiers, aucune étape de compilation.

---

## Lancer le site

Double-clic sur `index.html`. Ça fonctionne en `file://`, sans serveur.

Pour un rendu identique à la production (polices, cache, `history`), n'importe quel serveur statique fait l'affaire :

```bash
python -m http.server 8123
```

puis <http://127.0.0.1:8123/>.

---

## Structure

```
.
├── index.html             # tout le balisage, contenu éditorial en clair
├── styles.css             # design system : tokens → splash → héros → sections → responsive
├── carnet.css             # mise en page des quatre volumes (s'appuie sur styles.css)
├── app.js                 # comportements : IIFE, aucun module, aucune dépendance
├── carnet-haut-vol.html   # Volume I   — Le haut-vol sur la falaise
├── carnet-bas-vol.html    # Volume II  — Le bas-vol dans les bois
├── carnet-rapaces.html    # Volume III — Les rapaces
└── carnet-notes.html      # Volume IV  — Notes de vol, saison 2026
```

Aucun bundler, aucun `package.json`. Les fichiers sont servis tels quels.

---

## Le carnet

La section « Le carnet » de la page d'accueil est un registre de quatre lignes. Chaque ligne est un lien vers une page de volume.

| Volume | Page | Contenu |
|---|---|---|
| I | `carnet-haut-vol.html` | L'attente, le piqué, l'échange. La technique du pèlerin sur la falaise, depuis Marthe Ayguesparse (1743). |
| II | `carnet-bas-vol.html` | L'autour et l'épervier, le chien, la poursuite courte. Ouvert en 1994. |
| III | `carnet-rapaces.html` | Les quatre oiseaux de la maison : pèlerin, autour, grand-duc, buse de Harris. Anatomie commune, exigences de chacun. |
| IV | `carnet-notes.html` | Le volume en cours : oiseaux sur les blocs, pesées de la semaine, calendrier, et le jeune mâle qui n'a pas encore de nom. |

Les quatre pages sont du HTML statique complet — pas de `?id=`, pas de routage JS. Elles s'ouvrent en `file://`, s'indexent, et partagent `styles.css`, `carnet.css` et `app.js` sans modification : chaque bloc de `app.js` est gardé par la présence de son élément, donc les comportements absents d'une page ne lèvent rien.

Chaque page porte : fil d'Ariane, en-tête de volume avec numéro en contour, sommaire latéral collant (repères + liens), pagination vers le volume précédent et le suivant, et le pied de page commun.

---

## Interactions

| Élément | Comportement |
|---|---|
| **Splash d'encre** | Le nom s'écrit en contour, un trait balaie, l'encre rouge noie la page, fondu à ~2,1 s. Clavier, clic ou molette saute l'intro. |
| **Curseur** | Point rouge et anneau en traîne ; se transforme en pastille sur les liens et les photos. Désactivé sur écran tactile. |
| **Projecteur d'encre** | Sur le héros, la souris perce la couche claire et révèle le nom plein sous le nom contouré. Parallaxe légère sur la planche photo. Masqué sous 1024 px. |
| **Carnet 3D** | Quatre carnets qui défilent toutes les 4,2 s. Clic : la couverture s'ouvre à −158°. `Échap` ou clic extérieur referme. Rotation en pause au survol. |
| **La lettre** | « Le mot du fauconnier » : quatre messages tapés au clavier, cachetés « Scellée », glissés dans l'enveloppe, puis la boucle reprend. Clic sur le feuillet pour passer le texte. |
| **Révélations** | Les sections montent en fondu au scroll, en cascade sur les grilles. |
| **Navigation** | Le lien actif suit la section visible. |

### Robustesse

- **Sans JavaScript** — un bloc `<noscript>` masque le splash et la couche encre, lève le `clip-path` du nom, force les révélations visibles. Le site reste lisible et navigable ; carnet et lettre passent en statique.
- **Mouvement réduit** — `prefers-reduced-motion: reduce` coupe le splash, masque la couche encre, affiche tout instantanément.
- **Images cassées** — chaque photo porte un `onerror` qui bascule sur un fond papier avec un rapace en filigrane. Jamais d'icône d'image cassée.
- **Observateurs muets** — la lettre démarre à 2,8 s et les révélations balaient à 2,5 s même si `IntersectionObserver` ne se déclenche pas (onglet caché, rendu suspendu).

---

## Personnaliser

- **Photos** — cinq URLs dans `index.html` : la planche du héros (`#hero-img`) et les quatre cartes de la section `#rapaces`. Remplacer le `src`. Les images viennent de Wikimedia Commons au format `thumb.wikimedia.org/.../960px-...` ; le chemin `upload.wikimedia.org/wikipedia/commons/thumb/` renvoie une erreur 400.
- **Textes** — tout le contenu français est en clair dans `index.html`, section par section. Aucune chaîne n'est construite en JavaScript.
- **Dates** — le cachet de la poste et l'enveloppe affichent « demain », calculé en tête du bloc *lettre* dans `app.js` (`const demain`), formaté en `fr-FR`.
- **Polices** — Inter 900, Figtree et IBM Plex Mono via Google Fonts. Sans réseau, repli sur Helvetica / Arial : la composition tient.
- **Couleurs** — les jetons sont en tête de `styles.css` : `--cream`, `--paper`, `--ink`, `--muted`, `--accent`.

---

## Compatibilité

Navigateurs modernes : Chrome / Edge 111+, Firefox 113+, Safari 16.4+. Le code utilise `translate`, `clip-path`, `aspect-ratio`, `svh` et `:has`-free CSS. Dégradation propre en dessous : mise en page conservée, animations réduites.

---

## Crédits photographiques

Toutes les photos proviennent de [Wikimedia Commons](https://commons.wikimedia.org/) et sont réutilisées sous leurs licences respectives.

| Sujet | Fichier | Auteur | Licence |
|---|---|---|---|
| Faucon pèlerin (planche du héros) | [Peregrine falcon portrait.jpg](https://commons.wikimedia.org/wiki/File:Peregrine_falcon_portrait.jpg) | Dhairya Dixit | CC BY-SA 4.0 |
| Faucon pèlerin en vol | [Faucon pèlerin Peregrine Falcon Falco peregrinus](https://commons.wikimedia.org/wiki/File:Faucon_p%C3%A8lerin_Peregrine_Falcon_Falco_peregrinus_(37431506721).jpg) | Christian Fritschi | CC BY 2.0 |
| Autour des palombes | [Northern Goshawk ad M2.jpg](https://commons.wikimedia.org/wiki/File:Northern_Goshawk_ad_M2.jpg) | Norbert Kenntner | CC BY-SA 3.0 |
| Grand-duc de Sibérie | [Bubo bubo sibiricus - 01.JPG](https://commons.wikimedia.org/wiki/File:Bubo_bubo_sibiricus_-_01.JPG) | Carlos Delgado | CC BY-SA 4.0 |
| Buse de Harris | [Parabuteo unicinctus - 01.jpg](https://commons.wikimedia.org/wiki/File:Parabuteo_unicinctus_-_01.jpg) | Carlos Delgado | CC BY-SA 4.0 |

Polices : [Inter](https://rsms.me/inter/), [Figtree](https://github.com/erikdkennedy/figtree), [IBM Plex Mono](https://github.com/IBM/plex) — SIL Open Font License 1.1.

---

## Licence

Le code de ce site est publié sans licence explicite : tous droits réservés. Les photographies restent sous leurs licences CC d'origine, listées ci-dessus.
