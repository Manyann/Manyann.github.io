export interface LigneRoulette {
  de: number;
  arme: string;
  commentaireArme?: string;
  armure: string;
  commentaireArmure?: string;
}

/** Roulette d'équipement du Prêtre de l'Ordre du destin, par niveau. */
export function getRouletteDestinData(): Record<string, LigneRoulette[]> {
  return {
    chance: [
      { de: 1, arme: 'Le Bâton de l’Éclipse', armure: 'Ensemble de mailles' },
      {
        de: 2,
        arme: 'Lame de combat',
        armure: 'Plastron de mailles travaillé + Casque de mailles travaillé',
      },
      {
        de: 3,
        arme: 'Masse Durandil',
        armure: 'Plastron de mailles travaillé + Casque de mailles renforcé',
      },
      {
        de: 4,
        arme: 'Hache 2 mains Durandil',
        commentaireArme: 'Donne Arme de Bourrin pour le combat',
        armure: 'Plastron de mailles travaillé + Casque de mailles',
      },
      {
        de: 5,
        arme: 'Hache Durandil',
        armure: 'Plastron de mailles travaillé',
      },
      { de: 6, arme: 'Epée Durandil', armure: 'Plastron de mailles' },
      { de: 7, arme: 'Dague Durandil', armure: 'Plastron de mailles' },
      { de: 8, arme: 'Bâton du Bois Mouillé', armure: 'Plastron de cuir' },
      {
        de: 9,
        arme: "Arc d'artisan renommé",
        commentaireArme: 'Flèches illimitées',
        armure: 'Plastron de cuir',
      },
      {
        de: 10,
        arme: 'Hache 2 mains de qualité correcte',
        commentaireArme: 'Donne Arme de Bourrin pour le combat',
        armure: 'Plastron de cuir',
      },
      { de: 11, arme: 'Epée de qualité correcte', armure: 'Plastron de cuir' },
      {
        de: 12,
        arme: 'Dague de qualité correcte',
        armure: 'Casque de cuir travaillé + Bottes de cuir travaillées',
      },
      {
        de: 13,
        arme: 'Bâton de Saule',
        armure: 'Casque de cuir travaillé + Bottes de cuir travaillées',
      },
      {
        de: 14,
        arme: 'Arbalète de qualité correcte',
        commentaireArme: 'Carreaux illimités',
        armure: 'Casque de cuir travaillé + Bottes de cuir travaillées',
      },
      {
        de: 15,
        arme: 'Masse pérave',
        armure: 'Casque de cuir travaillé + Bottes de cuir travaillées',
      },
      {
        de: 16,
        arme: 'Hache 2 mains pérave',
        commentaireArme: 'Donne Arme de Bourrin pour le combat',
        armure: 'Casque de cuir travaillé',
      },
      { de: 17, arme: 'Epée pérave', armure: 'Casque de cuir travaillé' },
      { de: 18, arme: 'Dague pérave', armure: 'Casque de cuir renforcé' },
      { de: 19, arme: 'Canne de Bois Mort', armure: 'Casque de cuir renforcé' },
      {
        de: 20,
        arme: 'Arc Pérave',
        commentaireArme: 'Flèches illimitées',
        armure: 'Casque de cuir',
      },
    ],
    karma: [
      { de: 1, arme: 'Le Brise-Monde', armure: 'Ensemble de plaque renforcé' },
      {
        de: 2,
        arme: 'Marteau de destruction',
        commentaireArme: 'Donne Arme de Bourrin pour le combat',
        armure: 'Ensemble de mailles travaillé',
      },
      {
        de: 3,
        arme: "Lame d'excellence x2",
        commentaireArme: 'Donne Ambidextrie pour le combat',
        armure: 'Plastron de plaque travaillé + Casque de plaque renforcé',
      },
      {
        de: 4,
        arme: 'Dague éthérée',
        armure: 'Plastron de plaque travaillé + Casque de mailles',
      },
      {
        de: 5,
        arme: 'Hache 2 mains de combat',
        commentaireArme: 'Donne Arme de Bourrin pour le combat',
        armure: 'Plastron de plaque travaillé',
      },
      {
        de: 6,
        arme: "Hache d'excellence",
        armure: 'Plastron de plaque travaillé',
      },
      {
        de: 7,
        arme: "Lame d'excellence",
        armure: 'Plastron de mailles renforcé',
      },
      {
        de: 8,
        arme: 'Le Bâton de l’Éclipse',
        armure: 'Plastron de mailles renforcé',
      },
      {
        de: 9,
        arme: "Arc d'excellence",
        commentaireArme: 'Flèches illimitées',
        armure: 'Plastron de mailles renforcé',
      },
      {
        de: 10,
        arme: "Epée d'artisan renommé",
        armure: 'Plastron de mailles + Casque de mailles',
      },
      {
        de: 11,
        arme: 'Dague de combat x2',
        commentaireArme: 'Donne Ambidextrie pour le combat',
        armure: 'Plastron de mailles + Casque de mailles',
      },
      {
        de: 12,
        arme: "Dague d'artisan renommé",
        armure: 'Plastron de mailles + Casque de mailles',
      },
      {
        de: 13,
        arme: 'Bâton du Bois Mouillé',
        armure: 'Plastron de mailles + Casque de mailles',
      },
      {
        de: 14,
        arme: "Arbalète d'artisan renommé",
        commentaireArme: 'Carreaux illimités',
        armure: 'Plastron de mailles + Casque de mailles',
      },
      {
        de: 15,
        arme: 'Dague de bonne qualité x2',
        commentaireArme: 'Donne Ambidextrie pour le combat',
        armure: 'Plastron de mailles',
      },
      {
        de: 16,
        arme: 'Arbalète de bonne qualité',
        commentaireArme: 'Carreaux illimités',
        armure: 'Plastron de mailles',
      },
      {
        de: 17,
        arme: 'Epée de qualité correcte',
        armure: 'Plastron de mailles',
      },
      {
        de: 18,
        arme: 'Dague de qualité correcte',
        armure: 'Plastron de mailles',
      },
      { de: 19, arme: 'Bâton de Saule', armure: 'Ensemble de cuir travaillé' },
      {
        de: 20,
        arme: 'Arc de qualité correcte',
        commentaireArme: 'Flèches illimitées',
        armure: 'Ensemble de cuir travaillé',
      },
    ],
    destin: [
      { de: 1, arme: 'Le Brise-Monde', armure: 'Ensemble de plaque travaillé' },
      {
        de: 2,
        arme: "Codex de l'infini",
        armure: 'Ensemble de plaque renforcé',
      },
      {
        de: 3,
        arme: 'Lame de dueliste x2',
        commentaireArme: 'Donne Ambidextrie pour le combat',
        armure: 'Ensemble de plaque',
      },
      { de: 4, arme: 'Le Bâton de l’Éclipse', armure: 'Ensemble de plaque' },
      {
        de: 5,
        arme: 'Dague éthérée x2',
        commentaireArme: 'Donne Ambidextrie pour le combat',
        armure: 'Ensemble de mailles travaillé',
      },
      {
        de: 6,
        arme: 'Marteau de destruction',
        commentaireArme: 'Donne Arme de Bourrin pour le combat',
        armure: 'Ensemble de mailles travaillé',
      },
      {
        de: 7,
        arme: "Masse d'Angmar",
        armure: 'Plastron de plaque travaillé + Casque de plaque renforcé',
      },
      {
        de: 8,
        arme: 'Pistolet perforant + Lance Durandil',
        commentaireArme: 'Donne Ambidextrie pour le combat',
        armure: 'Plastron de plaque travaillé + Casque de mailles',
      },
      {
        de: 9,
        arme: "Lame d'excellence x2",
        commentaireArme: 'Donne Ambidextrie pour le combat',
        armure: 'Plastron de plaque travaillé',
      },
      {
        de: 10,
        arme: "Arc d'yggdrasil + Dague éthérée",
        armure: 'Plastron de plaque travaillé',
      },
      {
        de: 11,
        arme: 'Arbalète de combat + Dague de combat',
        armure: 'Plastron de mailles renforcé',
      },
      {
        de: 12,
        arme: 'Epée Durandil + Epée de bonne qualité',
        commentaireArme: 'Donne Ambidextrie pour le combat',
        armure: 'Plastron de mailles + Casque de mailles',
      },
      {
        de: 13,
        arme: 'Epée Durandil',
        armure: 'Plastron de mailles + Casque de mailles',
      },
      {
        de: 14,
        arme: "Lance d'artisan renommé",
        armure: 'Plastron de mailles + Casque de mailles',
      },
      {
        de: 15,
        arme: "Dague d'artisan renommé x2",
        commentaireArme: 'Donne Ambidextrie pour le combat',
        armure: 'Plastron de mailles',
      },
      {
        de: 16,
        arme: "Masse d'artisan renommé",
        armure: 'Plastron de mailles',
      },
      { de: 17, arme: 'Epée de bonne qualité', armure: 'Plastron de mailles' },
      {
        de: 18,
        arme: 'Epée de qualité correcte',
        armure: 'Ensemble de cuir travaillé',
      },
      {
        de: 19,
        arme: 'Hache 2 mains de qualité correcte',
        armure: 'Ensemble de cuir travaillé',
      },
      {
        de: 20,
        arme: 'Hache de qualité correcte',
        armure: 'Ensemble de cuir travaillé',
      },
    ],
  };
}
