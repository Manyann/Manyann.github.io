import { Injectable, NgZone, inject } from '@angular/core';
import { Subject } from 'rxjs';
import {
  AtlasInteractifService,
  AtlasVersion,
} from '../../app/services/atlas-interactif.service';
import { AtlasState } from './atlas.models';
import { initialAtlas, parseAtlas } from './atlas-state';
import { assetUrl } from './atlas-images';

@Injectable()
export class AtlasSessionService {
  private backend = inject(AtlasInteractifService);
  private zone = inject(NgZone);
  state: AtlasState = initialAtlas();
  ready = false;
  blocked = false;
  status = 'Connexion…';
  private revision = 0;
  private writer = '';
  private pending = 0;
  private dirty = false;
  private timer?: ReturnType<typeof setTimeout>;
  private queue: Promise<boolean> = Promise.resolve(true);
  private remote?: AtlasVersion;
  private off?: () => void;
  readonly changes = new Subject<void>();
  readonly gameChanges = new Subject<void>();
  private gameOff?: () => void;
  private images = new Map<string, Promise<string>>();
  start() {
    this.writer = crypto.randomUUID();
    this.off = this.backend.listen(
      (v) => this.zone.run(() => this.receive(v)),
      (e) =>
        this.zone.run(() => {
          this.status = 'Connexion Firestore : ' + this.error(e);
          this.changes.next();
        }),
    );
    this.gameOff = this.backend.listenGame(() =>
      this.zone.run(() => this.gameChanges.next()),
    );
  }
  stop() {
    if (this.dirty && this.ready && !this.blocked) void this.flush();
    this.off?.();
    this.gameOff?.();
  }
  error(e: unknown) {
    return e instanceof Error ? e.message : String(e);
  }
  private receive(v: AtlasVersion) {
    if (this.ready && (v.cached || v.revision <= this.revision)) return;
    if (this.pending || this.dirty) {
      if (!this.remote || v.revision > this.remote.revision) this.remote = v;
      return;
    }
    try {
      const fresh = v.state ? parseAtlas(v.state) : initialAtlas();
      this.state = fresh;
      this.revision = v.revision;
      this.ready = !v.cached;
      this.status = v.cached
        ? 'Cache local — en attente de synchronisation'
        : 'Synchronisé';
      this.changes.next();
    } catch (e) {
      this.status = 'Données incompatibles : ' + this.error(e);
      this.changes.next();
    }
  }
  edit() {
    if (!this.ready || this.blocked) return;
    this.dirty = true;
    this.status = 'Enregistrement…';
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), 350);
  }
  async flush(closeId?: string): Promise<boolean> {
    if (!this.ready || this.blocked) return false;
    clearTimeout(this.timer);
    this.timer = undefined;
    if (!this.dirty && !closeId) return this.queue;
    const snapshot = structuredClone(this.state);
    this.dirty = false;
    this.pending++;
    this.status = 'Enregistrement en ligne…';
    this.queue = this.queue
      .then(async () => {
        if (this.blocked) return false;
        try {
          const v = await this.backend.save(
            snapshot,
            this.revision,
            this.writer,
            closeId,
          );
          this.revision = v.revision;
          const saved = parseAtlas(v.state);
          for (const [id, m] of Object.entries(saved.maps))
            if (
              this.state.maps[id]?.image === snapshot.maps[id]?.image &&
              m.image !== snapshot.maps[id].image
            ) {
              this.images.set(
                m.image,
                Promise.resolve(snapshot.maps[id].image),
              );
              this.state.maps[id].image = m.image;
            }
          this.status = this.dirty ? 'Enregistrement…' : 'Synchronisé';
          return true;
        } catch (e) {
          this.blocked = true;
          this.status =
            'Non enregistré — ' +
            this.error(e) +
            ' Exporte une sauvegarde puis recharge.';
          return false;
        }
      })
      .finally(() => {
        this.pending--;
        if (!this.pending && !this.dirty && !this.blocked && this.remote) {
          const r = this.remote;
          this.remote = undefined;
          if (r.revision > this.revision) this.receive(r);
        }
        this.changes.next();
      });
    return this.queue;
  }
  image(ref: string): Promise<string> {
    if (!ref.startsWith('atlas-fs:')) return Promise.resolve(assetUrl(ref));
    let p = this.images.get(ref);
    if (!p) {
      p = this.backend.image(ref).catch((e) => {
        this.images.delete(ref);
        throw e;
      });
      this.images.set(ref, p);
      while (this.images.size > 16)
        this.images.delete(this.images.keys().next().value!);
    }
    return p;
  }
  participants() {
    return this.backend.participants();
  }
  cityInfo(p: Parameters<AtlasInteractifService['cityInfo']>[0]) {
    return this.backend.cityInfo(p);
  }
  published() {
    return this.backend.published(this.state);
  }
  cleanup(refs: string[]) {
    return this.backend.cleanup(refs);
  }
}
