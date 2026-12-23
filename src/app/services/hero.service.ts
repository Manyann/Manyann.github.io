import { inject, Injectable } from '@angular/core';
import {
  collection,
  doc,
  DocumentData,
  Firestore,
  getDoc,
  getDocs,
  increment,
  query,
  setDoc,
  where,
} from '@angular/fire/firestore';
import { Critique } from './statistiques.service';
import { StorageKeys, StorageService } from './storage.service';
import { TrophesService } from './trophes.service';

@Injectable({
  providedIn: 'root',
})
export class HerosService {
  constructor(
    private firestore: Firestore,
    private storage: StorageService,
    private trophesService: TrophesService,
  ) {}

  //#region All

  async resetStorage() {
    this.storage.clear();
  }

  async getAll() {
    return this.getCachedCollection(StorageKeys.HEROS);
  }

  async getAllOrigine() {
    return this.getCachedCollection(StorageKeys.ORIGINES);
  }

  async getAllMetier() {
    return this.getCachedCollection(StorageKeys.METIERS);
  }

  async getAllHerosCritique() {
    return this.getCachedCollection(StorageKeys.HERO_CRITIQUES);
  }

  async getAllHerosParade() {
    return this.getCachedCollection(StorageKeys.HERO_PARADES);
  }

  async getAllHerosEchec() {
    return this.getCachedCollection(StorageKeys.HERO_ECHECS);
  }

  async getAllHerosEntropique() {
    return this.getCachedCollection(StorageKeys.HERO_ENTROPIQUES);
  }

  async getAllHerosDegat() {
    return this.getCachedCollection(StorageKeys.HERO_DEGATS);
  }

  async getAllHerosSoins() {
    return this.getCachedCollection(StorageKeys.HERO_SOINS);
  }

  async getAllHerosMob() {
    return this.getCachedCollection(StorageKeys.HERO_MOBS);
  }

  async getAllTrophes() {
    return this.getCachedCollection(StorageKeys.TROPHES);
  }

  async getAllFromSession() {
    return (await this.getAll())?.filter((x) => x['actif']) ?? [];
  }

  async getByName(name: string) {
    return (await this.getAll())?.filter((x) => x['nom'] == name) ?? [];
  }

  async getAllHeroOfJoueur(joueur: string) {
    return (await this.getAll())?.filter((x) => x['code_joueur'] == joueur);
  }

  //#endregion All

  async updateSession(nom: string, isActif: boolean) {
    const hero = doc(this.firestore, 'heros', nom);
    await setDoc(hero, { actif: isActif }, { merge: true });

    this.storage.updatePropertyInStorage<DocumentData, boolean>(
      StorageKeys.HEROS,
      'nom',
      nom,
      'actif',
      isActif,
    );
  }

  /**
   * Met ce héros en session et en retire les autres héros du même joueur :
   * un joueur ne joue qu'un personnage à la fois.
   */
  async mettreEnSession(nom: string) {
    const heros = await this.getAll();
    const hero = heros.find((x) => x['nom'] === nom);
    if (!hero) return;

    const autresActifs = heros.filter(
      (x) =>
        x['code_joueur'] === hero['code_joueur'] &&
        x['nom'] !== nom &&
        x['actif'],
    );
    await Promise.all([
      ...autresActifs.map((x) => this.updateSession(x['nom'], false)),
      this.updateSession(nom, true),
    ]);
  }

  /** Fait évoluer le héros vers un sous-métier, en gardant son parcours */
  async evoluer(nom: string, nouveauMetier: string): Promise<string[]> {
    const hero = (await this.getByName(nom))[0];
    if (!hero) return [];

    const parcours: string[] = [
      ...(hero['parcours'] ?? [hero['metier']]),
      nouveauMetier,
    ];
    await setDoc(
      doc(this.firestore, 'heros', nom),
      { metier: nouveauMetier, parcours },
      { merge: true },
    );
    this.storage.updatePropertyInStorage<DocumentData, string>(
      StorageKeys.HEROS,
      'nom',
      nom,
      'metier',
      nouveauMetier,
    );
    this.storage.updatePropertyInStorage<DocumentData, string[]>(
      StorageKeys.HEROS,
      'nom',
      nom,
      'parcours',
      parcours,
    );

    return this.attribuerTrophesClasse(
      hero['code_joueur'],
      hero['origine'],
      nouveauMetier,
    );
  }

  /**
   * Trophées liés à la classe : origine, métier, combinaison origine/métier
   * et trophées « complexes » (collection d'origines et de métiers joués).
   * Tous les métiers du parcours de chaque héros comptent comme joués.
   */
  private async attribuerTrophesClasse(
    joueur: string,
    origine: string,
    metier: string,
  ): Promise<string[]> {
    const allHeros = await this.getAllHeroOfJoueur(joueur);

    const originesJouees = this.trophesService.getOriginesJouees();
    const metiersJoues = this.trophesService.getMetiersJouees();
    for (const hero of allHeros) {
      originesJouees[hero['origine']] =
        (originesJouees[hero['origine']] ?? 0) + 1;
      const parcours: string[] = hero['parcours'] ?? [hero['metier']];
      for (const m of new Set(parcours)) {
        metiersJoues[m] = (metiersJoues[m] ?? 0) + 1;
      }
    }

    const trophes: string[] = [];

    const trophesOrigine = this.trophesService.getTrophesOrigines();
    if (trophesOrigine[origine]) {
      trophes.push(await this.setTrophe(joueur, trophesOrigine[origine]));
    }

    const trophesMetier = this.trophesService.getTrophesMetier();
    if (trophesMetier[metier]) {
      trophes.push(await this.setTrophe(joueur, trophesMetier[metier]));
    }

    const trophesOrigineMetier = this.trophesService.getTrophesOriginesMetier();
    if (trophesOrigineMetier[origine]?.[metier]) {
      trophes.push(
        await this.setTrophe(joueur, trophesOrigineMetier[origine][metier]),
      );
    }

    const trophesComplexe = this.trophesService.getTrophesComplexeClasse(
      originesJouees,
      metiersJoues,
      await this.getAllOrigine(),
      await this.getAllMetier(),
    );
    for (const trophe of trophesComplexe) {
      trophes.push(await this.setTrophe(joueur, trophe));
    }

    return trophes;
  }

  async add(
    joueur: string,
    nom: string,
    origine: string,
    metier: string,
    or: number,
    destin: number,
    niveau: number,
    enSession: boolean = false,
  ): Promise<string[]> {
    let document: DocumentData = {
      code_joueur: joueur,
      nom: nom.toLowerCase(),
      origine: origine,
      metier: metier,
      parcours: [metier],
      or: or,
      destin: destin,
      niveau: niveau,
      actif: false,
      vivant: true,
      km: 0,
      bon_point: 0,
      mauvais_point: 0,
      mana: 0,
      morts: 0,
      vie: 0,
      destin_utilise: 0,
    };

    await setDoc(doc(this.firestore, 'heros', nom.toLowerCase()), document);
    this.storage.addElementInStorageGroup(StorageKeys.HEROS, document);

    if (enSession) {
      await this.mettreEnSession(nom.toLowerCase());
    }

    return this.attribuerTrophesClasse(joueur, origine, metier);
  }

  //#endregion All

  //#region Joueurs

  //#region Statistiques

  async addBonPoint(nom: string): Promise<string[]> {
    const hero = doc(this.firestore, 'heros', nom);

    //#region trophes

    let heros = await this.getByName(nom);
    let joueur = heros[0]['code_joueur'];

    const current = heros[0]['bon_point'] ?? 0;
    const next = current + 1;

    await setDoc(hero, { bon_point: increment(1) }, { merge: true });
    this.storage.updatePropertyInStorage<DocumentData, number>(
      StorageKeys.HEROS,
      'nom',
      nom,
      'bon_point',
      next,
    );

    let trophes = [];

    if (next >= 5) {
      trophes.push(await this.setTrophe(joueur, 'Gentilhomme'));
    }
    if (next >= 10) {
      trophes.push(await this.setTrophe(joueur, 'Un saint parmi les saints'));
    }
    if (next >= 15) {
      trophes.push(await this.setTrophe(joueur, 'Gros lèche botte là'));
    }

    return trophes;

    //#endregion
  }

  async addMauvaisPoint(nom: string): Promise<string[]> {
    const hero = doc(this.firestore, 'heros', nom);
    await setDoc(hero, { mauvais_point: increment(1) }, { merge: true });

    //#region trophes

    let heros = await this.getByName(nom);
    let joueur = heros[0]['code_joueur'];

    const current = heros[0]['mauvais_point'] ?? 0;
    const next = current + 1;

    this.storage.updatePropertyInStorage<DocumentData, number>(
      StorageKeys.HEROS,
      'nom',
      nom,
      'mauvais_point',
      next,
    );

    let trophes = [];

    if (next >= 5) {
      trophes.push(await this.setTrophe(joueur, 'Filer du mauvais coton'));
    }
    if (next >= 10) {
      trophes.push(await this.setTrophe(joueur, "L'incarnation du mal"));
    }
    if (next >= 15) {
      trophes.push(await this.setTrophe(joueur, 'Là tu cherches'));
    }

    return trophes;

    //#endregion
  }

  async addMort(nom: string) {
    const hero = doc(this.firestore, 'heros', nom);
    await setDoc(hero, { morts: increment(1) }, { merge: true });

    let heros = await this.getByName(nom);

    const current = heros[0]['morts'] ?? 0;
    const next = current + 1;

    this.storage.updatePropertyInStorage<DocumentData, number>(
      StorageKeys.HEROS,
      'nom',
      nom,
      'morts',
      next,
    );
  }

  async addNiveau(nom: string): Promise<string[]> {
    const hero = doc(this.firestore, 'heros', nom);
    await setDoc(hero, { niveau: increment(1) }, { merge: true });

    //#region trophes

    let heros = await this.getByName(nom);
    let joueur = heros[0]['code_joueur'];

    const current = heros[0]['niveau'] ?? 0;
    const next = current + 1;

    this.storage.updatePropertyInStorage<DocumentData, number>(
      StorageKeys.HEROS,
      'nom',
      nom,
      'niveau',
      next,
    );

    let trophes = [];

    if (next >= 10) {
      trophes.push(await this.setTrophe(joueur, "C'est donc possible ..."));
    }

    return trophes;

    //#endregion
  }

  async addFinCombatStats(
    heroDegats: Record<string, number>,
  ): Promise<string[]> {
    const degats = Object.values(heroDegats);
    const moyenne = degats.reduce((a, b) => a + b, 0) / degats.length;

    const tousSimilaires = degats.every((val) => {
      const min = moyenne * 0.9;
      const max = moyenne * 1.1;
      return val >= min && val <= max;
    });

    const herosAvecZeroDegats = Object.entries(heroDegats)
      .filter(([_, val]) => val === 0)
      .map(([key, _]) => key);

    const herosAvecDegats = Object.entries(heroDegats)
      .filter(([_, val]) => val !== 0)
      .map(([key, _]) => key);

    let hyperCarry = '';
    for (const [key, value] of Object.entries(heroDegats)) {
      const otherTotal = Object.entries(heroDegats)
        .filter(([k]) => k !== key)
        .reduce((sum, [, v]) => sum + v, 0);

      if (value > 0 && value > 3 * otherTotal) {
        hyperCarry = key;
      }
    }

    let trophes: string[] = [];

    // Combat sans aucun dégât saisi : pas de trophée (sinon tout le monde
    // gagnait « Sur un pied d'égalité » et « Spectateur »).
    // Ces trophées comparent les héros entre eux : il en faut au moins deux.
    if (degats.length < 2 || moyenne === 0) {
      return trophes;
    }

    for (const hero of Object.keys(heroDegats)) {
      if (
        tousSimilaires ||
        hyperCarry == hero ||
        (herosAvecDegats.includes(hero) && herosAvecDegats.length === 1) ||
        herosAvecZeroDegats.includes(hero)
      ) {
        let heros = await this.getByName(hero);

        let joueur = heros[0]['code_joueur'];

        if (tousSimilaires) {
          trophes.push(await this.setTrophe(joueur, "Sur un pied d'égalité"));
        }
        if (hyperCarry == hero) {
          trophes.push(await this.setTrophe(joueur, 'Hyper carry'));
        }
        if (herosAvecDegats.includes(hero) && herosAvecDegats.length === 1) {
          trophes.push(await this.setTrophe(joueur, 'Solo carry'));
        }
        if (herosAvecZeroDegats.includes(hero)) {
          trophes.push(await this.setTrophe(joueur, 'Spectateur'));
        }
      }
    }

    return trophes;
  }

  async updateDegatsDealt(
    nom: string,
    degats: number,
    tour: number,
  ): Promise<string[]> {
    let document: DocumentData = {
      hero_nom: nom,
      intensite: degats,
      date: new Date(),
      tour: tour,
    };

    await setDoc(
      doc(this.firestore, 'heros_degats', crypto.randomUUID()),
      document,
    );

    //#region trophes

    let heros = await this.getByName(nom);

    let joueur = heros[0]['code_joueur'];

    // Le coup qu'on vient de saisir compte dans le total
    const allDegats = await this.getAllHerosDegat();
    allDegats.push(document);
    this.storage.addElementInStorageGroup(StorageKeys.HERO_DEGATS, document);

    const trophes = await this.trophesDegats(joueur, allDegats);
    //#endregion trophes

    return trophes;
  }

  async updateSoins(
    nom: string,
    soins: number,
    tour: number,
  ): Promise<string[]> {
    let document: DocumentData = {
      hero_nom: nom,
      intensite: soins,
      date: new Date(),
      tour: tour,
    };

    await setDoc(
      doc(this.firestore, 'heros_soins', crypto.randomUUID()),
      document,
    );

    //#region trophes

    let heros = await this.getByName(nom);

    let joueur = heros[0]['code_joueur'];

    // Le soin qu'on vient de saisir compte dans le total
    const allSoins = await this.getAllHerosSoins();
    allSoins.push(document);
    this.storage.addElementInStorageGroup(StorageKeys.HERO_SOINS, document);

    const trophes = await this.trophesSoins(joueur, allSoins);
    //#endregion trophes

    return trophes;
  }

  async removeDestin(nom: string): Promise<string[]> {
    const heros = await this.getByName(nom);
    if (!heros[0]) return [];

    const destin = heros[0]['destin'] ?? 0;
    // Plus de point de destin : rien à utiliser
    if (destin <= 0) return [];

    const hero = doc(this.firestore, 'heros', nom);
    await setDoc(
      hero,
      { destin: increment(-1), destin_utilise: increment(1) },
      { merge: true },
    );

    const destinRestant = destin - 1;
    const destinUtilise = (heros[0]['destin_utilise'] ?? 0) + 1;
    this.storage.updatePropertyInStorage<DocumentData, number>(
      StorageKeys.HEROS,
      'nom',
      nom,
      'destin',
      destinRestant,
    );
    this.storage.updatePropertyInStorage<DocumentData, number>(
      StorageKeys.HEROS,
      'nom',
      nom,
      'destin_utilise',
      destinUtilise,
    );

    //#region trophes

    const joueur = heros[0]['code_joueur'];
    const allHeros = await this.getAllHeroOfJoueur(joueur);
    const trophes = [];
    const herosDestinUtilise = allHeros.reduce(
      (total, h) => total + (h['destin_utilise'] ?? 0),
      0,
    );

    trophes.push(await this.setTrophe(joueur, 'Try Again'));

    if (destinRestant === 0) {
      trophes.push(await this.setTrophe(joueur, 'Un destin tout tracé'));
    }
    if (herosDestinUtilise > 8) {
      trophes.push(await this.setTrophe(joueur, 'El Gato'));
    }
    if (herosDestinUtilise > 99) {
      trophes.push(await this.setTrophe(joueur, 'I can do this all day'));
    }

    return trophes;

    //#endregion
  }

  async updateStats(nom: string, kms: number, or: number): Promise<string[]> {
    const hero = doc(this.firestore, 'heros', nom);
    if (kms !== 0 || or !== 0) {
      await setDoc(
        hero,
        { km: increment(kms), or: increment(or) },
        { merge: true },
      );
    }
    if (or !== 0) {
      await setDoc(
        doc(this.firestore, 'heros_transactions', crypto.randomUUID()),
        {
          hero_nom: nom,
          or: or,
          date: new Date(),
        },
      );
    }

    let currentHero = (
      await getDocs(
        query(collection(this.firestore, 'heros'), where('nom', '==', nom)),
      )
    ).docs.map((entries) => entries.data())[0];
    if (!currentHero) return [];
    let joueur = currentHero['code_joueur'];

    // Synchronise le cache local, sinon la fiche affiche l'ancien or / km
    // jusqu'à l'expiration du cache.
    this.storage.updatePropertyInStorage<DocumentData, number>(
      StorageKeys.HEROS,
      'nom',
      nom,
      'or',
      currentHero['or'] ?? 0,
    );
    this.storage.updatePropertyInStorage<DocumentData, number>(
      StorageKeys.HEROS,
      'nom',
      nom,
      'km',
      currentHero['km'] ?? 0,
    );

    let trophes = [];
    if (currentHero['or'] >= 3000) {
      trophes.push(await this.setTrophe(joueur, 'Picsou'));
    }
    if (currentHero['or'] >= 5000) {
      trophes.push(await this.setTrophe(joueur, 'Smaug'));
    }
    if (currentHero['km'] >= 1000) {
      trophes.push(
        await this.setTrophe(joueur, 'One does not simply walk 1000km'),
      );
    }
    return trophes;
  }

  async addMobCombattu(
    nom: string,
    mob: string,
    nombre: number,
  ): Promise<string[]> {
    const hero = doc(this.firestore, 'heros_mobs', nom);
    await setDoc(hero, { [mob]: increment(nombre) }, { merge: true });

    //#region trophes

    let heros = await this.getByName(nom);

    let joueur = heros[0]['code_joueur'];

    let mobToUpdate = await doc(this.firestore, 'mobs', mob);
    await setDoc(mobToUpdate, { apparition: increment(1) }, { merge: true });

    let storageMob = this.storage
      .get<DocumentData[]>(StorageKeys.MOBS)
      ?.find((x) => x['code'] == mob);
    let apparition = storageMob !== undefined ? storageMob['apparition'] : 0;
    this.storage.updatePropertyInStorage<DocumentData, number>(
      StorageKeys.MOBS,
      'code',
      mob,
      'apparition',
      apparition + 1,
    );

    let trophes = [];

    // Compteurs du héros, relus après l'incrément : { gobelin: 12, ... }
    const snapshot = await getDoc(hero);
    const compteurs = Object.values(snapshot.data() ?? {}).filter(
      (valeur): valeur is number => typeof valeur === 'number',
    );

    if (compteurs.some((valeur) => valeur >= 50)) {
      trophes.push(await this.setTrophe(joueur, "En voie d'extinction"));
    }
    if (compteurs.length >= 50) {
      trophes.push(await this.setTrophe(joueur, 'Charles Darwin'));
    }

    //#endregion

    return trophes;
  }

  //#endregion Statistiques

  //#region Critiques

  async addCritique(
    nom: string,
    intensite: number,
    tour: number,
  ): Promise<string[]> {
    let document: DocumentData = {
      hero_nom: nom,
      intensite: intensite,
      date: new Date(),
      tour: tour,
    };

    await setDoc(
      doc(this.firestore, 'heros_critiques', crypto.randomUUID()),
      document,
    );

    this.storage.addElementInStorageGroup(StorageKeys.HERO_CRITIQUES, document);

    //#region trophes

    let heros = await this.getByName(nom);
    let joueur = heros[0]['code_joueur'];

    const trophes = await this.trophesCritiques(joueur);

    return trophes;

    //#endregion
  }

  async addParade(
    nom: string,
    intensite: number,
    tour: number,
  ): Promise<string[]> {
    let document: DocumentData = {
      hero_nom: nom,
      intensite: intensite,
      date: new Date(),
      tour: tour,
    };

    await setDoc(
      doc(this.firestore, 'heros_parades', crypto.randomUUID()),
      document,
    );

    this.storage.addElementInStorageGroup(StorageKeys.HERO_PARADES, document);

    //#region trophes

    let heros = await this.getByName(nom);
    let joueur = heros[0]['code_joueur'];

    const trophes = await this.trophesParades(joueur);

    return trophes;

    //#endregion
  }

  async addEchecCritique(
    nom: string,
    intensite: number,
    tour: number,
  ): Promise<string[]> {
    let document: DocumentData = {
      hero_nom: nom,
      intensite: intensite,
      date: new Date(),
      tour: tour,
    };

    await setDoc(
      doc(this.firestore, 'heros_echecs', crypto.randomUUID()),
      document,
    );

    this.storage.addElementInStorageGroup(StorageKeys.HERO_ECHECS, document);

    //#region trophes

    let heros = await this.getByName(nom);
    let joueur = heros[0]['code_joueur'];

    const trophes = await this.trophesEchecs(joueur);

    return trophes;

    //#endregion
  }

  async addEntropique(
    nom: string,
    intensite: number,
    tour: number,
  ): Promise<string[]> {
    let document: DocumentData = {
      hero_nom: nom,
      intensite: intensite,
      date: new Date(),
      tour: tour,
    };

    await setDoc(
      doc(this.firestore, 'heros_entropiques', crypto.randomUUID()),
      document,
    );

    this.storage.addElementInStorageGroup(
      StorageKeys.HERO_ENTROPIQUES,
      document,
    );

    //#region trophes

    let heros = await this.getByName(nom);
    let joueur = heros[0]['code_joueur'];

    const trophes = await this.trophesEntropiques(joueur);

    return trophes;

    //#endregion
  }

  //#endregion Critiques

  //#endregion Joueurs

  //#region MJ

  //#region Critiques

  async addCritiqueMJ(intensite: number) {
    let document: DocumentData = {
      hero_nom: 'MJ',
      intensite: intensite,
      date: new Date(),
    };

    await setDoc(
      doc(this.firestore, 'heros_critiques', crypto.randomUUID()),
      document,
    );

    this.storage.addElementInStorageGroup(StorageKeys.HERO_CRITIQUES, document);
  }

  async addParadeMJ(intensite: number) {
    let document: DocumentData = {
      hero_nom: 'MJ',
      intensite: intensite,
      date: new Date(),
    };

    await setDoc(
      doc(this.firestore, 'heros_parades', crypto.randomUUID()),
      document,
    );

    this.storage.addElementInStorageGroup(StorageKeys.HERO_PARADES, document);
  }

  async addEchecCritiqueMJ(intensite: number) {
    let document: DocumentData = {
      hero_nom: 'MJ',
      intensite: intensite,
      date: new Date(),
    };

    await setDoc(
      doc(this.firestore, 'heros_echecs', crypto.randomUUID()),
      document,
    );

    this.storage.addElementInStorageGroup(StorageKeys.HERO_ECHECS, document);
  }

  async addEntropiqueMJ(intensite: number) {
    let document: DocumentData = {
      hero_nom: 'MJ',
      intensite: intensite,
      date: new Date(),
    };

    await setDoc(
      doc(this.firestore, 'heros_entropiques', crypto.randomUUID()),
      document,
    );

    this.storage.addElementInStorageGroup(
      StorageKeys.HERO_ENTROPIQUES,
      document,
    );
  }

  //#endregion Critiques

  //#endregion MJ

  //#region Trophes

  /**
   * Repasse sur tous les héros et attribue les trophées manquants, pour ceux
   * qui auraient dû tomber avant (trophée ajouté ou corrigé après coup).
   * Les trophées de fin de combat ne sont pas rejouables : ils ne sont pas ici.
   * @returns les trophées nouvellement attribués, par joueur
   */
  async recalculerTrophes(): Promise<Record<string, string[]>> {
    const heros = await this.getAll();
    const joueurs = [...new Set(heros.map((h) => h['code_joueur']))].filter(
      (j): j is string => !!j,
    );
    const resultat: Record<string, string[]> = {};

    for (const joueur of joueurs) {
      const herosJoueur = heros.filter((h) => h['code_joueur'] === joueur);
      const trophes: string[] = [];

      // Classe : origine, chaque métier du parcours, combinaisons, collections
      for (const hero of herosJoueur) {
        const parcours: string[] = hero['parcours'] ?? [hero['metier']];
        for (const metier of new Set(parcours)) {
          trophes.push(
            ...(await this.attribuerTrophesClasse(
              joueur,
              hero['origine'],
              metier,
            )),
          );
        }
      }

      // Fiches des héros
      const max = (champ: string) =>
        Math.max(0, ...herosJoueur.map((h) => Number(h[champ]) || 0));
      const seuils: Array<[string, number, string]> = [
        ['bon_point', 5, 'Gentilhomme'],
        ['bon_point', 10, 'Un saint parmi les saints'],
        ['bon_point', 15, 'Gros lèche botte là'],
        ['mauvais_point', 5, 'Filer du mauvais coton'],
        ['mauvais_point', 10, "L'incarnation du mal"],
        ['mauvais_point', 15, 'Là tu cherches'],
        ['niveau', 10, "C'est donc possible ..."],
        ['or', 3000, 'Picsou'],
        ['or', 5000, 'Smaug'],
        ['km', 1000, 'One does not simply walk 1000km'],
      ];
      for (const [champ, seuil, titre] of seuils) {
        if (max(champ) >= seuil) {
          trophes.push(await this.setTrophe(joueur, titre));
        }
      }

      // Points de destin
      const destinUtilise = herosJoueur.reduce(
        (t, h) => t + (Number(h['destin_utilise']) || 0),
        0,
      );
      if (destinUtilise > 0) {
        trophes.push(await this.setTrophe(joueur, 'Try Again'));
      }
      if (
        herosJoueur.some(
          (h) => (h['destin'] ?? 0) === 0 && (h['destin_utilise'] ?? 0) > 0,
        )
      ) {
        trophes.push(await this.setTrophe(joueur, 'Un destin tout tracé'));
      }
      if (destinUtilise > 8) {
        trophes.push(await this.setTrophe(joueur, 'El Gato'));
      }
      if (destinUtilise > 99) {
        trophes.push(await this.setTrophe(joueur, 'I can do this all day'));
      }

      // Jets et combat enregistrés
      trophes.push(...(await this.trophesCritiques(joueur)));
      trophes.push(...(await this.trophesParades(joueur)));
      trophes.push(...(await this.trophesEchecs(joueur)));
      trophes.push(...(await this.trophesEntropiques(joueur)));
      trophes.push(...(await this.trophesDegats(joueur)));
      trophes.push(...(await this.trophesSoins(joueur)));

      // Bestiaire, héros par héros
      for (const hero of herosJoueur) {
        const snapshot = await getDoc(
          doc(this.firestore, 'heros_mobs', hero['nom']),
        );
        const compteurs = Object.values(snapshot.data() ?? {}).filter(
          (valeur): valeur is number => typeof valeur === 'number',
        );
        if (compteurs.some((valeur) => valeur >= 50)) {
          trophes.push(await this.setTrophe(joueur, "En voie d'extinction"));
        }
        if (compteurs.length >= 50) {
          trophes.push(await this.setTrophe(joueur, 'Charles Darwin'));
        }
      }

      const nouveaux = [...new Set(trophes.filter((t) => t !== ''))];
      if (nouveaux.length) resultat[joueur] = nouveaux;
    }

    return resultat;
  }

  private async trophesCritiques(joueur: string): Promise<string[]> {
    let trophes = [];
    const allHeros = await this.getAllHeroOfJoueur(joueur);
    const all = await this.getAllHerosCritique(); // 1 seule lecture
    const noms = new Set(allHeros.map((h) => h['nom'])); // noms des héros du joueur
    const heroCritiques = all
      .filter((x) => noms.has(x['hero_nom']))
      .map((x) => x as Critique);

    if (
      [19, 20].some((e) => heroCritiques.map((x) => x.intensite).includes(e))
    ) {
      trophes.push(await this.setTrophe(joueur, 'Mort instantanée'));
    }
    if (
      heroCritiques.filter((x) => x.intensite == 19 || x.intensite == 20)
        .length >= 10
    ) {
      trophes.push(await this.setTrophe(joueur, 'Highlander'));
    }
    if (
      heroCritiques.filter((x) => x.intensite == 19 || x.intensite == 20)
        .length >= 100
    ) {
      trophes.push(await this.setTrophe(joueur, 'One punch man'));
    }
    if (
      [19, 20].some((e) =>
        heroCritiques
          .filter((x) => x.tour == 1)
          .map((x) => x.intensite)
          .includes(e),
      )
    ) {
      trophes.push(await this.setTrophe(joueur, 'Pas de temps à perdre'));
    }

    return trophes;
  }

  private async trophesParades(joueur: string): Promise<string[]> {
    let trophes = [];
    const allHeros = await this.getAllHeroOfJoueur(joueur);
    const all = await this.getAllHerosParade();
    const noms = new Set(allHeros.map((h) => h['nom']));
    const heroParades = all
      .filter((x) => noms.has(x['hero_nom']))
      .map((x) => x as Critique);

    if (heroParades.length > 0) {
      trophes.push(await this.setTrophe(joueur, 'The Hail Mary'));
    }
    if ([19, 20].some((e) => heroParades.map((x) => x.intensite).includes(e))) {
      trophes.push(await this.setTrophe(joueur, 'La chatasse ultime'));
    }

    return trophes;
  }

  private async trophesEchecs(joueur: string): Promise<string[]> {
    let trophes = [];
    const allHeros = await this.getAllHeroOfJoueur(joueur);
    const all = await this.getAllHerosEchec(); // (et pas Parade)
    const noms = new Set(allHeros.map((h) => h['nom']));
    const heroEchecs = all
      .filter((x) => noms.has(x['hero_nom']))
      .map((x) => x['intensite'] as number);

    if (heroEchecs.includes(19)) {
      trophes.push(await this.setTrophe(joueur, 'Pourquoi moi ?!'));
    }
    if ([10, 11, 12].some((e) => heroEchecs.includes(e))) {
      trophes.push(await this.setTrophe(joueur, 'Expelliarmus'));
    }
    if ([8, 9].some((e) => heroEchecs.includes(e))) {
      trophes.push(await this.setTrophe(joueur, 'Mon fidèle bras droit'));
    }
    if ([6, 7].some((e) => heroEchecs.includes(e))) {
      trophes.push(await this.setTrophe(joueur, 'Mon fidèle bras gauche'));
    }
    if ([13, 14, 15].some((e) => heroEchecs.includes(e))) {
      trophes.push(
        await this.setTrophe(joueur, 'Façon elle était moche cette arme'),
      );
    }
    if ([16, 17, 18].some((e) => heroEchecs.includes(e))) {
      trophes.push(await this.setTrophe(joueur, 'Sacrieur'));
    }
    if ([3, 4, 5].some((e) => heroEchecs.includes(e))) {
      trophes.push(await this.setTrophe(joueur, 'Petite sieste reposante'));
    }
    if (heroEchecs.length > 0) {
      trophes.push(await this.setTrophe(joueur, "C'est un échec"));
    }

    return trophes;
  }

  private async trophesEntropiques(joueur: string): Promise<string[]> {
    let trophes = [];
    const allHeros = await this.getAllHeroOfJoueur(joueur);
    const all = await this.getAllHerosEntropique(); // (et pas Parade)
    const noms = new Set(allHeros.map((h) => h['nom']));
    const heroEntropiques = all
      .filter((x) => noms.has(x['hero_nom']))
      .map((x) => x as Critique);

    if (heroEntropiques.length > 100) {
      trophes.push(await this.setTrophe(joueur, 'Agent du chaos'));
    }

    return trophes;
  }

  /** Plus gros coup et total de dégâts de tous les héros du joueur */
  private async trophesDegats(
    joueur: string,
    allDegats?: DocumentData[],
  ): Promise<string[]> {
    const allHeros = await this.getAllHeroOfJoueur(joueur);
    const noms = new Set(allHeros.map((h) => h['nom']));
    const degats = (allDegats ?? (await this.getAllHerosDegat()))
      .filter((x) => noms.has(x['hero_nom']))
      .map((x) => Number(x['intensite']) || 0);
    const max = Math.max(0, ...degats);
    const total = degats.reduce((t, d) => t + d, 0);

    const trophes: string[] = [];
    if (max >= 10) {
      trophes.push(await this.setTrophe(joueur, 'Sacré torgnole'));
    }
    if (max >= 20) {
      trophes.push(await this.setTrophe(joueur, 'Patate de forain'));
    }
    if (max >= 30) {
      trophes.push(
        await this.setTrophe(joueur, 'Coup de pied au cul du Daron'),
      );
    }
    if (total >= 1000) {
      trophes.push(
        await this.setTrophe(joueur, 'Premiers pas... dans leur tronche'),
      );
    }
    if (total >= 3000) {
      trophes.push(await this.setTrophe(joueur, 'I hate you 3 thousands'));
    }
    if (total > 9000) {
      trophes.push(await this.setTrophe(joueur, 'Over 9000 !'));
    }
    if (total >= 25000) {
      trophes.push(await this.setTrophe(joueur, 'La fierté de Thanos'));
    }
    return trophes;
  }

  /** Plus gros soin et total des soins de tous les héros du joueur */
  private async trophesSoins(
    joueur: string,
    allSoins?: DocumentData[],
  ): Promise<string[]> {
    const allHeros = await this.getAllHeroOfJoueur(joueur);
    const noms = new Set(allHeros.map((h) => h['nom']));
    const soins = (allSoins ?? (await this.getAllHerosSoins()))
      .filter((x) => noms.has(x['hero_nom']))
      .map((x) => Number(x['intensite']) || 0);
    const max = Math.max(0, ...soins);
    const total = soins.reduce((t, d) => t + d, 0);

    const trophes: string[] = [];
    if (max >= 5) {
      trophes.push(await this.setTrophe(joueur, 'Bandage Correctement Posé'));
    }
    if (max >= 15) {
      trophes.push(await this.setTrophe(joueur, 'Guérisseur'));
    }
    if (max >= 30) {
      trophes.push(await this.setTrophe(joueur, 'Le messie'));
    }
    if (total >= 300) {
      trophes.push(await this.setTrophe(joueur, 'Médecin professionnel'));
    }
    if (total >= 1000) {
      trophes.push(await this.setTrophe(joueur, 'Tony Tony Chopper'));
    }
    if (total >= 5000) {
      trophes.push(await this.setTrophe(joueur, 'Miracle de Drum'));
    }
    if (total >= 15000) {
      trophes.push(await this.setTrophe(joueur, 'Avatar de la Vie'));
    }
    return trophes;
  }

  async setTrophe(joueur: string, titre: string): Promise<string> {
    let trophesOwned = await this.getInnerJoueurTrophes(joueur);

    if (trophesOwned.includes(titre)) {
      return '';
    }

    let document: DocumentData = {
      titre: titre,
      code_joueur: joueur,
    };

    await setDoc(
      doc(this.firestore, 'joueurs_trophes', crypto.randomUUID()),
      document,
    );

    this.storage.addElementInStorageGroup(StorageKeys.TROPHES, document);
    // La page Statistiques garde une liste par joueur : on la recalculera
    this.storage.remove(StorageKeys.TROPHES + '_' + joueur);

    return titre;
  }

  async getInnerJoueurTrophes(joueur: string): Promise<string[]> {
    let trophes: DocumentData[] = await this.getAllTrophes();

    return trophes
      ?.filter((x) => x['code_joueur'] == joueur)
      .map((x) => x['titre']);
  }
  //#endregion

  private async getCachedCollection(key: StorageKeys): Promise<DocumentData[]> {
    const cached = this.storage.get<DocumentData[]>(key);
    if (cached) return cached;

    const data = (await getDocs(collection(this.firestore, key))).docs.map(
      (d) => d.data(),
    );
    this.storage.set(key, data);
    return data;
  }
}
