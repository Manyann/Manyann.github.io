/** Un matériau de recette (Poudre noire, métaux, gemmes : voir gemmes.data ; venins : ingredients.data) */
export interface MateriauRecette {
  libelle: string;
  quantite: number;
}

/** Recette de fabrication d'un dispositif de l'Artificier */
export interface RecetteArtificier {
  /** Même nom que le dispositif vendu dans l'onglet Munitions */
  nom: string;
  /** Niveau d'Artificier requis pour le fabriquer */
  niveau: number;
  materiaux: MateriauRecette[];
  /** Absent : dispositif. 'balle' : lot de 5 balles. */
  type?: 'balle';
}

export const getRecettesArtificierData = (): RecetteArtificier[] => {
  return [
    {
      nom: "Feu d'artifice",
      niveau: 1,
      materiaux: [
        { libelle: 'Poudre noire', quantite: 1 },
        { libelle: 'Cuivre', quantite: 1 },
      ],
    },
    {
      nom: 'Fumigène',
      niveau: 1,
      materiaux: [
        { libelle: 'Poudre noire', quantite: 1 },
        { libelle: 'Étain', quantite: 1 },
      ],
    },
    {
      nom: 'Incendiaire',
      niveau: 1,
      materiaux: [
        { libelle: 'Poudre noire', quantite: 2 },
        { libelle: 'Bronze', quantite: 1 },
      ],
    },
    {
      nom: 'Fragmentation',
      niveau: 3,
      materiaux: [
        { libelle: 'Poudre noire', quantite: 2 },
        { libelle: 'Fer brut', quantite: 3 },
      ],
    },
    {
      nom: 'Explosif',
      niveau: 3,
      materiaux: [
        { libelle: 'Poudre noire', quantite: 3 },
        { libelle: 'Acier simple', quantite: 1 },
      ],
    },
    {
      nom: 'Mine',
      niveau: 5,
      materiaux: [
        { libelle: 'Poudre noire', quantite: 3 },
        { libelle: 'Fer brut', quantite: 2 },
        { libelle: 'Étain', quantite: 1 },
        { libelle: 'Cuivre', quantite: 1 },
      ],
    },
    {
      nom: 'Obus de mortier',
      niveau: 5,
      materiaux: [
        { libelle: 'Poudre noire', quantite: 4 },
        { libelle: 'Bronze', quantite: 1 },
        { libelle: 'Fer brut', quantite: 1 },
      ],
    },
    {
      nom: 'Mortier',
      niveau: 5,
      materiaux: [
        { libelle: 'Acier simple', quantite: 12 },
        { libelle: 'Bronze', quantite: 5 },
      ],
    },
    {
      nom: 'Grappin à poudre',
      niveau: 1,
      materiaux: [
        { libelle: 'Poudre noire', quantite: 1 },
        { libelle: 'Acier simple', quantite: 2 },
        { libelle: 'Cuivre', quantite: 1 },
      ],
    },
    {
      nom: 'Fusée éclairante',
      niveau: 3,
      materiaux: [
        { libelle: 'Poudre noire', quantite: 1 },
        { libelle: 'Quartz taillé', quantite: 1 },
      ],
    },
    {
      nom: 'Grenade de givre',
      niveau: 5,
      materiaux: [
        { libelle: 'Poudre noire', quantite: 2 },
        { libelle: 'Saphir', quantite: 1 },
      ],
    },
    {
      nom: 'Bombe de silence',
      niveau: 5,
      materiaux: [
        { libelle: 'Poudre noire', quantite: 2 },
        { libelle: 'Améthyste', quantite: 1 },
      ],
    },
    {
      nom: 'Charge de Mithril',
      niveau: 7,
      materiaux: [
        { libelle: 'Poudre noire', quantite: 4 },
        { libelle: 'Mithril', quantite: 1 },
      ],
    },
    // Balles : une recette donne un lot de 5
    {
      nom: 'Balle de fer',
      niveau: 1,
      type: 'balle',
      materiaux: [{ libelle: 'Fer brut', quantite: 0.5 }],
    },
    {
      nom: 'Balle traçante',
      niveau: 1,
      type: 'balle',
      materiaux: [{ libelle: 'Fer brut', quantite: 1 }],
    },
    {
      nom: 'Balle dum-dum',
      niveau: 1,
      type: 'balle',
      materiaux: [{ libelle: 'Cuivre', quantite: 1 }],
    },
    {
      nom: 'Balle à haute vélocité',
      niveau: 3,
      type: 'balle',
      materiaux: [
        { libelle: 'Fer brut', quantite: 1 },
        { libelle: 'Cuivre', quantite: 1 },
      ],
    },
    {
      nom: 'Balle subsonique',
      niveau: 3,
      type: 'balle',
      materiaux: [{ libelle: 'Étain', quantite: 1 }],
    },
    {
      nom: 'Balle incendiaire',
      niveau: 3,
      type: 'balle',
      materiaux: [
        { libelle: 'Poudre noire', quantite: 1 },
        { libelle: 'Cuivre', quantite: 1 },
      ],
    },
    {
      nom: 'Balle blindée',
      niveau: 3,
      type: 'balle',
      materiaux: [
        { libelle: 'Fer brut', quantite: 1 },
        { libelle: 'Étain', quantite: 1 },
      ],
    },
    {
      nom: 'Balle empoisonnée',
      niveau: 5,
      type: 'balle',
      materiaux: [
        { libelle: 'Fer brut', quantite: 1 },
        { libelle: 'Venin de cobra cracheur', quantite: 4 },
      ],
    },
    {
      nom: 'Balle explosive',
      niveau: 5,
      type: 'balle',
      materiaux: [
        { libelle: 'Poudre noire', quantite: 2 },
        { libelle: 'Acier simple', quantite: 1 },
      ],
    },
    {
      nom: "Balle d'argent",
      niveau: 7,
      type: 'balle',
      materiaux: [
        { libelle: 'Poudre noire', quantite: 1 },
        { libelle: 'Argent brut', quantite: 4 },
      ],
    },
  ];
};
