import { createMetiers } from './data/metiers.data';
import { createOrigines } from './data/origines.data';
import { Metier } from './models/creation.model';

/**
 * Pont entre les codes des héros enregistrés (slugs Firestore, ex.
 * « chasseur-de-monstres ») et l'arbre des métiers local (shortCodes).
 */

/** Slugs historiques qui ne suivent pas le nom du métier */
const SLUGS_SPECIAUX: Record<string, string> = {
  Artisan: 'artisant',
  'Mage, Sorcier': 'mage',
};

export function slugifier(valeur: string): string {
  return valeur
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-+)|(-+$)/g, '');
}

export function slugMetier(metier: Metier): string {
  return SLUGS_SPECIAUX[metier.nom] ?? slugifier(metier.nom);
}

export interface EvolutionPossible {
  slug: string;
  nom: string;
  /** Interdit par l'origine du héros */
  interdit: boolean;
}

export class MetierEvolution {
  private static metiers = createMetiers();
  private static origines = createOrigines();

  static getMetierBySlug(slug: string): Metier | undefined {
    return this.metiers.find((m) => slugMetier(m) === slug);
  }

  /** Nom lisible d'un métier enregistré (slug), sinon le slug tel quel */
  static getNom(slug: string): string {
    return this.getMetierBySlug(slug)?.nom ?? slug;
  }

  /** Sous-métiers directs du métier actuel, en signalant ceux que l'origine interdit */
  static getEvolutions(
    slugActuel: string,
    slugOrigine: string,
  ): Array<EvolutionPossible> {
    const actuel = this.getMetierBySlug(slugActuel);
    if (!actuel) return [];

    const origine = this.origines.find((o) => slugifier(o.nom) === slugOrigine);
    const interdits = origine?.restrictionsMetierShortCode ?? [];

    return this.metiers
      .filter((m) => m.shortCodeParents.includes(actuel.shortCode))
      .map((m) => ({
        slug: slugMetier(m),
        nom: m.nom,
        interdit: interdits.includes(m.shortCode),
      }));
  }
}
