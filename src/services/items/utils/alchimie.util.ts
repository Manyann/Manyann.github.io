import { Accessoire, Fleche, Ingredient, Potion } from '../models/item.model';

/** Ingrédient tel qu'affiché dans une recette de l'atelier */
export interface IngredientRecette {
  libelle: string;
  zone: string;
  prix: number;
}

/** Ce que produit une recette, quand l'objet existe dans les données */
export interface ResultatRecette {
  type: 'Potion' | 'Accessoire' | 'Flèche' | 'Carreau';
  prix?: number;
  effets: string[];
  informations?: string;
}

export interface RecetteAtelier {
  nom: string;
  ingredients: IngredientRecette[];
  resultat?: ResultatRecette;
}

export interface RecettePossible {
  recette: RecetteAtelier;
  manquants: IngredientRecette[];
}

/**
 * Clé de rapprochement recette ↔ objet : insensible à la casse et au type
 * d'apostrophe (' ou ’), pour qu'une petite différence d'écriture entre
 * les données n'empêche pas d'afficher l'objet produit.
 */
export const cleRecette = (nom: string): string =>
  nom.replace(/[’‘`]/g, "'").trim().toLowerCase();

/**
 * Regroupe les ingrédients par recette. Règle du jeu : une recette
 * demande TOUS les ingrédients qui la mentionnent dans leur « utilité ».
 */
export const construireRecettes = (
  ingredients: Ingredient[],
  resultats: Map<string, ResultatRecette> = new Map(),
): RecetteAtelier[] => {
  const parRecette = new Map<string, IngredientRecette[]>();

  for (const ingredient of ingredients) {
    for (const usage of ingredient.utilite) {
      const liste = parRecette.get(usage) ?? [];
      liste.push({
        libelle: ingredient.libelle,
        zone: ingredient.zone,
        prix: ingredient.prix,
      });
      parRecette.set(usage, liste);
    }
  }

  return Array.from(parRecette.entries())
    .map(([nom, liste]) => ({
      nom,
      ingredients: liste.sort((a, b) => a.libelle.localeCompare(b.libelle)),
      resultat: resultats.get(cleRecette(nom)),
    }))
    .sort((a, b) => a.nom.localeCompare(b.nom));
};

/**
 * Pour chaque recette dont on possède au moins un ingrédient, liste les
 * ingrédients encore manquants. Les recettes complètes ont 0 manquant.
 */
export const evaluerRecettes = (
  recettes: RecetteAtelier[],
  possedes: ReadonlySet<string>,
): RecettePossible[] =>
  recettes
    .filter((r) => r.ingredients.some((i) => possedes.has(i.libelle)))
    .map((recette) => ({
      recette,
      manquants: recette.ingredients.filter((i) => !possedes.has(i.libelle)),
    }));

const STATS: Array<[keyof Potion & keyof Accessoire, string]> = [
  ['vie', 'Vie'],
  ['mana', 'Mana'],
  ['courage', 'Courage'],
  ['intelligence', 'Intelligence'],
  ['charisme', 'Charisme'],
  ['adresse', 'Adresse'],
  ['force', 'Force'],
  ['chance', 'Chance'],
  ['attaque', 'Attaque'],
  ['parade', 'Parade'],
  ['rupture', 'Rupture'],
];

/** Valeur réellement renseignée ('' et '-' signifient « rien ») */
const renseigne = (valeur: unknown): boolean => {
  const v = `${valeur ?? ''}`.trim();
  return v !== '' && v !== '-';
};

const avecSigne = (valeur: string): string =>
  /^\d/.test(valeur) ? `+${valeur}` : valeur;

const effetsStats = (objet: Potion | Accessoire): string[] =>
  STATS.filter(([cle]) => renseigne(objet[cle])).map(
    ([cle, libelle]) => `${libelle} ${avecSigne(`${objet[cle]}`.trim())}`,
  );

const texte = (valeur: string | undefined): string | undefined =>
  valeur && renseigne(valeur) ? valeur.trim() : undefined;

/** Index « clé de recette → objet produit » à partir des données d'objets */
export const indexerResultats = (
  potions: Potion[],
  accessoires: Accessoire[],
  fleches: Fleche[],
): Map<string, ResultatRecette> => {
  const index = new Map<string, ResultatRecette>();

  for (const f of fleches) {
    index.set(cleRecette(f.libelle), {
      type: f.categorie?.code === 'carreau' ? 'Carreau' : 'Flèche',
      prix: f.prix,
      effets: texte(f.degat) ? [`Dégâts ${f.degat}`] : [],
      informations: texte(f.informations),
    });
  }
  for (const a of accessoires) {
    const effets = effetsStats(a);
    if (texte(a.armure)) effets.unshift(`Armure ${avecSigne(a.armure)}`);
    index.set(cleRecette(a.libelle), {
      type: 'Accessoire',
      prix: a.prix,
      effets,
      informations: texte(a.informations),
    });
  }
  // Les potions en dernier : elles priment en cas d'homonyme
  for (const p of potions) {
    const effets = effetsStats(p);
    if (texte(p.duree)) effets.push(`Durée ${p.duree}`);
    index.set(cleRecette(p.libelle), {
      type: 'Potion',
      prix: p.prix,
      effets,
      informations: texte(p.informations),
    });
  }
  return index;
};
