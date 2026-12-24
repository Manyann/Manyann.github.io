import { Injectable } from '@angular/core';
import {
  collection,
  deleteDoc,
  doc,
  Firestore,
  getDocs,
  setDoc,
} from '@angular/fire/firestore';
import { StorageKeys, StorageService } from './storage.service';

/** Réputation d'un personnage auprès d'une région, d'une ville ou d'une faction */
export interface Reputation {
  /** Nom du héros (id de son document) */
  hero: string;
  /** « region:nain », « lieu:origine-arathor », « faction:… » */
  cible: string;
  valeur: number;
  historique: EvenementReputation[];
}

/** Réputation de l'équipe en session auprès d'une cible */
export interface ReputationEquipe {
  cible: string;
  /** Moyenne des membres, arrondie */
  moyenne: number;
  membres: Array<{ hero: string; valeur: number }>;
  /** Membres au palier le plus bas (Ennemi juré) */
  pires: string[];
  /** Membres au palier le plus haut (Héros) */
  meilleurs: string[];
  /** Changements des membres, regroupés quand ils ont été faits ensemble */
  historique: Array<EvenementReputation & { heros: string[] }>;
}

export interface EvenementReputation {
  delta: number;
  raison: string;
  /** Horodatage (ms) */
  date: number;
}

export interface Faction {
  id: string;
  nom: string;
  description: string;
}

export interface Palier {
  nom: string;
  /** Valeur minimale du palier */
  min: number;
  couleur: string;
  effet: string;
}

export const REPUTATION_MIN = -100;
export const REPUTATION_MAX = 100;
/** Nombre d'événements gardés dans l'historique */
const HISTORIQUE_MAX = 20;

/** Du plus bas au plus haut */
export const PALIERS: Palier[] = [
  {
    nom: 'Ennemi juré',
    min: -100,
    couleur: '#b3261e',
    effet:
      'Attaqués à vue, aucun commerce possible. Une prime court sur vos têtes.',
  },
  {
    nom: 'Hostile',
    min: -79,
    couleur: '#d9634c',
    effet:
      'Portes fermées et gardes sur le qui-vive. Quand on accepte de vous servir, prix +50 %.',
  },
  {
    nom: 'Méfiant',
    min: -39,
    couleur: '#d9a14c',
    effet:
      'Accueil froid, on vous surveille. Prix +20 %, aucune information gratuite.',
  },
  {
    nom: 'Neutre',
    min: -9,
    couleur: '#9aa0a6',
    effet: 'Vous êtes des voyageurs comme les autres.',
  },
  {
    nom: 'Apprécié',
    min: 10,
    couleur: '#8fbf6a',
    effet: 'Bon accueil. Prix −10 %, rumeurs et informations utiles.',
  },
  {
    nom: 'Honoré',
    min: 40,
    couleur: '#4caf8f',
    effet:
      'Prix −20 %. Accès aux objets rares et aux services réservés, gîte offert.',
  },
  {
    nom: 'Héros',
    min: 80,
    couleur: '#e6c15a',
    effet:
      'Prix −30 %. On chante vos exploits ; des alliés sont prêts à vous suivre.',
  },
];

export function palierDe(valeur: number): Palier {
  return [...PALIERS].reverse().find((p) => valeur >= p.min) ?? PALIERS[0];
}

export function borner(valeur: number): number {
  return Math.max(REPUTATION_MIN, Math.min(REPUTATION_MAX, Math.round(valeur)));
}

@Injectable({ providedIn: 'root' })
export class ReputationService {
  constructor(
    private firestore: Firestore,
    private storage: StorageService,
  ) {}

  //#region Réputations

  async getAll(): Promise<Reputation[]> {
    const cache = this.storage.get<Reputation[]>(StorageKeys.REPUTATIONS);
    if (cache) return cache;

    const reputations = (
      await getDocs(collection(this.firestore, StorageKeys.REPUTATIONS))
    ).docs
      .map((d) => d.data() as Reputation)
      // Les anciennes réputations « de groupe » n'avaient pas de héros
      .filter((r) => !!r.hero);
    this.storage.set(StorageKeys.REPUTATIONS, reputations);
    return reputations;
  }

  private vide(hero: string, cible: string): Reputation {
    return { hero, cible, valeur: 0, historique: [] };
  }

  /** Réputation moyenne des héros donnés, avec les membres aux extrêmes */
  equipe(
    reputations: Reputation[],
    cible: string,
    heros: string[],
  ): ReputationEquipe {
    const parHero = heros.map(
      (hero) =>
        reputations.find((r) => r.hero === hero && r.cible === cible) ??
        this.vide(hero, cible),
    );
    const membres = parHero.map((r) => ({ hero: r.hero, valeur: r.valeur }));
    const moyenne = membres.length
      ? Math.round(membres.reduce((t, m) => t + m.valeur, 0) / membres.length)
      : 0;
    const plusBas = PALIERS[0];
    const plusHaut = PALIERS[PALIERS.length - 1];

    const evenements = new Map<
      string,
      EvenementReputation & { heros: string[] }
    >();
    for (const r of parHero) {
      for (const e of r.historique) {
        const cle = `${e.date}|${e.delta}|${e.raison}`;
        const existant = evenements.get(cle);
        if (existant) existant.heros.push(r.hero);
        else evenements.set(cle, { ...e, heros: [r.hero] });
      }
    }

    return {
      cible,
      moyenne,
      membres,
      pires: membres
        .filter((m) => palierDe(m.valeur) === plusBas)
        .map((m) => m.hero),
      meilleurs: membres
        .filter((m) => palierDe(m.valeur) === plusHaut)
        .map((m) => m.hero),
      historique: [...evenements.values()]
        .sort((a, b) => b.date - a.date)
        .slice(0, HISTORIQUE_MAX),
    };
  }

  /** Réputation de l'équipe en session auprès d'une seule cible */
  async getEquipe(cible: string, heros: string[]): Promise<ReputationEquipe> {
    return this.equipe(await this.getAll(), cible, heros);
  }

  /**
   * Ajoute (ou retire) des points à chaque héros donné : seuls les
   * personnages en session sont concernés par ce qui vient de se passer.
   */
  async modifier(
    cible: string,
    heros: string[],
    delta: number,
    raison: string,
  ): Promise<Reputation[]> {
    const toutes = await this.getAll();
    const date = Date.now();

    return Promise.all(
      heros.map(async (hero) => {
        const actuelle =
          toutes.find((r) => r.hero === hero && r.cible === cible) ??
          this.vide(hero, cible);
        const valeur = borner(actuelle.valeur + delta);
        const reputation: Reputation = {
          hero,
          cible,
          valeur,
          historique: [
            { delta: valeur - actuelle.valeur, raison: raison.trim(), date },
            ...actuelle.historique,
          ].slice(0, HISTORIQUE_MAX),
        };
        await setDoc(
          doc(
            this.firestore,
            StorageKeys.REPUTATIONS,
            this.idDocument(hero, cible),
          ),
          reputation,
        );
        this.majCache(reputation);
        return reputation;
      }),
    );
  }

  private majCache(reputation: Reputation): void {
    const cache = this.storage.get<Reputation[]>(StorageKeys.REPUTATIONS) ?? [];
    this.storage.set(StorageKeys.REPUTATIONS, [
      ...cache.filter(
        (r) => !(r.hero === reputation.hero && r.cible === reputation.cible),
      ),
      reputation,
    ]);
  }

  /** Firestore n'accepte pas « / » dans un id */
  private idDocument(hero: string, cible: string): string {
    return `${hero}__${cible}`.replace(/\//g, '_');
  }

  //#endregion

  //#region Factions

  async getFactions(): Promise<Faction[]> {
    const cache = this.storage.get<Faction[]>(StorageKeys.FACTIONS);
    if (cache) return cache;

    const factions = (
      await getDocs(collection(this.firestore, StorageKeys.FACTIONS))
    ).docs.map((d) => ({ ...(d.data() as Faction), id: d.id }));
    this.storage.set(StorageKeys.FACTIONS, factions);
    return factions;
  }

  async enregistrerFaction(faction: Faction): Promise<void> {
    await setDoc(
      doc(this.firestore, StorageKeys.FACTIONS, faction.id),
      faction,
    );
    this.storage.upsertElementInStorageGroup<Faction>(
      StorageKeys.FACTIONS,
      'id',
      faction.id,
      faction,
    );
  }

  async supprimerFaction(faction: Faction): Promise<void> {
    await deleteDoc(doc(this.firestore, StorageKeys.FACTIONS, faction.id));
    const factions = this.storage.get<Faction[]>(StorageKeys.FACTIONS) ?? [];
    this.storage.set(
      StorageKeys.FACTIONS,
      factions.filter((f) => f.id !== faction.id),
    );
  }

  //#endregion

  resetStorage(): void {
    this.storage.remove(StorageKeys.REPUTATIONS);
    this.storage.remove(StorageKeys.FACTIONS);
  }
}
