# Consignes pour contribuer à NHBK (humains et IA)

Site d'aide au jeu de rôle médiéval fantastique de Manyann, inspiré de Naheulbeuk.
Publié sur https://manyann.github.io/ (GitHub Pages, dossier `docs/` de la branche `main`).

## Règles Git — à respecter strictement

- **Ne jamais pousser sur `main`.** La branche est protégée ; tout passe par une Pull Request que le propriétaire relit et fusionne.
- **Une branche par amélioration**, créée à partir de `main` à jour, avec ce préfixe :
  - `fix-…` : correction d'un bug (ex. `fix-calcul-rupture`)
  - `feat-…` : amélioration du code ou nouvelle fonctionnalité (ex. `feat-recettes-balles`)
  - `ui-…` : visuel ou ergonomie (ex. `ui-carte-bandeaux`)
- Si plusieurs branches se suivent, crée chacune **à partir de la précédente**, pour que les rebases restent simples.
- **Ne commite pas le dossier `docs/`** : c'est le site compilé, il est régénéré par le propriétaire au moment de publier.
- Messages de commit courts, en français : `fix: …`, `feat: …`, `ui: …`.
- Ne commite aucun secret ni fichier local (`.env`, clés, `settings.local.json`…).

## Esprit du jeu

- **Le jeu se joue sur papier.** Le site aide le MJ et les joueurs (règles, boutique, création, butin, suivi de session) ; il ne doit pas tout automatiser au point de dénaturer le jeu. En cas de doute, préférer afficher une règle plutôt que l'appliquer à la place du MJ.
- Tout le contenu visible est **en français**, avec les accents et l'apostrophe typographique `’` dans les textes de jeu.
- Ne pas modifier l'équilibrage du jeu (stats, prix, raretés, compétences, métiers) sans que le propriétaire l'ait demandé.

## Pile technique

- Angular 17 (composants *standalone*), PrimeNG 16, Leaflet pour la carte.
- Firebase / Firestore via `@angular/fire`. Lecture mise en cache dans le `localStorage` par `StorageService` (`src/app/services/storage.service.ts`).
- Pré-rendu SSR au build : **aucun accès à `window`, `document`, `localStorage` ou au réseau pendant le rendu serveur**. Utiliser `isPlatformBrowser(PLATFORM_ID)` ou un chargement dans `ngAfterViewInit` côté navigateur (voir `src/component/carte/carte.component.ts`).

## Commandes

```bash
npm install          # .npmrc contient legacy-peer-deps=true
npm start            # serveur de dev
npm run build        # build + pré-rendu dans docs/ (à lancer pour vérifier que tout compile)
```

Avant d'ouvrir une Pull Request : `npm run build` doit passer sans erreur (les trois erreurs « ERROR » de pré-rendu déjà présentes sont connues), puis annuler les changements de `docs/` (`git checkout -- docs`).

## Où se trouve quoi

- Données de jeu statiques :
  - objets : `src/services/items/data/*.data.ts` (armes, armures, accessoires, potions, flèches/balles/dispositifs, gemmes, ingrédients, services, recettes)
  - création : `src/services/creation/data/*.data.ts` (origines, métiers, compétences, sorts)
  - roulette du Prêtre de l'Ordre du destin : `src/services/creation/data/roulette-destin.data.ts`
- Rareté d'un objet = son `basePourcentage` (présence en boutique) : ≤42 Légendaire, ≤55 Excellence, ≤70 Artisan, ≤90 Qualité, sinon Pérave.
- Pages : `src/component/…` (boutique `in-game/shop`, butin `in-game/lootbox`, gestion de session `gestion`, statistiques et trophées `statistique`, carte `carte`, réputation `reputation`, documentation et compétences).
- Trophées : règles dans `src/app/services/trophes.service.ts` et `hero.service.ts`. Le **titre** d'un trophée doit être identique à celui de la collection Firestore `trophes`, sinon il ne s'affiche pas.
- Héros : un héros enregistré a un `metier` (métier actuel) et un `parcours` (liste des métiers, évolutions comprises).

## Conventions de code

- Noms et commentaires en français, comme le reste du code.
- Garder le style existant (Prettier : `npx prettier --write <fichiers>`).
- Les pages déjà prévues pour mobile le restent ; ne pas ajouter de mise en page mobile aux autres pages sans demande.
- Pas de nouvelle dépendance npm sans en parler dans la Pull Request.
- Nouvelle collection Firestore : la signaler dans la Pull Request (les règles de sécurité Firebase devront l'autoriser).

## Pull Request

Décrire en quelques lignes, en français :
- ce qui change, pour le joueur ou le MJ ;
- comment l'avoir vérifié (build, page testée, ordinateur/mobile) ;
- tout point d'équilibrage ou de règle à valider par le propriétaire.
