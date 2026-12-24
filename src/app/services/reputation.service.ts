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

/** Réputation du groupe auprès d'une région, d'une ville ou d'une faction */
export interface Reputation {
  /** « region:nain », « lieu:origine-arathor », « faction:… » */
  cible: string;
  valeur: number;
  historique: EvenementReputation[];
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
    ).docs.map((d) => d.data() as Reputation);
    this.storage.set(StorageKeys.REPUTATIONS, reputations);
    return reputations;
  }

  async get(cible: string): Promise<Reputation> {
    return (
      (await this.getAll()).find((r) => r.cible === cible) ?? {
        cible,
        valeur: 0,
        historique: [],
      }
    );
  }

  /** Ajoute (ou retire) des points, avec la raison donnée par le MJ */
  async modifier(
    cible: string,
    delta: number,
    raison: string,
  ): Promise<Reputation> {
    const actuelle = await this.get(cible);
    const valeur = borner(actuelle.valeur + delta);
    const evenement: EvenementReputation = {
      delta: valeur - actuelle.valeur,
      raison: raison.trim(),
      date: Date.now(),
    };
    const reputation: Reputation = {
      cible,
      valeur,
      historique: [evenement, ...actuelle.historique].slice(0, HISTORIQUE_MAX),
    };

    await setDoc(
      doc(this.firestore, StorageKeys.REPUTATIONS, this.idDocument(cible)),
      reputation,
    );
    this.storage.upsertElementInStorageGroup<Reputation>(
      StorageKeys.REPUTATIONS,
      'cible',
      cible,
      reputation,
    );
    return reputation;
  }

  /** Firestore n'accepte pas « / » dans un id : on garde le reste tel quel */
  private idDocument(cible: string): string {
    return cible.replace(/\//g, '_');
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
