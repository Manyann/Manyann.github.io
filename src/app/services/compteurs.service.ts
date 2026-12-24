import { Injectable } from '@angular/core';
import {
  collection,
  doc,
  DocumentData,
  Firestore,
  getDocs,
  increment,
  setDoc,
  writeBatch,
} from '@angular/fire/firestore';
import { StorageKeys, StorageService } from './storage.service';

/**
 * Totaux d'un héros (ou du MJ), tenus à jour à chaque saisie.
 * Les statistiques lisent ces quelques documents au lieu de relire
 * tous les jets et tous les coups enregistrés depuis le début.
 */
export interface Compteurs {
  /** Nom du héros, ou « MJ » (id du document) */
  hero: string;
  critiques: number;
  echecs: number;
  entropiques: number;
  parades: number;
  degats_total: number;
  degats_max: number;
  soins_total: number;
  soins_max: number;
  /** Ennemis vaincus, par nom de monstre */
  mobs: Record<string, number>;
  /** Nombre de jets par intensité (« 19 » → 3), pour les trophées */
  critiques_intensites: Record<string, number>;
  parades_intensites: Record<string, number>;
  echecs_intensites: Record<string, number>;
  /** Critiques de 19 ou 20 dès le premier tour */
  critiques_premier_tour: number;
}

export type Evenement =
  | { type: 'critique'; intensite: number; tour?: number }
  | { type: 'parade' | 'echec'; intensite: number }
  | { type: 'entropique' }
  | { type: 'degats' | 'soins'; valeur: number }
  | { type: 'mob'; nom: string; nombre?: number };

const COLLECTION = StorageKeys.HEROS_TOTAUX;

function vides(hero: string): Compteurs {
  return {
    hero,
    critiques: 0,
    echecs: 0,
    entropiques: 0,
    parades: 0,
    degats_total: 0,
    degats_max: 0,
    soins_total: 0,
    soins_max: 0,
    mobs: {},
    critiques_intensites: {},
    parades_intensites: {},
    echecs_intensites: {},
    critiques_premier_tour: 0,
  };
}

@Injectable({ providedIn: 'root' })
export class CompteursService {
  constructor(
    private firestore: Firestore,
    private storage: StorageService,
  ) {}

  /** Compteurs de tous les héros ; construits une fois depuis l'historique s'ils n'existent pas */
  async getAll(): Promise<Compteurs[]> {
    return this.storage.charger(StorageKeys.HEROS_TOTAUX, async () => {
      const existants = (
        await getDocs(collection(this.firestore, COLLECTION))
      ).docs.map((d) => ({ ...vides(d.id), ...(d.data() as Compteurs) }));
      // Anciens compteurs sans le détail par intensité : on reconstruit tout
      const complets = existants.every((c) => c.critiques_intensites);
      return existants.length && complets ? existants : this.reconstruire();
    });
  }

  async get(hero: string): Promise<Compteurs> {
    return (await this.getAll()).find((c) => c.hero === hero) ?? vides(hero);
  }

  /** Compteurs de plusieurs héros (ceux d'un joueur, par exemple) */
  async getPour(heros: string[]): Promise<Compteurs[]> {
    const tous = await this.getAll();
    return heros.map((h) => tous.find((c) => c.hero === h) ?? vides(h));
  }

  /** Met à jour les compteurs après une saisie en combat */
  async enregistrer(hero: string, evenement: Evenement): Promise<void> {
    const actuels = await this.get(hero);
    const maj: DocumentData = { hero };
    const local: Compteurs = {
      ...actuels,
      mobs: { ...actuels.mobs },
      critiques_intensites: { ...actuels.critiques_intensites },
      parades_intensites: { ...actuels.parades_intensites },
      echecs_intensites: { ...actuels.echecs_intensites },
    };
    /** +1 au total et à l'intensité du jet */
    const jet = (
      total: 'critiques' | 'parades' | 'echecs',
      intensites:
        'critiques_intensites' | 'parades_intensites' | 'echecs_intensites',
      intensite: number,
    ) => {
      const cle = String(intensite);
      maj[total] = increment(1);
      maj[intensites] = { [cle]: increment(1) };
      local[total]++;
      local[intensites][cle] = (local[intensites][cle] ?? 0) + 1;
    };

    switch (evenement.type) {
      case 'critique':
        jet('critiques', 'critiques_intensites', evenement.intensite);
        if (evenement.tour == 1 && evenement.intensite >= 19) {
          maj['critiques_premier_tour'] = increment(1);
          local.critiques_premier_tour++;
        }
        break;
      case 'echec':
        jet('echecs', 'echecs_intensites', evenement.intensite);
        break;
      case 'entropique':
        maj['entropiques'] = increment(1);
        local.entropiques++;
        break;
      case 'parade':
        jet('parades', 'parades_intensites', evenement.intensite);
        break;
      case 'degats':
      case 'soins': {
        const champ = evenement.type;
        const valeur = Number(evenement.valeur) || 0;
        maj[`${champ}_total`] = increment(valeur);
        local[`${champ}_total`] += valeur;
        if (valeur > actuels[`${champ}_max`]) {
          maj[`${champ}_max`] = valeur;
          local[`${champ}_max`] = valeur;
        }
        break;
      }
      case 'mob':
        // Objet imbriqué plutôt que « mobs.nom » : un nom peut contenir un point
        maj['mobs'] = { [evenement.nom]: increment(evenement.nombre ?? 1) };
        local.mobs[evenement.nom] =
          (local.mobs[evenement.nom] ?? 0) + (evenement.nombre ?? 1);
        break;
    }

    await setDoc(doc(this.firestore, COLLECTION, hero), maj, { merge: true });
    this.majCache(local);
  }

  private majCache(compteurs: Compteurs): void {
    const cache = this.storage.get<Compteurs[]>(StorageKeys.HEROS_TOTAUX);
    if (!cache) return;
    this.storage.set(StorageKeys.HEROS_TOTAUX, [
      ...cache.filter((c) => c.hero !== compteurs.hero),
      compteurs,
    ]);
  }

  /**
   * Recalcule tous les compteurs depuis l'historique complet (jets, coups,
   * soins, ennemis) et les enregistre. Fait une fois, puis à la demande.
   */
  async reconstruire(): Promise<Compteurs[]> {
    const lire = async (nom: string) =>
      (await getDocs(collection(this.firestore, nom))).docs;
    const [critiques, echecs, entropiques, parades, degats, soins, mobs] =
      await Promise.all([
        lire('heros_critiques'),
        lire('heros_echecs'),
        lire('heros_entropiques'),
        lire('heros_parades'),
        lire('heros_degats'),
        lire('heros_soins'),
        lire('heros_mobs'),
      ]);

    const parHero = new Map<string, Compteurs>();
    const de = (hero: string) => {
      if (!parHero.has(hero)) parHero.set(hero, vides(hero));
      return parHero.get(hero)!;
    };
    const compter = (
      documents: typeof critiques,
      champ: 'critiques' | 'echecs' | 'entropiques' | 'parades',
    ) =>
      documents.forEach((d) => {
        const donnees = d.data();
        const hero = donnees['hero_nom'];
        if (!hero) return;
        const c = de(hero);
        c[champ]++;
        if (champ === 'entropiques') return;
        const cle = String(donnees['intensite']);
        const intensites = c[`${champ}_intensites`];
        intensites[cle] = (intensites[cle] ?? 0) + 1;
        if (
          champ === 'critiques' &&
          donnees['tour'] == 1 &&
          Number(donnees['intensite']) >= 19
        ) {
          c.critiques_premier_tour++;
        }
      });
    const cumuler = (documents: typeof degats, champ: 'degats' | 'soins') =>
      documents.forEach((d) => {
        const hero = d.data()['hero_nom'];
        if (!hero) return;
        const valeur = Number(d.data()['intensite']) || 0;
        const c = de(hero);
        c[`${champ}_total`] += valeur;
        c[`${champ}_max`] = Math.max(c[`${champ}_max`], valeur);
      });

    compter(critiques, 'critiques');
    compter(echecs, 'echecs');
    compter(entropiques, 'entropiques');
    compter(parades, 'parades');
    cumuler(degats, 'degats');
    cumuler(soins, 'soins');
    // heros_mobs : un document par héros, un champ par monstre
    mobs.forEach((d) => {
      const c = de(d.id);
      for (const [nom, nombre] of Object.entries(d.data())) {
        if (typeof nombre === 'number') c.mobs[nom] = nombre;
      }
    });

    const resultat = [...parHero.values()];
    // Un lot d'écriture accepte 500 opérations
    for (let i = 0; i < resultat.length; i += 450) {
      const lot = writeBatch(this.firestore);
      for (const c of resultat.slice(i, i + 450)) {
        lot.set(doc(this.firestore, COLLECTION, c.hero), c);
      }
      await lot.commit();
    }
    this.storage.set(StorageKeys.HEROS_TOTAUX, resultat);
    return resultat;
  }
}
