import { Injectable } from '@angular/core';
import {
  collection,
  DocumentData,
  Firestore,
  getDocs,
} from '@angular/fire/firestore';
import { StorageKeys, StorageService } from './storage.service';

@Injectable({
  providedIn: 'root',
})
export class JoueursService {
  constructor(
    public firestore: Firestore,
    public storage: StorageService,
  ) {}

  async getAll() {
    return this.storage.charger<DocumentData[]>(StorageKeys.JOUEURS, async () =>
      (await getDocs(collection(this.firestore, 'joueurs'))).docs.map((d) =>
        d.data(),
      ),
    );
  }
}
