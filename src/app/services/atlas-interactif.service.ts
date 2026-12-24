import { Injectable } from '@angular/core';
import {
  Firestore,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  runTransaction,
  writeBatch,
  query,
  where,
  serverTimestamp,
} from '@angular/fire/firestore';
import type {
  AtlasState,
  AtlasPlace,
  Trip,
} from '../../component/carte-interactive/atlas.models';
import {
  initialAtlas,
  parseAtlas,
  upgradeAtlasMaps,
} from '../../component/carte-interactive/atlas-state';
import { StorageKeys, StorageService } from './storage.service';
import { LieuCarte } from './carte.service';
import { LIEUX_CARTE_ORIGINE } from './carte-origine.data';
import {
  ReputationService,
  Reputation,
  heroReputation,
  palierDe,
} from './reputation.service';

/** Une ville de l'atlas telle que la voit la page Réputation */
export interface VilleAtlas {
  id: string;
  nom: string;
  type: string;
  region: string;
}

type LieuAtlas = Pick<
  AtlasPlace,
  'name' | 'shopType' | 'shopRegion' | 'siteLieuId'
>;
/** Cache des lieux de l'atlas qui peuvent être des villes */
const CLE_VILLES = 'atlas_villes';

/** Lieux visibles de la carte du monde, plus la capitale d'Octavalis */
function lieuxVilles(etat: AtlasState | null): LieuAtlas[] {
  const atlas = etat ? parseAtlas(structuredClone(etat)) : initialAtlas();
  upgradeAtlasMaps(atlas);
  return [
    ...atlas.maps['world'].places,
    ...Object.values(atlas.maps).flatMap((m) =>
      m.places.filter((p) => p.child === 'capital-octavalis'),
    ),
  ]
    .filter((p) => !p.hidden)
    .map(({ name, shopType, shopRegion, siteLieuId }) => ({
      name,
      shopType,
      shopRegion,
      siteLieuId,
    }));
}

const WORLD = 'atlas_interactif';
const IMAGES = 'atlas_images';
const TRIPS = 'atlas_trajets';
const CHUNK = 480000;
const LIMIT = 750000;
const MAX_IMAGE = 5 * 1024 * 1024;
const REF = /^atlas-fs:([a-f0-9]{64})$/;
const DATA = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/;
export interface AtlasVersion {
  revision: number;
  state: AtlasState | null;
  writer?: string;
  cached?: boolean;
}
type GameKey = 'heroes' | 'reputations' | 'places';
type GameCache = {
  rows?: any[];
  confirmed: boolean;
  ready: Promise<void>;
  release: () => void;
};
const GAME_KEYS: Record<GameKey, string> = {
  heroes: 'atlas-heros-actifs-v1',
  reputations: StorageKeys.REPUTATIONS,
  places: StorageKeys.CARTE_LIEUX,
};
type Part = { id: string; nom: string };
const key = (s: string) =>
  String(s || '')
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
const bytes = (base64: string) =>
  Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
async function hash(data: Uint8Array): Promise<string> {
  const copy = new Uint8Array(data);
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', copy)))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
const CITIES: Record<string, [string, string]> = {};
function cities(type: string, region: string, names: string[]) {
  names.forEach((n) => (CITIES[key(n)] = [type, region]));
}
cities('capitale', 'commun', [
  'Arathor',
  'Octavalis',
  'Octavalis — Capitale des Aventuriers',
]);
cities('capitale', 'elfe', ["Aran'Loriel"]);
cities('capitale', 'homme-sable', ['Rhamu']);
cities('capitale', 'nain', ['Gorundal']);
cities('capitale', 'orque', ["Thok'raal"]);
cities('capitale', 'nord', ['Frostholm']);
cities('capitale', 'samurai', ['Karyushin']);
cities('capitale', 'volcan', ['Valdrakar']);
// Le code de région des Valkyries / forgeurs de runes n'existe pas dans VilleHelper.
// Ne pas choisir artificiellement une région de boutique.
cities('capitale', '', ['Eirheim']);
cities('ville-grande', '', ['Kaelith', 'Thalassyr']);
cities('ville-grande', 'homme-sable', ['Dahrasha', "Zha'rim"]);
cities('ville-moyenne', 'homme-sable', ['Karavel']);
cities('ville-petite', 'homme-sable', ['Keshara']);
cities('bourgade', 'homme-sable', ['Tazuun']);
cities('campement', 'homme-sable', ['Azmira', 'Qualasar']);
cities('ville-grande', 'commun', ['Ormeval', 'Hurleflot']);
cities('ville-petite', 'commun', ['Althera', 'Alven']);
cities('bourgade', 'commun', ['Belthir', 'Erya']);
cities('ville-moyenne', 'commun', ['Caldorin']);
cities('ville-moyenne', 'nain', ['Dolgrum']);
cities('ville-grande', 'nain', ['Thaldrùn']);
cities('ville-grande', 'elfe', ['Eryndiel']);
cities('campement', 'elfe', ['Illyrial']);
cities('ville-grande', 'pirate', ['Havre Noir']);
cities('ville-grande', 'orque', ["Ruk'gar"]);
cities('ville-petite', 'orque', ['Rukthar', 'Zargoth', 'Nazgrom']);
cities('ville-grande', 'nord', ['Ymirith']);
cities('ville-petite', 'nord', ['Thaldris']);
cities('ville-moyenne', 'nord', ['Ferrak-Dûm']);
cities('campement', 'nord', ['Kazelyr']);

@Injectable({ providedIn: 'root' })
export class AtlasInteractifService {
  private imageCache = new Map<string, Promise<string>>();
  private cacheDb?: Promise<IDBDatabase | null>;
  private confirmed?: AtlasVersion;
  private game = new Map<GameKey, GameCache>();
  private gameSubscribers = new Set<() => void>();
  private gameOff: (() => void)[] = [];
  private gameIdle?: ReturnType<typeof setTimeout>;
  private uploads = new Map<string, Promise<string>>();
  private cacheStateQueue: Promise<void> = Promise.resolve();
  private imageDb(): Promise<IDBDatabase | null> {
    if (!this.cacheDb)
      this.cacheDb = new Promise((resolve) => {
        try {
          const r = indexedDB.open('jdr-atlas-images-v1', 2);
          r.onupgradeneeded = () => {
            if (!r.result.objectStoreNames.contains('images'))
              r.result.createObjectStore('images');
            if (!r.result.objectStoreNames.contains('state'))
              r.result.createObjectStore('state');
          };
          r.onsuccess = () => resolve(r.result);
          r.onerror = r.onblocked = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    return this.cacheDb;
  }
  private async cacheRead<T = string>(
    id: string,
    store = 'images',
  ): Promise<T | null> {
    const db = await this.imageDb();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const r = db.transaction(store).objectStore(store).get(id);
        r.onsuccess = () => resolve(r.result ?? null);
        r.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  private async cacheWrite(
    id: string,
    data: any,
    store = 'images',
  ): Promise<void> {
    const db = await this.imageDb();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const t = db.transaction(store, 'readwrite');
        t.oncomplete = t.onerror = t.onabort = () => resolve();
        t.objectStore(store).put(data, id);
      } catch {
        resolve();
      }
    });
  }
  private remember(v: AtlasVersion) {
    // Seules les versions confirmées par le serveur remplacent la sauvegarde persistante.
    const copy = JSON.parse(JSON.stringify(v)) as AtlasVersion;
    this.confirmed = copy;
    // La page Réputation suit les villes ajoutées, renommées ou masquées
    try {
      this.storage.set(CLE_VILLES, lieuxVilles(copy.state));
    } catch {
      this.storage.remove(CLE_VILLES);
    }
    this.cacheStateQueue = this.cacheStateQueue
      .then(() => this.cacheWrite('monde', copy, 'state'))
      .catch(() => {});
  }
  constructor(
    private firestore: Firestore,
    private storage: StorageService,
    private reputation: ReputationService,
  ) {}
  private root() {
    return doc(this.firestore, WORLD, 'monde');
  }
  private version(data: any): AtlasVersion {
    return data
      ? {
          revision: data.revision,
          state: JSON.parse(data.state),
          writer: data.writer,
        }
      : { revision: 0, state: null };
  }
  listen(next: (v: AtlasVersion) => void, error: (e: unknown) => void) {
    let alive = true,
      serverSeen = false,
      previewSeen = false,
      delivered = '';
    const preview = (v: AtlasVersion | null | undefined) => {
      if (
        alive &&
        !serverSeen &&
        !previewSeen &&
        v &&
        Number.isInteger(v.revision)
      ) {
        previewSeen = true;
        next({ ...v, cached: true });
      }
    };
    if (this.confirmed) preview(this.confirmed);
    else void this.cacheRead<AtlasVersion>('monde', 'state').then(preview);
    const off = onSnapshot(
      this.root(),
      { includeMetadataChanges: true },
      (snapshot) => {
        if (!alive || snapshot.metadata.hasPendingWrites) return;
        try {
          const v = this.version(snapshot.data());
          if (snapshot.metadata.fromCache) {
            if (snapshot.exists()) preview(v);
            return;
          }
          const signature = JSON.stringify(v);
          if (serverSeen && signature === delivered) return;
          serverSeen = true;
          delivered = signature;
          const previous = this.confirmed;
          if (previous?.state?.trip?.id && !v.state?.trip)
            this.invalidateTripStats();
          this.remember(v);
          next(v);
        } catch (e) {
          error(e);
        }
      },
      error,
    );
    return () => {
      alive = false;
      off();
    };
  }
  private cachedRows(k: GameKey): any[] | undefined {
    try {
      return this.storage.get<any[]>(GAME_KEYS[k]) ?? undefined;
    } catch {
      return undefined;
    }
  }
  private storeRows(k: GameKey, rows: any[]) {
    try {
      this.storage.set(GAME_KEYS[k], rows);
    } catch {
      /* stockage local facultatif */
    }
  }
  private startGame() {
    if (this.gameOff.length) return;
    const sources: GameKey[] = ['heroes', 'reputations', 'places'];
    for (const k of sources) {
      let release!: () => void;
      const ready = new Promise<void>((resolve) => {
        release = resolve;
      });
      const entry: GameCache = {
        rows: this.game.get(k)?.rows ?? this.cachedRows(k),
        confirmed: false,
        ready,
        release,
      };
      this.game.set(k, entry);
      const ref =
        k === 'heroes'
          ? query(
              collection(this.firestore, 'heros'),
              where('actif', '==', true),
            )
          : collection(this.firestore, GAME_KEYS[k]);
      this.gameOff.push(
        onSnapshot(
          ref,
          { includeMetadataChanges: true },
          (snapshot) => {
            if (snapshot.metadata.hasPendingWrites) return;
            const rows = snapshot.docs
              .map((d) =>
                k === 'heroes'
                  ? { id: d.id, hero: d.data() }
                  : k === 'places'
                    ? { ...d.data(), id: d.id }
                    : d.data(),
              )
              .filter((row) => k !== 'reputations' || !!row['hero']);
            if (snapshot.metadata.fromCache) {
              if (entry.confirmed) {
                entry.confirmed = false;
                entry.ready = new Promise<void>((resolve) => {
                  entry.release = resolve;
                });
                this.gameSubscribers.forEach((fn) => fn());
              }
              // Une requête vide hors ligne n'efface jamais un cache confirmé.
              if (!entry.rows && rows.length) {
                entry.rows = rows;
                this.gameSubscribers.forEach((fn) => fn());
              }
              return;
            }
            const changed = JSON.stringify(entry.rows) !== JSON.stringify(rows),
              first = !entry.confirmed;
            if (k === 'heroes' && changed) {
              // Le cache historique contient aussi les héros inactifs : ne pas le remplacer par le sous-ensemble.
              try {
                const all = this.storage.get<any[]>(StorageKeys.HEROS);
                if (all) {
                  const active = new Map<string, any>(
                    rows.map((r) => [
                      String(r['hero'].nom || r['id']),
                      r['hero'],
                    ]),
                  );
                  // Un héros absent de la requête active peut avoir été supprimé ou désactivé.
                  // Dans ce seul cas (ou nouveau héros), une relecture complète est nécessaire.
                  if (
                    all.some((h) => h.actif && !active.has(String(h.nom))) ||
                    [...active.keys()].some(
                      (n) => !all.some((h) => String(h.nom) === n),
                    )
                  )
                    this.storage.remove(StorageKeys.HEROS);
                  else
                    this.storage.set(
                      StorageKeys.HEROS,
                      all.map((h) => active.get(String(h.nom)) ?? h),
                    );
                }
              } catch {}
            }
            entry.rows = rows;
            entry.confirmed = true;
            entry.release();
            if (changed || first) this.storeRows(k, rows);
            if (changed || first) this.gameSubscribers.forEach((fn) => fn());
          },
          () => {
            entry.confirmed = false;
            entry.release();
            this.gameSubscribers.forEach((fn) => fn());
          },
        ),
      );
    }
  }
  listenGame(next: () => void): () => void {
    clearTimeout(this.gameIdle);
    this.gameSubscribers.add(next);
    this.startGame();
    return () => {
      this.gameSubscribers.delete(next);
      // Une courte visite de la boutique / gestion ne relance pas trois lectures initiales.
      if (!this.gameSubscribers.size)
        this.gameIdle = setTimeout(() => {
          this.gameOff.forEach((f) => f());
          this.gameOff = [];
          this.game.forEach((e) => {
            e.confirmed = false;
            e.release();
          });
        }, 30000);
    };
  }
  private async gameData(
    keys: GameKey[],
    requireConfirmed = false,
  ): Promise<GameCache[]> {
    this.startGame();
    const entries = keys.map((k) => this.game.get(k)!);
    if (!requireConfirmed && entries.every((e) => e.rows !== undefined))
      return entries;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        Promise.all(entries.map((e) => e.ready)),
        new Promise<void>((r) => {
          timer = setTimeout(r, 5000);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
    return entries;
  }
  async participants(): Promise<Part[]> {
    const [heroes] = await this.gameData(['heroes'], true);
    if (!heroes.confirmed)
      throw Error(
        'Liste des héros non confirmée : réessaie après synchronisation.',
      );
    return (heroes.rows ?? []).map((d) => ({
      id: d.id,
      nom: String(d.hero.nom || d.id),
    }));
  }
  async cityInfo(
    p: Pick<AtlasPlace, 'name' | 'shopType' | 'shopRegion' | 'siteLieuId'>,
  ) {
    const [heroes, reputations, places] = await this.gameData([
      'heroes',
      'reputations',
      'places',
    ]);
    const registered = (places.rows ?? []) as LieuCarte[];
    const perId = new Map(registered.map((l) => [l.id, l]));
    const all = [
      ...LIEUX_CARTE_ORIGINE.map((l) => perId.get(l.id) ?? l),
      ...registered.filter(
        (l) => !LIEUX_CARTE_ORIGINE.some((o) => o.id === l.id),
      ),
    ].filter((l) => !l.supprime);
    const { type, region, id } = this.lieuDe(p, all);
    const team = (heroes.rows ?? []).map((d) => heroReputation(d.hero));
    const reps =
      team.length && reputations.rows
        ? ['lieu:' + id, ...(region ? ['region:' + region] : [])].map(
            (target, i) => {
              const r = this.reputation.equipe(
                reputations.rows as Reputation[],
                target,
                team,
                region || undefined,
              );
              return {
                label: i ? 'Région' : p.name,
                value: r.moyenne,
                palier: palierDe(r.moyenne).nom,
                effect: palierDe(r.moyenne).effet,
              };
            },
          )
        : [];
    return {
      type,
      region,
      id,
      heroes: team.map((h) => h.nom),
      reps,
      cached: ![heroes, reputations, places].every((e) => e.confirmed),
      heroesAvailable: !!heroes.rows,
    };
  }
  /**
   * Taille de ville, région et identifiant de réputation d'un lieu de l'atlas.
   * Le même calcul sert à la fiche du lieu et à la page Réputation.
   */
  private lieuDe(
    p: Pick<AtlasPlace, 'name' | 'shopType' | 'shopRegion' | 'siteLieuId'>,
    lieux: LieuCarte[],
  ) {
    const existing = lieux.find(
      (l: LieuCarte) =>
        key(l.nom) === key(p.name) ||
        (p.name.startsWith('Octavalis') && key(l.nom) === 'octavalis'),
    );
    const known = CITIES[key(p.name)];
    const type = p.shopType ?? (known?.[0] || existing?.type || '');
    const region = p.shopRegion ?? (known?.[1] || existing?.region || '');
    const id = p.siteLieuId || existing?.id || 'atlas-' + key(p.name);
    return { type, region, id };
  }

  /**
   * Villes visibles de l'atlas (carte du monde et capitale d'Octavalis),
   * pour la page Réputation. Une seule lecture, gardée en cache.
   */
  async villes(lieux: LieuCarte[]): Promise<VilleAtlas[]> {
    const candidats = await this.storage.charger<LieuAtlas[]>(
      CLE_VILLES,
      async () => {
        let etat = this.confirmed?.state ?? null;
        if (!etat) {
          try {
            etat = this.version((await getDoc(this.root())).data()).state;
          } catch {
            // Hors ligne : on garde l'atlas d'origine
          }
        }
        return lieuxVilles(etat);
      },
    );

    const villes = new Map<string, VilleAtlas>();
    for (const p of candidats) {
      const lieu = this.lieuDe(p, lieux);
      if (!lieu.type || villes.has(lieu.id)) continue;
      villes.set(lieu.id, { ...lieu, nom: p.name });
    }
    return [...villes.values()];
  }

  /** Relira l'atlas au prochain affichage de la page Réputation */
  oublierVilles(): void {
    this.storage.remove(CLE_VILLES);
  }

  async image(ref: string): Promise<string> {
    const match = REF.exec(ref);
    if (!match) throw Error('Référence image invalide.');
    const id = match[1];
    if (this.imageCache.has(id)) {
      const hit = this.imageCache.get(id)!;
      this.imageCache.delete(id);
      this.imageCache.set(id, hit);
      return hit;
    }
    const job = this.readImage(id).catch((e) => {
      if (this.imageCache.get(id) === job) this.imageCache.delete(id);
      throw e;
    });
    this.keepImage(id, job);
    return job;
  }
  private keepImage(id: string, job: Promise<string>) {
    this.imageCache.delete(id);
    this.imageCache.set(id, job);
    // Les autres images restent en IndexedDB, sans occuper la mémoire de la session.
    while (this.imageCache.size > 16)
      this.imageCache.delete(this.imageCache.keys().next().value!);
  }
  private async readImage(id: string): Promise<string> {
    const cached = await this.cacheRead(id),
      match = cached && DATA.exec(cached);
    if (match && (await hash(bytes(match[2]))) === id) return cached!;
    const root = doc(this.firestore, IMAGES, id);
    const manifest = (await getDoc(root)).data();
    if (
      !manifest ||
      !Number.isInteger(manifest['count']) ||
      manifest['count'] < 1 ||
      manifest['count'] > 16 ||
      !['png', 'jpeg', 'webp'].includes(manifest['mime'])
    )
      throw Error('Image non disponible.');
    const chunks = await Promise.all(
      Array.from({ length: manifest['count'] }, (_, i) =>
        getDoc(doc(root, 'chunks', String(i))),
      ),
    );
    const data = chunks.map((c) => c.data()?.['data']).join('');
    if ((await hash(bytes(data))) !== id)
      throw Error('Image incomplète ou corrompue.');
    const url = 'data:image/' + manifest['mime'] + ';base64,' + data;
    void this.cacheWrite(id, url);
    return url;
  }
  private async upload(src: string): Promise<string> {
    const m = DATA.exec(src);
    if (!m) throw Error('Image non prise en charge.');
    const raw = bytes(m[2]);
    if (raw.length > MAX_IMAGE)
      throw Error('Image trop lourde après compression (5 Mio).');
    const id = await hash(raw),
      ref = 'atlas-fs:' + id;
    const pending = this.uploads.get(id);
    if (pending) return pending;
    const job = this.uploadImage(id, ref, src, m, raw.length);
    this.uploads.set(id, job);
    try {
      return await job;
    } finally {
      this.uploads.delete(id);
    }
  }
  private async uploadImage(
    id: string,
    ref: string,
    src: string,
    m: RegExpExecArray,
    size: number,
  ): Promise<string> {
    const root = doc(this.firestore, IMAGES, id);
    const old = await getDoc(root);
    if (!old.exists()) {
      const batch = writeBatch(this.firestore);
      const count = Math.ceil(m[2].length / CHUNK);
      for (let i = 0; i < count; i++)
        batch.set(doc(root, 'chunks', String(i)), {
          data: m[2].slice(i * CHUNK, (i + 1) * CHUNK),
        });
      batch.set(root, {
        count,
        mime: m[1],
        size,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    }
    this.keepImage(id, Promise.resolve(src));
    await this.cacheWrite(id, src);
    return ref;
  }
  async save(
    state: AtlasState,
    revision: number,
    writer: string,
    closing?: string,
  ): Promise<AtlasVersion> {
    // Les images ne transitent pas dans le document de synchronisation.
    const clean = JSON.parse(JSON.stringify(state));
    if (!clean.maps?.world || clean.version !== 1)
      throw Error('Atlas invalide.');
    for (const map of Object.values(clean.maps) as any[]) {
      if (DATA.test(map.image)) map.image = await this.upload(map.image);
      else if (
        !REF.test(map.image) &&
        !/^assets\/[a-zA-Z0-9_.-]+$/.test(map.image)
      )
        throw Error('Référence image invalide.');
    }
    const payload = JSON.stringify(clean);
    if (new TextEncoder().encode(payload).length > LIMIT)
      throw Error(
        'Données de l’atlas trop volumineuses : exporte une sauvegarde.',
      );
    // Les trophées antérieurs (créés par le système historique) ne sont pas dupliqués.
    const existingTrophies = closing
      ? (
          await getDocs(
            query(
              collection(this.firestore, 'joueurs_trophes'),
              where('titre', '==', 'One does not simply walk 1000km'),
            ),
          )
        ).docs.map((d) => d.data()['code_joueur'])
      : [];
    await runTransaction(this.firestore, async (tx) => {
      const current = this.version((await tx.get(this.root())).data());
      if (current.revision !== revision)
        throw Error(
          'Conflit de modification : conserve une sauvegarde, puis recharge la version en ligne.',
        );
      const images = [
        ...new Set(
          (Object.values(clean.maps) as any[])
            .map((m) => m.image)
            .filter((ref) => REF.test(ref)),
        ),
      ];
      const prior = new Set(
        (Object.values(current.state?.maps || {}) as any[]).map((m) => m.image),
      );
      // Le nettoyage vérifie lui-même les références dans une transaction. Seules les nouvelles références sont à vérifier.
      const verified = await Promise.all(
        images
          .filter((ref) => !prior.has(ref))
          .map((ref) => tx.get(doc(this.firestore, IMAGES, REF.exec(ref)![1]))),
      );
      if (verified.some((v) => !v.exists()))
        throw Error(
          'Une image a été archivée ou supprimée : recharge avant de sauvegarder.',
        );
      if (closing) {
        const t = current.state?.trip;
        if (!t || t.id !== closing || clean.trip !== null)
          throw Error('Déplacement modifié ou déjà clos.');
        const receipt = doc(this.firestore, TRIPS, closing);
        if ((await tx.get(receipt)).exists())
          throw Error('Trajet déjà comptabilisé.');
        const people = Array.isArray(t.participants)
          ? (t.participants as Part[])
          : [];
        const refs = [...new Set(people.map((p) => p.id))].map((id) =>
          doc(this.firestore, 'heros', id),
        );
        const hs = await Promise.all(refs.map((r) => tx.get(r)));
        const physical = this.travelKm(t);
        const winners = new Set<string>();
        const updated = hs
          .filter((h) => h.exists() && physical > 0)
          .map((h) => {
            const v = h.data()!,
              km = Math.round(((Number(v['km']) || 0) + physical) * 100) / 100;
            if (
              km >= 1000 &&
              typeof v['code_joueur'] === 'string' &&
              !existingTrophies.includes(v['code_joueur'])
            )
              winners.add(v['code_joueur']);
            return { ref: h.ref, km };
          });
        const trophies = Array.from(winners).map((j) => ({
          j,
          ref: doc(
            this.firestore,
            'joueurs_trophes',
            'atlas-km1000-' + encodeURIComponent(j),
          ),
        }));
        const trophyDocs = await Promise.all(
          trophies.map((t) => tx.get(t.ref)),
        );
        updated.forEach((h) => tx.update(h.ref, { km: h.km }));
        trophies.forEach((t, i) => {
          if (!trophyDocs[i].exists())
            tx.set(t.ref, {
              titre: 'One does not simply walk 1000km',
              code_joueur: t.j,
            });
        });
        tx.set(receipt, {
          km: physical,
          participants: people,
          closedAt: serverTimestamp(),
        });
      }
      tx.set(this.root(), {
        state: payload,
        revision: revision + 1,
        writer,
        updatedAt: serverTimestamp(),
      });
    });
    if (closing) this.invalidateTripStats();
    const version = { revision: revision + 1, state: clean, writer };
    if (!this.confirmed || this.confirmed.revision < version.revision)
      this.remember(version);
    return version;
  }
  private travelKm(t: Trip): number {
    const route = t.route;
    if (!Array.isArray(route) || route.length < 2 || !Array.isArray(t.rolls))
      return 0;
    const last = route[route.length - 1];
    const effort = Math.min(
      Number(last.cost),
      Number(t.totalKm),
      t.rolls.reduce(
        (sum: number, n: number) =>
          sum + Math.max(0, Math.min(20, Number(n) || 0)),
        0,
      ),
    );
    if (!Number.isFinite(effort) || effort <= 0) return 0;
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1],
        b = route[i];
      if (effort <= b.cost) {
        const f = (effort - a.cost) / (b.cost - a.cost || 1);
        return Math.round(Math.max(0, a.km + (b.km - a.km) * f) * 100) / 100;
      }
    }
    return Math.round(Number(last.km) * 100) / 100;
  }
  private invalidateTripStats() {
    this.storage.remove(StorageKeys.HEROS);
    this.storage.remove(StorageKeys.TROPHES);
    // Les listes de trophées sont aussi mises en cache par joueur.
    if (typeof localStorage !== 'undefined')
      Object.keys(localStorage)
        .filter((k) => k.startsWith(StorageKeys.TROPHES + '_'))
        .forEach((k) => this.storage.remove(k));
  }
  async published(state: AtlasState): Promise<Record<string, string>> {
    const result: Record<string, string> = {};
    const refs = [
      ...new Set(
        (Object.values(state.maps) as any[])
          .map((m) => m.image)
          .filter((x) => REF.test(x)),
      ),
    ];
    for (const ref of refs) {
      const id = REF.exec(ref)![1];
      // Vérifier le fichier publié et son empreinte avant de changer la référence.
      const data = await this.image(ref),
        m = DATA.exec(data)!,
        ext = m[1] === 'jpeg' ? 'jpg' : m[1];
      const filename = 'import-' + id + '.' + ext;
      try {
        const r = await fetch('assets/atlas/assets/' + filename, {
          cache: 'no-store',
        });
        if (r.ok && (await hash(new Uint8Array(await r.arrayBuffer()))) === id)
          result[ref] = 'assets/' + filename;
      } catch {
        /* pas publié */
      }
    }
    return result;
  }
  async cleanup(refs: string[]) {
    for (const ref of refs) {
      const m = REF.exec(ref);
      if (!m) continue;
      const root = doc(this.firestore, IMAGES, m[1]);
      await runTransaction(this.firestore, async (tx) => {
        const current = this.version((await tx.get(this.root())).data());
        if (
          (Object.values(current.state?.maps || {}) as any[]).some(
            (x) => x.image === ref,
          )
        )
          return;
        const manifest = (await tx.get(root)).data();
        if (!manifest) return;
        for (let i = 0; i < manifest['count']; i++)
          tx.delete(doc(root, 'chunks', String(i)));
        tx.delete(root);
      });
      // Le contenu identifié par SHA-256 reste valable dans le cache local.
    }
  }
}
