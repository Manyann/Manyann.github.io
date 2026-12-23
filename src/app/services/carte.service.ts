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
import { LIEUX_CARTE_ORIGINE } from './carte-origine.data';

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
  /** Nom déjà dessiné sur l'image : zone cliquable au lieu d'un bandeau */
  surCarte?: boolean;
  /** Taille de la zone cliquable, en pixels de l'image */
  largeur?: number;
  hauteur?: number;
  /** Lieu d'origine retiré par le MJ */
  supprime?: boolean;
}

@Injectable({ providedIn: 'root' })
export class CarteService {
  constructor(
    private firestore: Firestore,
    private storage: StorageService,
  ) {}

  /** Lieux à afficher : ceux de la carte d'origine, complétés et modifiés par la base */
  async getAll(): Promise<LieuCarte[]> {
    const enregistres = await this.getEnregistres();
    const parId = new Map(enregistres.map((l) => [l.id, l]));
    const origine = LIEUX_CARTE_ORIGINE.map((l) => parId.get(l.id) ?? l);
    const ajoutes = enregistres.filter(
      (l) => !LIEUX_CARTE_ORIGINE.some((o) => o.id === l.id),
    );
    return [...origine, ...ajoutes].filter((l) => !l.supprime);
  }

  private async getEnregistres(): Promise<LieuCarte[]> {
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

  async supprimer(lieu: LieuCarte): Promise<void> {
    // Un lieu d'origine est dans le code : on enregistre qu'il est retiré
    if (LIEUX_CARTE_ORIGINE.some((o) => o.id === lieu.id)) {
      await this.enregistrer({ ...lieu, supprime: true });
      return;
    }
    const id = lieu.id;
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
