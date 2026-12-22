import { Categorie } from '../models/item.model';

/** Prestation proposée en ville (soins, forge, runes, hébergement…). */
export interface ServiceBoutique {
  libelle: string;
  /** Prix en PO, ou formule (« 3 / personne », « Sur devis »…). */
  prix: string;
  prestataire: string;
  informations: string;
  /** 0 bourgade, 1 petite ville, 2 moyenne ville, 3 grande ville, 4 capitale. */
  minVille: number;
  /** Régions où le service existe. Absent : partout. */
  regions?: string[];
  categorie: Categorie;
}

export const SERVICE_CATEGORIES: Categorie[] = [
  { code: 'service-soins', libelle: 'Soins et restauration' },
  { code: 'service-forge', libelle: 'Forge et réparation' },
  { code: 'service-runes', libelle: 'Runes et enchantements' },
  { code: 'service-rituels', libelle: 'Rituels et exorcismes' },
  { code: 'service-ingenierie', libelle: 'Ingénierie' },
  { code: 'service-expertise', libelle: 'Expertise et érudition' },
  { code: 'service-hebergement', libelle: 'Hébergement' },
  { code: 'service-transport', libelle: 'Transport et mercenariat' },
];

/** Libellés courts, pour les switchs de filtre de la boutique. */
export const SERVICE_CATEGORIES_COURTES: Categorie[] = [
  { code: 'service-soins', libelle: 'Soins' },
  { code: 'service-forge', libelle: 'Forge' },
  { code: 'service-runes', libelle: 'Runes' },
  { code: 'service-rituels', libelle: 'Rituels' },
  { code: 'service-ingenierie', libelle: 'Ingénierie' },
  { code: 'service-expertise', libelle: 'Expertise' },
  { code: 'service-hebergement', libelle: 'Hébergement' },
  { code: 'service-transport', libelle: 'Transport' },
];

const categorie = (code: string): Categorie =>
  SERVICE_CATEGORIES.find((x) => x.code === code)!;

export function getServicesData(): ServiceBoutique[] {
  return [
    {
      libelle: 'Soin mineur',
      prix: '5',
      prestataire: 'Mage d’eau / Sylvain',
      informations: 'Rend 1D + 1 EV (Soin mineur ou Soin de la forêt).',
      minVille: 0,
      categorie: categorie('service-soins'),
    },
    {
      libelle: 'Soin sacerdotal',
      prix: '5',
      prestataire: 'Prêtre du Cycle éternel',
      informations: 'Rend 5 EV + niveau du prêtre (Soin).',
      minVille: 1,
      categorie: categorie('service-soins'),
    },
    {
      libelle: 'Soin majeur',
      prix: '10',
      prestataire: 'Mage d’eau / Sylvain',
      informations: 'Rend 2D + 2 + 1D4 EV (Soin majeur ou Soin sylvestre).',
      minVille: 2,
      categorie: categorie('service-soins'),
    },
    {
      libelle: 'Soin de groupe',
      prix: '3 / personne',
      prestataire: 'Prêtre du Cycle éternel',
      informations:
        'Rend 3 EV + niveau du prêtre à chaque bénéficiaire (minimum 3 personnes).',
      minVille: 1,
      categorie: categorie('service-soins'),
    },
    {
      libelle: 'Restauration de mana',
      prix: '2',
      prestataire: 'Mage d’eau / Sylvain',
      informations:
        'Rend 1D4 + 2 PA (Restauration PA ou Restauration de la nature).',
      minVille: 1,
      categorie: categorie('service-soins'),
    },
    {
      libelle: 'Purge',
      prix: '50',
      prestataire: 'Mage d’eau',
      informations:
        'Retire une altération d’état, selon les conditions du sort.',
      minVille: 2,
      categorie: categorie('service-soins'),
    },
    {
      libelle: 'Antivenum',
      prix: '50',
      prestataire: 'Démonologue, niv. 2+',
      informations: 'Retire les effets d’un poison.',
      minVille: 2,
      categorie: categorie('service-soins'),
    },
    {
      libelle: 'Soin intégral',
      prix: '3 × EV manquantes',
      prestataire: 'Soigneur / Temple',
      informations:
        'Soins répétés jusqu’à l’EV maximale, selon disponibilité et ressources du prestataire.',
      minVille: 2,
      categorie: categorie('service-soins'),
    },
    {
      libelle: 'Restauration arcanique intégrale',
      prix: '2 × EA manquantes',
      prestataire: 'Mage / Sanctuaire',
      informations:
        'Soins arcaniques répétés jusqu’à l’EA maximale, selon les ressources disponibles.',
      minVille: 2,
      categorie: categorie('service-soins'),
    },
    {
      libelle: 'Membre végétal',
      prix: '75',
      prestataire: 'Mage Bois/Végétal niv. 3+ / Sylvain niv. 7+',
      informations:
        'Remplace un membre amputé ; le malus du membre est divisé par deux.',
      minVille: 3,
      regions: ['elfe', 'commun'],
      categorie: categorie('service-soins'),
    },
    {
      libelle: 'Entretien d’une arme',
      prix: '10',
      prestataire: 'Forgeron',
      informations: 'Nettoyage et entretien, sans bonus permanent.',
      minVille: 0,
      categorie: categorie('service-forge'),
    },
    {
      libelle: 'Entretien d’une armure',
      prix: '15',
      prestataire: 'Armurier',
      informations: 'Remise en état superficielle.',
      minVille: 0,
      categorie: categorie('service-forge'),
    },
    {
      libelle: 'Réparation d’une arme cassée',
      prix: '40 % du prix neuf',
      prestataire: 'Forgeron',
      informations:
        'Remet en état l’arme si elle est réparable ; ne change pas sa rupture de base.',
      minVille: 1,
      categorie: categorie('service-forge'),
    },
    {
      libelle: 'Réparation d’une armure',
      prix: '30 % du prix neuf',
      prestataire: 'Armurier',
      informations: 'Restaure l’état d’origine de l’armure.',
      minVille: 1,
      categorie: categorie('service-forge'),
    },
    {
      libelle: 'Ajustement d’armure',
      prix: '50',
      prestataire: 'Armurier',
      informations:
        'Adapte l’équipement à son porteur, sous réserve de compatibilité.',
      minVille: 1,
      categorie: categorie('service-forge'),
    },
    {
      libelle: 'Fabrication sur commande',
      prix: '120 % du prix de base',
      prestataire: 'Artisan',
      informations:
        'Fabrique un équipement précis si l’artisan et les matériaux sont disponibles. Délai fixé par le MJ.',
      minVille: 2,
      categorie: categorie('service-forge'),
    },
    {
      libelle: 'Gravure décorative',
      prix: '25',
      prestataire: 'Artisan',
      informations: 'Personnalisation esthétique, sans effet de combat.',
      minVille: 1,
      categorie: categorie('service-forge'),
    },
    {
      libelle: 'Refonte de métal',
      prix: '20',
      prestataire: 'Forgeron',
      informations: 'Récupération des matériaux, quantité décidée par le MJ.',
      minVille: 1,
      categorie: categorie('service-forge'),
    },
    {
      libelle: 'Rune de solidité',
      prix: '600',
      prestataire: 'Forgeur de runes, niv. 4+',
      informations: 'Une pièce d’armure gagne +1 Armure.',
      minVille: 3,
      regions: ['nain', 'commun', 'volcan'],
      categorie: categorie('service-runes'),
    },
    {
      libelle: 'Rune de feu',
      prix: '1 500',
      prestataire: 'Forgeur de runes, niv. 4+',
      informations: 'Une arme gagne +1D dégâts de feu brut.',
      minVille: 3,
      regions: ['nain', 'commun', 'volcan'],
      categorie: categorie('service-runes'),
    },
    {
      libelle: 'Rune d’essence',
      prix: '800',
      prestataire: 'Forgeur de runes, niv. 5+',
      informations: 'Protection contre un élément sur une arme ou armure.',
      minVille: 3,
      regions: ['nain', 'commun', 'volcan'],
      categorie: categorie('service-runes'),
    },
    {
      libelle: 'Rune des os',
      prix: '2 000',
      prestataire: 'Forgeur de runes, niv. 6+',
      informations:
        '+1 PR naturel. Prestation si le MJ valide l’application à un client.',
      minVille: 4,
      regions: ['nain', 'commun'],
      categorie: categorie('service-runes'),
    },
    {
      libelle: 'Rune de mort',
      prix: '2 500',
      prestataire: 'Forgeur de runes, niv. 8+',
      informations:
        '+1 à l’intensité des critiques. Application à un client sur accord du MJ.',
      minVille: 4,
      regions: ['nain', 'commun'],
      categorie: categorie('service-runes'),
    },
    {
      libelle: 'Rune de vie',
      prix: '4 500',
      prestataire: 'Forgeur de runes, niv. 8+',
      informations:
        'Critique sur 1 et 2. Application à un client sur accord du MJ.',
      minVille: 4,
      regions: ['nain', 'commun'],
      categorie: categorie('service-runes'),
    },
    {
      libelle: 'Clarentification',
      prix: '1 500',
      prestataire: 'Démonologue, niv. 4+',
      informations:
        'Maudit une arme : +5 dégâts bruts mais inflige 1D4 dégâts au porteur.',
      minVille: 3,
      regions: ['commun', 'volcan'],
      categorie: categorie('service-runes'),
    },
    {
      libelle: 'Retrait d’une rune',
      prix: '250',
      prestataire: 'Forgeur de runes',
      informations: 'Tente de retirer un enchantement existant, selon le MJ.',
      minVille: 3,
      regions: ['nain', 'commun', 'volcan'],
      categorie: categorie('service-runes'),
    },
    {
      libelle: 'Exorcisme',
      prix: '200',
      prestataire: 'Démonologue, niv. 2+',
      informations: 'Met fin à une possession.',
      minVille: 2,
      categorie: categorie('service-rituels'),
    },
    {
      libelle: 'Purification d’un objet',
      prix: '300',
      prestataire: 'Spécialiste des malédictions',
      informations:
        'Tente de lever une malédiction ; possibilité et résultat soumis au MJ.',
      minVille: 3,
      categorie: categorie('service-rituels'),
    },
    {
      libelle: 'Consultation d’un oracle',
      prix: '150',
      prestataire: 'Oracle / Prêtre du Destin',
      informations:
        'Indice narratif choisi par le MJ ; pas de garantie de prédiction.',
      minVille: 2,
      categorie: categorie('service-rituels'),
    },
    {
      libelle: 'Communion spirituelle',
      prix: '250',
      prestataire: 'Démonologue / Prêtre',
      informations: 'Tente d’établir un contact avec un esprit, selon le MJ.',
      minVille: 3,
      categorie: categorie('service-rituels'),
    },
    {
      libelle: 'Parchemin de résurrection',
      prix: '2 000',
      prestataire: 'Conservateur, niv. 8+',
      informations: 'Réanimation d’un allié.',
      minVille: 4,
      regions: ['commun'],
      categorie: categorie('service-rituels'),
    },
    {
      libelle: 'Diagnostic mécanique',
      prix: '20',
      prestataire: 'Ingénieur',
      informations: 'Identifie la panne d’un mécanisme ou d’un méca.',
      minVille: 1,
      categorie: categorie('service-ingenierie'),
    },
    {
      libelle: 'Réparation de méca',
      prix: '4 × EV manquantes',
      prestataire: 'Ingénieur',
      informations:
        'Restaure les EV du méca selon les pièces et le temps disponibles.',
      minVille: 2,
      categorie: categorie('service-ingenierie'),
    },
    {
      libelle: 'Reconstruction de méca',
      prix: 'Sur devis',
      prestataire: 'Ingénieur',
      informations:
        'Reconstruit un méca détruit selon les matériaux récupérés.',
      minVille: 3,
      categorie: categorie('service-ingenierie'),
    },
    {
      libelle: 'Installation mécanique',
      prix: '100',
      prestataire: 'Ingénieur',
      informations: 'Installe un dispositif simple, sans bonus non prévu.',
      minVille: 2,
      categorie: categorie('service-ingenierie'),
    },
    {
      libelle: 'Installation Supplément 1',
      prix: '500',
      prestataire: 'Ingénieur',
      informations:
        'Installe le module compatible si les prérequis sont satisfaits.',
      minVille: 3,
      regions: ['commun', 'nain'],
      categorie: categorie('service-ingenierie'),
    },
    {
      libelle: 'Installation Supplément 2',
      prix: '1 200',
      prestataire: 'Ingénieur',
      informations:
        'Installe le module avancé compatible si les prérequis sont satisfaits.',
      minVille: 4,
      regions: ['commun', 'nain'],
      categorie: categorie('service-ingenierie'),
    },
    {
      libelle: 'Identification d’un objet',
      prix: '25',
      prestataire: 'Expert',
      informations:
        'Détermine sa nature et sa provenance selon les connaissances disponibles.',
      minVille: 0,
      categorie: categorie('service-expertise'),
    },
    {
      libelle: 'Estimation d’un objet',
      prix: '15',
      prestataire: 'Marchand',
      informations:
        'Estime la valeur marchande ; ne garantit pas un prix de revente.',
      minVille: 0,
      categorie: categorie('service-expertise'),
    },
    {
      libelle: 'Identification magique',
      prix: '75',
      prestataire: 'Mage / Archéologue',
      informations: 'Révèle les propriétés magiques identifiables.',
      minVille: 2,
      categorie: categorie('service-expertise'),
    },
    {
      libelle: 'Traduction d’un manuscrit',
      prix: '50',
      prestataire: 'Érudit',
      informations: 'Traduit un texte dont il connaît la langue.',
      minVille: 1,
      categorie: categorie('service-expertise'),
    },
    {
      libelle: 'Déchiffrage runique',
      prix: '100',
      prestataire: 'Forgeur de runes / Érudit',
      informations: 'Interprète les inscriptions accessibles.',
      minVille: 2,
      categorie: categorie('service-expertise'),
    },
    {
      libelle: 'Expertise d’une relique',
      prix: '200',
      prestataire: 'Archéologue / Conservateur',
      informations: 'Étudie l’origine et les propriétés de la relique.',
      minVille: 3,
      categorie: categorie('service-expertise'),
    },
    {
      libelle: 'Recherche historique',
      prix: '100',
      prestataire: 'Érudit',
      informations: 'Recherche des informations sur un lieu ou un événement.',
      minVille: 2,
      categorie: categorie('service-expertise'),
    },
    {
      libelle: 'Restauration de manuscrit',
      prix: '150',
      prestataire: 'Archéologue',
      informations: 'Restaure un document détérioré lorsque c’est possible.',
      minVille: 2,
      categorie: categorie('service-expertise'),
    },
    {
      libelle: 'Recherche en bibliothèque interdite',
      prix: '300',
      prestataire: 'Conservateur',
      informations:
        'Accès conditionnel à des connaissances rares, sur accord du MJ.',
      minVille: 4,
      categorie: categorie('service-expertise'),
    },
    {
      libelle: 'Repas simple',
      prix: '3',
      prestataire: 'Auberge / Taverne',
      informations: 'Un repas ordinaire.',
      minVille: 0,
      categorie: categorie('service-hebergement'),
    },
    {
      libelle: 'Repas copieux',
      prix: '8',
      prestataire: 'Auberge / Taverne',
      informations: 'Un repas copieux.',
      minVille: 0,
      categorie: categorie('service-hebergement'),
    },
    {
      libelle: 'Nuit en dortoir',
      prix: '5',
      prestataire: 'Auberge',
      informations: 'Une nuit en espace partagé.',
      minVille: 0,
      categorie: categorie('service-hebergement'),
    },
    {
      libelle: 'Chambre individuelle',
      prix: '15',
      prestataire: 'Auberge',
      informations: 'Une nuit en chambre privée.',
      minVille: 1,
      categorie: categorie('service-hebergement'),
    },
    {
      libelle: 'Chambre luxueuse',
      prix: '50',
      prestataire: 'Auberge / Hôtel',
      informations: 'Une nuit dans un hébergement de standing.',
      minVille: 3,
      categorie: categorie('service-hebergement'),
    },
    {
      libelle: 'Bain chaud',
      prix: '3',
      prestataire: 'Auberge',
      informations: 'Accès au bain.',
      minVille: 0,
      categorie: categorie('service-hebergement'),
    },
    {
      libelle: 'Pension pour monture',
      prix: '5 / jour',
      prestataire: 'Écurie',
      informations: 'Abri et entretien courant d’une monture.',
      minVille: 0,
      categorie: categorie('service-hebergement'),
    },
    {
      libelle: 'Consigne sécurisée',
      prix: '5 / jour',
      prestataire: 'Auberge / Marchand',
      informations:
        'Entreposage d’effets personnels, conditions fixées par le MJ.',
      minVille: 1,
      categorie: categorie('service-hebergement'),
    },
    {
      libelle: 'Location d’un logement',
      prix: '100 / semaine',
      prestataire: 'Propriétaire',
      informations: 'Hébergement pour une semaine.',
      minVille: 2,
      categorie: categorie('service-hebergement'),
    },
    {
      libelle: 'Prestation d’un barde',
      prix: '30 / heure',
      prestataire: 'Barde / Ménestrel',
      informations: 'Animation musicale, sans bonus de combat permanent.',
      minVille: 0,
      categorie: categorie('service-hebergement'),
    },
    {
      libelle: 'Messager local',
      prix: '5',
      prestataire: 'Messager',
      informations: 'Livraison d’un message en ville ou dans les environs.',
      minVille: 0,
      categorie: categorie('service-transport'),
    },
    {
      libelle: 'Messager longue distance',
      prix: '30',
      prestataire: 'Messager',
      informations: 'Livraison entre localités ; délai fixé par le MJ.',
      minVille: 1,
      categorie: categorie('service-transport'),
    },
    {
      libelle: 'Location d’une monture',
      prix: '20 / jour',
      prestataire: 'Écurie',
      informations: 'Location d’une monture selon disponibilité.',
      minVille: 1,
      categorie: categorie('service-transport'),
    },
    {
      libelle: 'Transport en diligence',
      prix: '15 / jour',
      prestataire: 'Transporteur',
      informations: 'Passage sur un itinéraire existant.',
      minVille: 1,
      categorie: categorie('service-transport'),
    },
    {
      libelle: 'Traversée maritime',
      prix: '50 / jour',
      prestataire: 'Capitaine',
      informations:
        'Passage sur un navire ; localité portuaire et itinéraire nécessaires.',
      minVille: 1,
      regions: ['pirate', 'commun', 'elfe', 'samurai', 'nord', 'volcan'],
      categorie: categorie('service-transport'),
    },
    {
      libelle: 'Guide local',
      prix: '25 / jour',
      prestataire: 'Ranger / Guide',
      informations: 'Conduit le groupe dans la région.',
      minVille: 0,
      categorie: categorie('service-transport'),
    },
    {
      libelle: 'Guide en territoire dangereux',
      prix: '75 / jour',
      prestataire: 'Ranger / Guide',
      informations: 'Accompagne le groupe dans une zone périlleuse.',
      minVille: 2,
      categorie: categorie('service-transport'),
    },
    {
      libelle: 'Mercenaire novice',
      prix: '50 / jour',
      prestataire: 'Mercenaire',
      informations:
        'Contrat d’accompagnement ; fiche et comportement décidés par le MJ.',
      minVille: 1,
      categorie: categorie('service-transport'),
    },
    {
      libelle: 'Mercenaire expérimenté',
      prix: '150 / jour',
      prestataire: 'Mercenaire',
      informations: 'Contrat d’accompagnement expérimenté.',
      minVille: 2,
      categorie: categorie('service-transport'),
    },
    {
      libelle: 'Mercenaire d’élite',
      prix: '400 / jour',
      prestataire: 'Mercenaire',
      informations:
        'Contrat rare, capacités et disponibilité validées par le MJ.',
      minVille: 3,
      categorie: categorie('service-transport'),
    },
    {
      libelle: 'Escorte de caravane',
      prix: 'Sur devis',
      prestataire: 'Guerrier / Compagnie',
      informations:
        'Escorte d’un groupe ou d’un convoi, selon distance et danger.',
      minVille: 2,
      categorie: categorie('service-transport'),
    },
  ];
}
