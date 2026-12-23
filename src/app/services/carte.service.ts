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

/** Un lieu placé sur la carte du monde */
export interface LieuCarte {
  id: string;
  nom: string;
  /** Taille de ville (types de la boutique), 'donjon' ou 'lieu' */
  type: string;
  /** Code de région de la boutique (commun, nain, elfe…) */
  region: string;
  description: string;
  /** Position en pixels sur l'image de la carte (origine en bas à gauche) */
  x: number;
  y: number;
}

@Injectable({ providedIn: 'root' })
export class CarteService {
  constructor(
    private firestore: Firestore,
    private storage: StorageService,
  ) {}

  async getAll(): Promise<LieuCarte[]> {
    const cache = this.storage.get<LieuCarte[]>(StorageKeys.CARTE_LIEUX);
    if (cache) return cache;

    const lieux = (
      await getDocs(collection(this.firestore, StorageKeys.CARTE_LIEUX))
    ).docs.map((d) => ({ ...(d.data() as LieuCarte), id: d.id }));
    this.storage.set(StorageKeys.CARTE_LIEUX, lieux);
    return lieux;
  }

  /** Crée ou met à jour un lieu */
  async enregistrer(lieu: LieuCarte): Promise<void> {
    await setDoc(doc(this.firestore, StorageKeys.CARTE_LIEUX, lieu.id), lieu);
    this.storage.upsertElementInStorageGroup<LieuCarte>(
      StorageKeys.CARTE_LIEUX,
      'id',
      lieu.id,
      lieu,
    );
  }

  async supprimer(id: string): Promise<void> {
    await deleteDoc(doc(this.firestore, StorageKeys.CARTE_LIEUX, id));
    const lieux = this.storage.get<LieuCarte[]>(StorageKeys.CARTE_LIEUX) ?? [];
    this.storage.set(
      StorageKeys.CARTE_LIEUX,
      lieux.filter((l) => l.id !== id),
    );
  }

  /** Vide le cache pour relire les lieux depuis la base */
  resetStorage(): void {
    this.storage.remove(StorageKeys.CARTE_LIEUX);
  }
}
