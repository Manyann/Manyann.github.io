#!/bin/sh
# À lancer à la racine de ton clone nhbk, sur main à jour (70c6b06 ou après).
# Remplace les branches locales du même nom, puis les pousse (jamais main).
set -e
BUNDLE="${1:-nhbk-branches.bundle}"
git fetch --force "$BUNDLE" 'refs/heads/*:refs/heads/*'
for b in fix-build-production fix-storage-ssr fix-equipement-heros fix-combat-degats-trophees fix-toaster-severites fix-routes-inconnues fix-lootbox-minuteurs fix-mob-enregistre-cache feat-nettoyage-depot feat-images-cartes-webp ui-cartes-navigation ui-sidebar-mobile ui-gestion-ergonomie ui-titres-pages fix-combat-armure-magique ui-combat-ciblage fix-combat-debordement-mobile; do
  git push --force-with-lease -u origin "$b"
done
