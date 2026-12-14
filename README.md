# Nhbk

Outil de jeu de rôle médiéval fantastique inspiré de Naheulbeuk : documentation,
boutique, création de personnage, gestion de session pour le MJ, combat, butin et
statistiques.

Application Angular 17 (composants standalone) + PrimeNG 16, données dans Firebase
Firestore, publiée sur GitHub Pages depuis le dossier `docs/`.

## Installation

```bash
npm ci
```

Le fichier `.npmrc` active `legacy-peer-deps` : PrimeNG 16 déclare Angular 16 comme
dépendance paire alors que le projet est en Angular 17.

## Développement

```bash
npm start          # http://localhost:4200
```

## Publication (GitHub Pages)

```bash
npm run build      # génère docs/ (prerendering de toutes les routes)
```

Puis commiter le dossier `docs/`. Le site est publié sur
https://manyann.github.io/nhbk/ (GitHub Pages : branche `main`, dossier `/docs`).

Le build de production utilise `baseHref: /nhbk/` (angular.json) ; `npm run build`
lance ensuite `scripts/github-pages.mjs` qui ajoute `404.html` et `.nojekyll`.
En local, `npm start` reste servi à la racine. Chaque route est prérendue dans son propre
`index.html`, ce qui permet d'ouvrir directement une URL profonde sur GitHub Pages.

Pendant le prerendering, le réseau Firestore est coupé (voir
`src/app/app.config.server.ts`) : les pages sont générées vides et chargent leurs
données dans le navigateur.

## Organisation

| Dossier | Contenu |
| --- | --- |
| `src/app` | shell de l'application, routes, services Firestore |
| `src/app/services` | accès Firestore + cache local (`StorageService`, expiration 2 h) |
| `src/component` | pages et composants (documentation, in-game, gestion, statistique…) |
| `src/services` | données statiques du jeu (objets, origines, métiers, compétences) |
| `src/assets` | images, PDF et feuilles de style partagées |

Le bouton « Vider le cache » de la page Gestion force le rechargement des données
depuis Firestore.
