import { Trophe } from '../../../app/services/statistiques.service';

/** Rang d'un trophée, d'après sa catégorie en base */
export interface RangTrophe {
  categorie: number;
  nom: string;
  /** Les trophées secrets restent cachés tant qu'ils ne sont pas obtenus */
  secret: boolean;
}

/** Du plus rare au plus commun */
export const RANGS_TROPHES: RangTrophe[] = [
  { categorie: 12, nom: 'Céleste', secret: true },
  { categorie: 11, nom: 'Mythique', secret: true },
  { categorie: 10, nom: 'Légendaire', secret: true },
  { categorie: 8, nom: 'Diamant', secret: true },
  { categorie: 5, nom: 'Platine', secret: true },
  { categorie: 1, nom: 'Or', secret: false },
  { categorie: 2, nom: 'Argent', secret: false },
  { categorie: 3, nom: 'Bronze', secret: false },
  { categorie: 0, nom: 'Émeraude', secret: false },
];

export interface ProgressionRang extends RangTrophe {
  obtenus: number;
  total: number;
}

export function rangDe(categorie: number): RangTrophe {
  return (
    RANGS_TROPHES.find((r) => r.categorie === Number(categorie)) ?? {
      categorie: Number(categorie),
      nom: `Rang ${categorie}`,
      secret: Number(categorie) > 3,
    }
  );
}

export function estSecretCache(trophe: Trophe): boolean {
  return !trophe.possede && rangDe(trophe.categorie).secret;
}

/** Rang du plus rare au plus commun, puis obtenus d'abord, puis par titre */
export function trierTrophes(trophes: Trophe[]): Trophe[] {
  const ordre = (t: Trophe) => {
    const index = RANGS_TROPHES.findIndex(
      (r) => r.categorie === Number(t.categorie),
    );
    return index === -1 ? RANGS_TROPHES.length : index;
  };
  return [...trophes].sort(
    (a, b) =>
      ordre(a) - ordre(b) ||
      Number(b.possede) - Number(a.possede) ||
      a.titre.localeCompare(b.titre),
  );
}

/** Progression par rang, en ne gardant que les rangs présents */
export function progressionParRang(trophes: Trophe[]): ProgressionRang[] {
  return RANGS_TROPHES.map((rang) => {
    const duRang = trophes.filter((t) => Number(t.categorie) === rang.categorie);
    return {
      ...rang,
      obtenus: duRang.filter((t) => t.possede).length,
      total: duRang.length,
    };
  }).filter((r) => r.total > 0);
}
