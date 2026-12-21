import { Fleche } from '../models/item.model';

export const getFlechesData = (): Fleche[] => {
  // MAJ dans le but de rendre plus attrayant les personnages distances
  return [
    {
      libelle: 'Flèche de base',
      degat: '-',
      prix: 1,
      basePourcentage: 95,
      informations: 'Lot de 5',
      categorie: {
        code: 'fleche',
        libelle: 'Flèche',
      },
    },
    {
      libelle: 'Flèche grappin',
      degat: '-',
      prix: 5,
      basePourcentage: 90,
      informations: 'Lot de 5. Permet d’accrocher une corde',
      categorie: {
        code: 'fleche',
        libelle: 'Flèche',
      },
    },
    {
      libelle: 'Flèche de guerre',
      degat: '2',
      prix: 5,
      basePourcentage: 80,
      informations: 'Lot de 5',
      categorie: {
        code: 'fleche',
        libelle: 'Flèche',
      },
    },
    {
      libelle: 'Flèche rapide',
      degat: '-',
      prix: 5,
      basePourcentage: 80,
      informations: 'Lot de 5. Cible : ESQ -2',
      categorie: {
        code: 'fleche',
        libelle: 'Flèche',
      },
    },
    {
      libelle: 'Flèche jumelle',
      degat: '-',
      prix: 5,
      basePourcentage: 70,
      informations: 'Lot de 5. AD-3. Vise 1 cible et son allié le plus proche',
      categorie: {
        code: 'fleche',
        libelle: 'Flèche',
      },
    },
    {
      libelle: 'Flèche glacée',
      degat: '-',
      prix: 10,
      basePourcentage: 70,
      informations: 'Cible : ESQ -2 permanent',
      categorie: {
        code: 'fleche',
        libelle: 'Flèche',
      },
    },
    {
      libelle: 'Flèche de chasse',
      degat: '2',
      prix: 10,
      basePourcentage: 60,
      informations: 'Lot de 5. +2 dégâts contre les animaux',
      categorie: {
        code: 'fleche',
        libelle: 'Flèche',
      },
    },
    {
      libelle: 'Flèche incapacitante',
      degat: '-',
      prix: 15,
      basePourcentage: 60,
      informations: 'Cible : AT -2',
      categorie: {
        code: 'fleche',
        libelle: 'Flèche',
      },
    },
    {
      libelle: 'Flèche barbelée',
      degat: '2',
      prix: 25,
      basePourcentage: 40,
      informations: 'Inflige hémoragie',
      categorie: {
        code: 'fleche',
        libelle: 'Flèche',
      },
    },
    {
      libelle: 'Flèche renforcée',
      degat: '2',
      prix: 150,
      basePourcentage: 40,
      informations: 'Lot de 5. Récupéré à la fin du combat',
      categorie: {
        code: 'fleche',
        libelle: 'Flèche',
      },
    },
    {
      libelle: 'Flèche éthérée',
      degat: '-',
      prix: 50,
      basePourcentage: 25,
      informations: 'Dégat de l arme devienne magique',
      categorie: {
        code: 'fleche',
        libelle: 'Flèche',
      },
    },
    {
      libelle: 'Flèche bénite',
      degat: '-',
      prix: 200,
      basePourcentage: 15,
      informations: 'Critique sur 1-10',
      categorie: {
        code: 'fleche',
        libelle: 'Flèche',
      },
    },
    {
      libelle: 'Carreau de base',
      degat: '-',
      prix: 1,
      basePourcentage: 95,
      informations: 'Lot de 5',
      categorie: {
        code: 'carreau',
        libelle: 'Carreau',
      },
    },
    {
      libelle: 'Carreau de guerre',
      degat: '3',
      prix: 10,
      basePourcentage: 90,
      informations: 'Lot de 5',
      categorie: {
        code: 'carreau',
        libelle: 'Carreau',
      },
    },
    {
      libelle: 'Carreau rapide',
      degat: '-',
      prix: 10,
      basePourcentage: 75,
      informations: 'Lot de 5. Cible : ESQ -2',
      categorie: {
        code: 'carreau',
        libelle: 'Carreau',
      },
    },
    {
      libelle: 'Carreau électrique',
      degat: '-',
      prix: 15,
      basePourcentage: 70,
      informations: 'Touche la cible et tous les ennemies en ligne droite',
      categorie: {
        code: 'carreau',
        libelle: 'Carreau',
      },
    },
    {
      libelle: 'Carreau de chasse',
      degat: '2',
      prix: 15,
      basePourcentage: 70,
      informations: 'Lot de 5. +2 dégâts contre les animaux',
      categorie: {
        code: 'carreau',
        libelle: 'Carreau',
      },
    },
    {
      libelle: 'Carreau incapacitant',
      degat: '-',
      prix: 25,
      basePourcentage: 60,
      informations: 'Cible rate un assaut',
      categorie: {
        code: 'carreau',
        libelle: 'Carreau',
      },
    },
    {
      libelle: 'Carreau triple',
      degat: '-',
      prix: 30,
      basePourcentage: 40,
      informations:
        'Lot de 5. AD-3. Vise 1 cible et ses 2 alliés les plus proches',
      categorie: {
        code: 'carreau',
        libelle: 'Carreau',
      },
    },
    {
      libelle: 'Carreau barbelé',
      degat: '2',
      prix: 35,
      basePourcentage: 40,
      informations: 'Inflige hémoragie',
      categorie: {
        code: 'carreau',
        libelle: 'Carreau',
      },
    },
    {
      libelle: 'Carreau éthéré',
      degat: '-',
      prix: 75,
      basePourcentage: 25,
      informations: 'Dégat de l arme devienne magique',
      categorie: {
        code: 'carreau',
        libelle: 'Carreau',
      },
    },
    {
      libelle: 'Carreau renforcé',
      degat: '3',
      prix: 150,
      basePourcentage: 40,
      informations: 'Lot de 5. Récupéré à la fin du combat',
      categorie: {
        code: 'carreau',
        libelle: 'Carreau',
      },
    },
    {
      libelle: 'Carreau béni',
      degat: '-',
      prix: 220,
      basePourcentage: 15,
      informations: 'Critique sur 1-10',
      categorie: {
        code: 'carreau',
        libelle: 'Carreau',
      },
    },
    //#region Balles (dégâts : distance/près)
    {
      libelle: 'Balle de fer',
      degat: '-',
      prix: 2,
      basePourcentage: 95,
      informations: 'Lot de 5. La munition de base.',
      categorie: {
        code: 'balle',
        libelle: 'Balle',
      },
    },
    {
      libelle: 'Balle dum-dum',
      degat: '-2/+3',
      prix: 10,
      basePourcentage: 80,
      informations: 'Lot de 5.',
      categorie: {
        code: 'balle',
        libelle: 'Balle',
      },
    },
    {
      libelle: 'Balle à haute vélocité',
      degat: '+2/0',
      prix: 15,
      basePourcentage: 75,
      informations: 'Lot de 5. Cible : ESQ -2.',
      categorie: {
        code: 'balle',
        libelle: 'Balle',
      },
    },
    {
      libelle: 'Balle subsonique',
      degat: '-1/-1',
      prix: 15,
      basePourcentage: 70,
      informations: 'Lot de 5. Tir silencieux.',
      categorie: {
        code: 'balle',
        libelle: 'Balle',
      },
    },
    {
      libelle: 'Balle traçante',
      degat: '-',
      prix: 4,
      basePourcentage: 65,
      informations: 'Marque la cible : alliés +2 AT contre elle pendant 2 assauts.',
      categorie: {
        code: 'balle',
        libelle: 'Balle',
      },
    },
    {
      libelle: 'Balle incendiaire',
      degat: '-',
      prix: 20,
      basePourcentage: 55,
      informations: 'Enflamme la cible : 2 dégâts de feu au début de ses 2 assauts suivants.',
      categorie: {
        code: 'balle',
        libelle: 'Balle',
      },
    },
    {
      libelle: 'Balle blindée',
      degat: '-1/-1',
      prix: 20,
      basePourcentage: 45,
      informations: 'Ignore 2 PR. Récupéré a la fin du combat.',
      categorie: {
        code: 'balle',
        libelle: 'Balle',
      },
    },
    {
      libelle: 'Balle empoisonnée',
      degat: '-',
      prix: 50,
      basePourcentage: 40,
      informations: 'Cible : AD/AT/PRD -1 par tour (3 stack max).',
      categorie: {
        code: 'balle',
        libelle: 'Balle',
      },
    },
    {
      libelle: 'Balle explosive',
      degat: '-2/-2',
      prix: 60,
      basePourcentage: 30,
      informations: '1D brut à la cible et allié le plus proche.',
      categorie: {
        code: 'balle',
        libelle: 'Balle',
      },
    },
    {
      libelle: 'Balle d\'argent',
      degat: '-',
      prix: 250,
      basePourcentage: 15,
      informations: 'Critique sur 1-10. +30 dégâts contre les morts-vivants et lycanthropes.',
      categorie: {
        code: 'balle',
        libelle: 'Balle',
      },
    },
    //#endregion
    //#region Dispositifs de l'Artificier (prix boutique = 2 x fabrication)
    {
      libelle: 'Feu d\'artifice',
      degat: '-',
      prix: 20,
      basePourcentage: 80,
      informations: 'Les animaux fuient. Signal visible à plusieurs kilomètres. Zone : 3 m. Artificier niveau 1. Fabrication : 1 Poudre noire, 1 Cuivre (10 PO).',
      categorie: {
        code: 'dispositif',
        libelle: 'Dispositif',
      },
    },
    {
      libelle: 'Fumigène',
      degat: '-',
      prix: 26,
      basePourcentage: 80,
      informations: 'Pendant 3 assauts, impossible de viser à travers la fumée. Ceux qui sont dedans ont AT -2 et PRD -2. Zone : 4 m. Artificier niveau 1. Fabrication : 1 Poudre noire, 1 Étain (13 PO).',
      categorie: {
        code: 'dispositif',
        libelle: 'Dispositif',
      },
    },
    {
      libelle: 'Incendiaire',
      degat: '1D+2',
      prix: 44,
      basePourcentage: 80,
      informations: 'Les cibles prennent feu : Brulure. Zone : 2 m. Artificier niveau 1. Fabrication : 2 Poudre noire, 1 Bronze (22 PO).',
      categorie: {
        code: 'dispositif',
        libelle: 'Dispositif',
      },
    },
    {
      libelle: 'Fragmentation',
      degat: '2D+2',
      prix: 32,
      basePourcentage: 65,
      informations: 'Zone : 2 m. Artificier niveau 3. Fabrication : 2 Poudre noire, 3 Fer brut (16 PO).',
      categorie: {
        code: 'dispositif',
        libelle: 'Dispositif',
      },
    },
    {
      libelle: 'Explosif',
      degat: '3D',
      prix: 70,
      basePourcentage: 65,
      informations: 'Détruit une porte, un mur léger ou un obstacle. Test de FO, sinon renversé. Zone : 1 m. Artificier niveau 3. Fabrication : 3 Poudre noire, 1 Acier simple (35 PO).',
      categorie: {
        code: 'dispositif',
        libelle: 'Dispositif',
      },
    },
    {
      libelle: 'Mine',
      degat: '2D+4',
      prix: 64,
      basePourcentage: 50,
      informations: 'Posée au sol (1 assaut). Explose au passage et renverse la cible. Zone : 1 m. Artificier niveau 5. Fabrication : 3 Poudre noire, 2 Fer brut, 1 Étain, 1 Cuivre (32 PO).',
      categorie: {
        code: 'dispositif',
        libelle: 'Dispositif',
      },
    },
    {
      libelle: 'Obus de mortier',
      degat: '3D+2',
      prix: 68,
      basePourcentage: 50,
      informations: 'Nécessite un Mortier. Zone : 3 m. Artificier niveau 5. Fabrication : 4 Poudre noire, 1 Bronze, 1 Fer brut (34 PO).',
      categorie: {
        code: 'dispositif',
        libelle: 'Dispositif',
      },
    },
    {
      libelle: 'Mortier',
      degat: '-',
      prix: 600,
      basePourcentage: 50,
      informations: 'Arme lourde, 1 assaut d\'installation. Tire les obus de mortier. Zone : Portée 30 m. Artificier niveau 5. Fabrication : 12 Acier simple, 5 Bronze (300 PO).',
      categorie: {
        code: 'dispositif',
        libelle: 'Dispositif',
      },
    },
    {
      libelle: 'Grappin à poudre',
      degat: '-',
      prix: 100,
      basePourcentage: 80,
      informations: 'Grimper ou franchir un obstacle. En combat, attire une cible au contact (test de FO pour résister). Zone : 20 m. Artificier niveau 1. Fabrication : 1 Poudre noire, 2 Acier simple, 1 Cuivre (50 PO).',
      categorie: {
        code: 'dispositif',
        libelle: 'Dispositif',
      },
    },
    {
      libelle: 'Fusée éclairante',
      degat: '-',
      prix: 150,
      basePourcentage: 65,
      informations: 'Agit comme detection de : piège, cache, invisible, magique, etc. Zone : 20 m. Artificier niveau 3. Fabrication : 1 Poudre noire, 1 Quartz taillé (75 PO).',
      categorie: {
        code: 'dispositif',
        libelle: 'Dispositif',
      },
    },
    {
      libelle: 'Grenade de givre',
      degat: '2D (froid)',
      prix: 420,
      basePourcentage: 40,
      informations: 'Magique. Les cibles sont prises dans la glace : AD -2 et impossible de se déplacer pendant 1 assaut. Zone : 2 m. Artificier niveau 5. Fabrication : 2 Poudre noire, 1 Saphir (210 PO).',
      categorie: {
        code: 'dispositif',
        libelle: 'Dispositif',
      },
    },
    {
      libelle: 'Bombe de silence',
      degat: '-',
      prix: 220,
      basePourcentage: 50,
      informations: 'Pendant 2 assauts, aucun sort ne peut être lancé. Zone : 4 m. Artificier niveau 5. Fabrication : 2 Poudre noire, 1 Améthyste (110 PO).',
      categorie: {
        code: 'dispositif',
        libelle: 'Dispositif',
      },
    },
    {
      libelle: 'Charge de Mithril',
      degat: '4D+4',
      prix: 2040,
      basePourcentage: 20,
      informations: '3 Charges. Détruit n\'importe quelle structure (mur, porte, pilier). Ignore la PR. Zone : 2 m. Artificier niveau 7. Fabrication : 4 Poudre noire, 1 Mithril (1020 PO).',
      categorie: {
        code: 'dispositif',
        libelle: 'Dispositif',
      },
    },
    //#endregion
  ];
};
