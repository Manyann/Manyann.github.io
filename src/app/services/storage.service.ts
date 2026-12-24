import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export enum StorageKeys {
  HEROS = 'heros',
  HERO_ORIGINES = 'hero_origines',
  HERO_METIERS = 'hero_metiers',
  HERO_CRITIQUES = 'heros_critiques',
  HERO_PARADES = 'heros_parades',
  HERO_ECHECS = 'heros_echecs',
  HERO_ENTROPIQUES = 'heros_entropiques',
  HERO_DEGATS = 'heros_degats',
  HERO_MOBS = 'heros_mobs',
  HERO_ARMES = 'hero_armes',
  HERO_ARMURES = 'hero_armures',
  HERO_SOINS = 'hero_soins',
  ARMES = 'armes',
  ARMURES = 'armures',
  POTIONS = 'potions',
  MOBS = 'mobs',
  JOUEURS = 'joueurs',
  JOUEURS_ORIGINES = 'joueurs_origines',
  JOUEURS_METIERS = 'joueurs_metiers',
  STATS = 'statistiques',
  STATS_JOUEUR_CRIT = 'statistiques_joueur_crit',
  STATS_JOUEUR_COMBAT = 'statistiques_joueur_combat',
  STATS_JOUEUR_TRIVIA = 'statistiques_joueur_trivia',
  STATS_ARMES = 'statistiques_armes',
  STATS_ARMURES = 'statistiques_armures',
  STATS_CRITS = 'statistiques_critiques',
  STATS_ECHECS = 'statistiques_echecs',
  STATS_ENTROPIQUES = 'statistiques_entropique',
  STATS_DEGATS = 'statistiques_degats',
  STATS_DEGATS_MAX = 'statistiques_degats_max',
  STATS_MOBS = 'statistiques_mobs',
  STATS_JOUEURS_MJ = 'statistiques_joueurs_mj',
  TROPHES = 'joueurs_trophes',
  ORIGINES = 'origines',
  METIERS = 'metiers',
  STATS_SOINS = 'statistiques_soins',
  CARTE_LIEUX = 'carte_lieux',
  REPUTATIONS = 'reputations',
  FACTIONS = 'factions',
  HEROS_TOTAUX = 'heros_totaux',
  STATS_SOINS_MAX = 'statistiques_soins_max',
}

type StorageKey = StorageKeys | string;

interface StoredEnvelope<T> {
  v: 1; // version de format
  expiresAt: number | null; // timestamp ms, null = sans expiration
  value: T;
}

@Injectable({ providedIn: 'root' })
export class StorageService {
  /** Expiration par défaut (en minutes) */
  private readonly defaultExpirationMinutes = 120;

  /** Si true: get() migrera l'ancien format (valeur brute) vers enveloppe */
  private readonly enableMigration = true;

  /**
   * localStorage n'existe pas pendant le prerendering (SSR) : on renvoie
   * null pour que l'appelant passe par Firestore / ignore le cache.
   */
  private readonly store: Storage | null = isPlatformBrowser(
    inject(PLATFORM_ID),
  )
    ? localStorage
    : null;

  set<T>(
    key: StorageKey,
    value: T,
    expirationMinutes: number = this.defaultExpirationMinutes,
  ): void {
    const expiresAt = Date.now() + expirationMinutes * 60_000;
    const payload: StoredEnvelope<T> = { v: 1, expiresAt, value };
    this.write(key, payload);
  }

  /** Stocke une valeur "sans expiration" (si tu en as besoin) */
  setPermanent<T>(key: StorageKey, value: T): void {
    // Infinity n'est pas sérialisable en JSON (devient null) : on stocke null
    const payload: StoredEnvelope<T> = { v: 1, expiresAt: null, value };
    this.write(key, payload);
  }

  /** Chargements en cours, pour ne pas lire deux fois la même collection en même temps */
  private enCours = new Map<string, Promise<unknown>>();

  /**
   * Renvoie la valeur en cache, sinon la charge une seule fois (même si
   * plusieurs composants la demandent en même temps) puis la met en cache.
   */
  async charger<T>(
    key: StorageKey,
    chargement: () => Promise<T>,
    ttlMinutes?: number,
  ): Promise<T> {
    const cache = this.get<T>(key);
    if (cache !== null) return cache;

    const existant = this.enCours.get(key) as Promise<T> | undefined;
    if (existant) return existant;

    const promesse = chargement()
      .then((valeur) => {
        if (ttlMinutes === undefined) this.set<T>(key, valeur);
        else this.set<T>(key, valeur, ttlMinutes);
        return valeur;
      })
      .finally(() => this.enCours.delete(key));
    this.enCours.set(key, promesse);
    return promesse;
  }

  get<T>(key: StorageKey): T | null {
    if (!this.store) return null;
    const raw = this.store.getItem(String(key));
    if (!raw) return null;

    // 1) Tentative lecture au nouveau format
    const envelope = this.tryParseEnvelope<T>(raw);

    if (envelope) {
      if (this.isExpired(envelope.expiresAt)) {
        this.store.removeItem(String(key));
        return null;
      }
      return envelope.value;
    }

    // 2) Fallback: ancien format (valeur brute JSON)
    try {
      const legacyValue = JSON.parse(raw) as T;

      if (this.enableMigration) {
        // migration silencieuse: on conserve l'expiration par défaut
        this.set(String(key), legacyValue, this.defaultExpirationMinutes);
      }
      return legacyValue;
    } catch {
      // données corrompues -> on nettoie
      this.store.removeItem(String(key));
      return null;
    }
  }

  /** Vérifie si une clé existe ET n'est pas expirée */
  has(key: StorageKey): boolean {
    return this.get(key) !== null;
  }

  remove(key: StorageKey): void {
    this.store?.removeItem(String(key));
  }

  /** Nettoie uniquement les clés expirées (utile si tu veux le faire au démarrage) */
  purgeExpired(prefix?: string): void {
    if (!this.store) return;
    const keys = Object.keys(this.store);
    for (const k of keys) {
      if (prefix && !k.startsWith(prefix)) continue;

      const raw = this.store.getItem(k);
      if (!raw) continue;

      const env = this.tryParseEnvelope<unknown>(raw);
      if (env && this.isExpired(env.expiresAt)) {
        this.store.removeItem(k);
      }
    }
  }

  clear(): void {
    this.store?.clear();
  }

  /** Update sûr d'une propriété d'un élément dans un tableau stocké */
  updatePropertyInStorage<K extends Record<string, any>, V>(
    key: StorageKey,
    finderProperty: keyof K,
    finderValue: K[keyof K],
    setterProperty: keyof K,
    value: V,
  ): boolean {
    const list = this.get<K[]>(key) ?? [];
    const idx = list.findIndex(
      (item) => item?.[finderProperty] === finderValue,
    );
    if (idx === -1) return false;

    list[idx] = { ...list[idx], [setterProperty]: value } as K;
    this.set(key, list);
    return true;
  }

  /** Ajout simple dans un tableau stocké */
  addElementInStorageGroup<K>(key: StorageKey, item: K): void {
    const list = this.get<K[]>(key) ?? [];
    list.push(item);
    this.set(key, list);
  }

  /** Optionnel: upsert (update si trouvé sinon add) */
  upsertElementInStorageGroup<K extends Record<string, any>>(
    key: StorageKey,
    finderProperty: keyof K,
    finderValue: K[keyof K],
    item: K,
  ): 'updated' | 'added' {
    const list = this.get<K[]>(key) ?? [];
    const idx = list.findIndex((x) => x?.[finderProperty] === finderValue);

    if (idx === -1) {
      list.push(item);
      this.set(key, list);
      return 'added';
    }

    list[idx] = { ...list[idx], ...item };
    this.set(key, list);
    return 'updated';
  }

  // ----------------- internals -----------------

  /**
   * Écrit dans le localStorage sans faire planter l'appelant si le quota
   * est dépassé (navigation privée Safari, gros caches...). Le cache n'est
   * qu'une optimisation : en cas d'échec on continue sans.
   */
  private write<T>(key: StorageKey, payload: StoredEnvelope<T>): void {
    if (!this.store) return;
    try {
      this.store.setItem(String(key), JSON.stringify(payload));
    } catch (e) {
      console.warn(`Cache local indisponible pour "${String(key)}"`, e);
      this.store.removeItem(String(key));
    }
  }

  private isExpired(expiresAt: number | null): boolean {
    return (
      typeof expiresAt === 'number' &&
      Number.isFinite(expiresAt) &&
      expiresAt <= Date.now()
    );
  }

  private tryParseEnvelope<T>(raw: string): StoredEnvelope<T> | null {
    try {
      const parsed = JSON.parse(raw) as Partial<StoredEnvelope<T>>;

      // petit check "structure"
      if (
        parsed &&
        (parsed as any).v === 1 &&
        (typeof (parsed as any).expiresAt === 'number' ||
          (parsed as any).expiresAt === null) &&
        'value' in (parsed as any)
      ) {
        return parsed as StoredEnvelope<T>;
      }
      return null;
    } catch {
      return null;
    }
  }
}
