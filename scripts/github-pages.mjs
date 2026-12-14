// Finalise docs/ pour GitHub Pages (lancé automatiquement après `npm run build`).
// - 404.html : copie de index.html, pour qu'une URL inconnue charge l'appli
//   (qui redirige alors vers l'accueil) au lieu de la page 404 de GitHub
// - .nojekyll : GitHub sert les fichiers tels quels, sans passer par Jekyll
import { copyFileSync, existsSync, writeFileSync } from 'node:fs';

const dossier = 'docs';
if (!existsSync(`${dossier}/index.html`)) {
  console.error(`${dossier}/index.html introuvable : le build a-t-il échoué ?`);
  process.exit(1);
}
copyFileSync(`${dossier}/index.html`, `${dossier}/404.html`);
writeFileSync(`${dossier}/.nojekyll`, '');
console.log('docs/ prêt pour GitHub Pages (404.html, .nojekyll)');
