import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  ViewEncapsulation,
  inject,
  PLATFORM_ID,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AtlasMapComponent } from './atlas-map.component';
import { AtlasDetailComponent, CityInfo } from './atlas-detail.component';
import { AtlasTravelComponent } from './atlas-travel.component';
import { AtlasSessionService } from './atlas-session.service';
import {
  AtlasPlace,
  Destination,
  MapAction,
  Point,
  RouteMode,
  RoutePoint,
  Trip,
} from './atlas.models';
import { ATLAS_INITIAL } from './atlas-data';
import {
  findPath,
  mapPublic,
  placePublic,
  publicFacts,
  mapReaches,
  officialPlace,
  parseAtlas,
  upgradeAtlasMaps,
  uid,
  nameKey,
} from './atlas-state';
import {
  distanceKm,
  formatDistance,
  paint,
  planRoute,
  positionAt,
  routeEffort,
  TERRAIN_TYPES,
  TERRAIN_W,
  TERRAIN_H,
  travelCost,
  tripDone,
  tripPoint,
  tripRoute,
} from './atlas-terrain';
import {
  assetUrl,
  compressedImage,
  download,
  makeZip,
  playerHtml,
} from './atlas-images';

type Upload =
  | { kind: 'new'; name: string }
  | { kind: 'replace'; id: string }
  | { kind: 'link'; mapId: string; markerId: string; name: string }
  | { kind: 'level'; parentId: string; name: string; hidden: boolean };
type Dialog = 'help' | 'maps' | 'levels' | 'export' | null;
@Component({
  selector: 'app-carte-interactive',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AtlasMapComponent,
    AtlasDetailComponent,
    AtlasTravelComponent,
  ],
  providers: [AtlasSessionService],
  templateUrl: './carte-interactive.component.html',
  encapsulation: ViewEncapsulation.None,
})
export class CarteInteractiveComponent implements AfterViewInit, OnDestroy {
  readonly session = inject(AtlasSessionService);
  private platform = inject(PLATFORM_ID);
  private router = inject(Router);
  @ViewChild(AtlasMapComponent) mapView?: AtlasMapComponent;
  @ViewChild('imageInput') imageInput!: ElementRef<HTMLInputElement>;
  @ViewChild('backupInput') backupInput!: ElementRef<HTMLInputElement>;
  private subscriptions = new Subscription();
  private imageToken = 0;
  private previewToken = 0;
  private cityToken = 0;
  private lastImage = '';
  private lastPreview = '';
  private upload?: Upload;
  mj = false;
  path = ['world'];
  levelId: string | null = null;
  selectedId?: string;
  action: MapAction = null;
  destination: Destination | null = null;
  mapSrc = assetUrl(ATLAS_INITIAL.maps['world'].image);
  previewSrc = '';
  marks = true;
  browse = false;
  search = '';
  dialog: Dialog = null;
  city: CityInfo | null = null;
  cityError = false;
  routeMode: RouteMode = 'direct';
  tripOpen = true;
  feedback = '';
  closing = false;
  terrainOpen = false;
  terrainTypes = TERRAIN_TYPES;
  brush = 4;
  terrainChoice = 4;
  paintVersion = 0;
  terrainUndo: number[] | null = null;
  private lastPaint?: Point;
  mapSelect = 'world';
  mapTitle = '';
  newName = '';
  levelHidden = false;
  exportStatus = '';
  busy = false;
  confirmation: { title: string; message: string; run: () => void } | null =
    null;
  get state() {
    return this.session.state;
  }
  get maps() {
    return this.state.maps;
  }
  get groupId() {
    return this.path.at(-1)!;
  }
  get activeId() {
    return this.levelId || this.groupId;
  }
  get map() {
    return this.maps[this.activeId] || this.maps['world'];
  }
  get group() {
    return this.maps[this.groupId] || this.maps['world'];
  }
  get worldMap() {
    return this.activeId === 'world';
  }
  get canEdit() {
    return this.mj && this.session.ready && !this.session.blocked;
  }
  get places() {
    return this.map.places.filter((p) => this.mj || placePublic(this.state, p));
  }
  get hiddenIds() {
    return this.map.places
      .filter((p) => !placePublic(this.state, p))
      .map((p) => p.id);
  }
  get selected() {
    return this.places.find((p) => p.id === this.selectedId);
  }
  get child() {
    const p = this.selected;
    return p?.child &&
      this.maps[p.child] &&
      (this.mj || (!p.hideLink && mapPublic(this.state, p.child)))
      ? p.child
      : null;
  }
  get facts() {
    return this.selected
      ? publicFacts(this.state, this.selected).filter((f) => !!f.label)
      : [];
  }
  get links() {
    return Object.entries(this.maps)
      .filter(
        ([id]) => id !== 'world' && !mapReaches(this.maps, id, this.activeId),
      )
      .map(([id, m]) => ({ id, name: m.name }));
  }
  get hasOfficial() {
    const p = this.selected,
      o = p ? officialPlace(p) : null;
    return !!o && o.child !== p?.child;
  }
  get cityApplicable() {
    return (
      !!this.selected &&
      (this.worldMap || this.selected.child === 'capital-octavalis')
    );
  }
  get cityDistance() {
    return this.worldMap && this.state.party && this.selected
      ? formatDistance(distanceKm(this.state.party, this.selected))
      : '';
  }
  get levels() {
    return (this.group.levels || []).filter(
      (id) => this.maps[id] && (this.mj || mapPublic(this.state, id)),
    );
  }
  get levelIds() {
    return [this.groupId, ...this.levels];
  }
  get allMaps() {
    return Object.entries(this.maps).map(([id, m]) => ({
      id,
      name: m.name,
      hidden: m.hidden,
    }));
  }
  get list() {
    const q = nameKey(this.search);
    return this.places
      .filter((p) => nameKey(p.name).includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }
  get trip(): Trip | null {
    const t = this.state.trip;
    if (!t) return null;
    if (!this.mj && t.markerId) {
      const p = this.maps['world'].places.find((p) => p.id === t.markerId);
      if (!p || !placePublic(this.state, p)) return null;
    }
    return t;
  }
  get route(): Point[] {
    if (!this.worldMap || !this.state.party) return [];
    if (this.trip) return tripRoute(this.trip);
    return this.destination?.route === null
      ? []
      : this.destination?.route ||
          (this.destination ? [this.state.party, this.destination] : []);
  }
  get covered(): RoutePoint[] {
    const t = this.trip;
    if (!t || !this.worldMap) return [];
    const r = tripRoute(t),
      effort = routeEffort(t);
    return [...r.filter((p) => p.cost <= effort), positionAt(r, effort)];
  }
  get routeEnd() {
    return this.worldMap ? this.trip?.end || this.destination : null;
  }
  get summary() {
    if (!this.worldMap || !this.destination || !this.state.party || this.trip)
      return '';
    const r = this.destination.route;
    if (r === null)
      return (
        'Vers ' +
        this.destination.name +
        ' · ' +
        (this.routeMode === 'direct'
          ? 'Trajet direct infranchissable. Essaie le mode automatique.'
          : 'Aucun itinéraire praticable.')
      );
    return (
      'Vers ' +
      this.destination.name +
      ' · ' +
      formatDistance(
        r ? r.at(-1)!.km : distanceKm(this.state.party, this.destination),
      ) +
      (r ? ' · ' + travelCost(r) + ' pts' : ' · À vol d’oiseau')
    );
  }
  get hint() {
    return this.action
      ? (
          {
            add: 'Clique sur la carte pour placer le nouveau marqueur.',
            move: 'Clique sur le nouvel emplacement.',
            party: 'Clique pour placer le groupe.',
            measure: 'Clique sur la destination à mesurer.',
            trip: 'Clique sur la destination du groupe.',
            terrain: 'Peins les terrains sur la carte.',
          } as const
        )[this.action]
      : '';
  }
  ngAfterViewInit() {
    if (!isPlatformBrowser(this.platform)) return;
    this.subscriptions.add(
      this.session.changes.subscribe(() => this.remoteChanged()),
    );
    this.subscriptions.add(
      this.session.gameChanges.subscribe(() => {
        if (this.cityApplicable) void this.refreshCity();
      }),
    );
    this.session.start();
    this.refreshImage();
  }
  ngOnDestroy() {
    this.subscriptions.unsubscribe();
    this.session.stop();
  }
  private remoteChanged() {
    let path = this.path.filter((id) => !!this.maps[id]);
    if (!this.mj) {
      const i = path.findIndex((id) => !mapPublic(this.state, id));
      if (i >= 0) path = path.slice(0, i);
    }
    this.path = path.length ? path : ['world'];
    if (
      this.levelId &&
      (!this.maps[this.levelId] || !this.levels.includes(this.levelId))
    )
      this.levelId = null;
    if (this.selectedId && !this.selected) this.closeDetail();
    if (
      !this.mj &&
      this.destination?.markerId &&
      !this.places.some((p) => p.id === this.destination?.markerId)
    )
      this.destination = null;
    this.routeChanged();
    this.refreshImage();
    this.refreshPreview();
  }
  private refreshImage() {
    const ref = this.map.image;
    if (ref === this.lastImage) return;
    this.lastImage = ref;
    const token = ++this.imageToken;
    void this.session
      .image(ref)
      .then((v) => {
        if (token === this.imageToken) this.mapSrc = v;
      })
      .catch(() => {
        if (token === this.imageToken) this.mapSrc = '';
      });
  }
  private refreshPreview() {
    const ref = this.child ? this.maps[this.child].image : '';
    if (ref === this.lastPreview) return;
    this.lastPreview = ref;
    const token = ++this.previewToken;
    this.previewSrc = '';
    if (ref)
      void this.session
        .image(ref)
        .then((src) => {
          if (token === this.previewToken) this.previewSrc = src;
        })
        .catch(() => {});
  }
  async refreshCity() {
    if (!this.cityApplicable || !this.selected) return;
    const token = ++this.cityToken;
    this.cityError = false;
    try {
      const info = await this.session.cityInfo(this.selected);
      if (token === this.cityToken) this.city = info;
    } catch {
      if (token === this.cityToken) this.cityError = true;
    }
  }
  closeDetail() {
    this.selectedId = undefined;
    this.action = null;
    this.city = null;
    this.cityToken++;
    this.refreshPreview();
  }
  navigate() {
    this.selectedId = undefined;
    this.city = null;
    this.cityToken++;
    this.browse = false;
    this.search = '';
    this.destination = null;
    this.action = null;
    this.terrainOpen = false;
    this.refreshImage();
    this.refreshPreview();
    this.mapView?.fit();
  }
  world() {
    this.path = ['world'];
    this.levelId = null;
    this.navigate();
  }
  crumb(i: number) {
    this.path = this.path.slice(0, i + 1);
    this.levelId = null;
    this.navigate();
  }
  floor(id: string) {
    if (id === this.groupId || this.levels.includes(id)) {
      this.levelId = id === this.groupId ? null : id;
      this.navigate();
    }
  }
  openChild(id: string) {
    if (
      !this.maps[id] ||
      this.path.includes(id) ||
      (!this.mj && !mapPublic(this.state, id))
    )
      return;
    this.path.push(id);
    this.levelId = null;
    this.navigate();
  }
  openMap(id: string) {
    if (!this.canEdit || !this.maps[id]) return;
    const found = findPath(this.maps, id);
    const parent = Object.keys(this.maps).find(
      (key) => key !== id && this.maps[key].levels?.includes(id),
    );
    this.path = found?.path || (parent ? ['world', parent] : ['world', id]);
    this.levelId = found?.level || (parent ? id : null);
    this.dialog = null;
    this.navigate();
  }
  switchMode() {
    if (!this.session.ready) return;
    if (this.mj) {
      void this.session.flush();
      this.mj = false;
      this.dialog = null;
      this.confirmation = null;
      this.world();
    } else {
      this.mj = true;
      this.closeDetail();
    }
  }
  select(p: AtlasPlace, focus = false) {
    if (!this.mj && !placePublic(this.state, p)) return;
    if (
      this.action === 'party' ||
      this.action === 'measure' ||
      this.action === 'trip'
    ) {
      this.handlePoint(p, p);
      return;
    }
    this.action = null;
    this.selectedId = p.id;
    this.browse = false;
    this.city = null;
    this.refreshPreview();
    if (this.cityApplicable) void this.refreshCity();
    if (this.worldMap && this.state.party && !this.trip)
      this.setDestination(p, p);
    if (focus) this.mapView?.focus(p);
  }
  empty() {
    this.browse = false;
    this.closeDetail();
    this.destination = null;
  }
  setAction(a: MapAction) {
    if (a !== 'measure' && !this.canEdit) return;
    const previous = this.action;
    if (a === 'add' || a === 'party' || a === 'trip' || a === 'measure')
      this.closeDetail();
    this.action = previous === a ? null : a;
  }
  handlePoint(pt: Point, p?: AtlasPlace) {
    const a = this.action;
    if (a === 'measure') {
      this.setDestination(pt, p);
      this.action = null;
      return;
    }
    if (!this.canEdit) return;
    if (a === 'party' && !this.state.trip) {
      this.state.party = { x: pt.x, y: pt.y };
      this.destination = null;
      this.changed();
    }
    if (a === 'trip') {
      void this.startTrip(pt, p);
      return;
    }
    if (a === 'add') {
      const marker: AtlasPlace = {
        id: uid(),
        name: 'Nouveau lieu',
        type: 'Lieu-dit',
        x: pt.x,
        y: pt.y,
        w: 0.04,
        h: 0.04,
        child: null,
        hidden: false,
        description: '',
        secret: '',
        facts: [],
        hideLink: false,
      };
      this.map.places.push(marker);
      this.selectedId = marker.id;
      this.changed();
    }
    if (a === 'move' && this.selected) {
      this.selected.x = pt.x;
      this.selected.y = pt.y;
      this.changed();
    }
    this.action = null;
  }
  changed() {
    if (!this.canEdit) return;
    this.session.edit();
    this.refreshPreview();
    if (this.destination?.markerId) {
      const p = this.maps['world'].places.find(
        (p) => p.id === this.destination!.markerId,
      );
      if (p) {
        if (p.x !== this.destination.x || p.y !== this.destination.y)
          this.setDestination(p, p);
        else this.destination.name = p.name;
      } else this.destination = null;
    }
  }
  deleteMarker() {
    const p = this.selected,
      id = this.activeId;
    if (!p || !this.canEdit) return;
    this.confirm(
      'Supprimer le marqueur ?',
      'Supprimer définitivement « ' +
        p.name +
        ' » ? La carte associée restera disponible.',
      () => {
        if (!this.canEdit) return;
        const m = this.maps[id];
        if (m) m.places = m.places.filter((x) => x.id !== p.id);
        this.closeDetail();
        this.changed();
        void this.session.flush();
      },
    );
  }
  confirm(title: string, message: string, run: () => void) {
    this.confirmation = { title, message, run };
  }
  confirmYes() {
    const fn = this.confirmation?.run;
    this.confirmation = null;
    fn?.();
  }
  official() {
    const p = this.selected,
      o = p ? officialPlace(p) : null;
    if (!p || !o?.child || !this.canEdit) return;
    if (!this.maps[o.child])
      this.maps[o.child] = structuredClone(ATLAS_INITIAL.maps[o.child]);
    p.child = o.child;
    this.changed();
  }
  toggleHidden() {
    if (this.canEdit && !this.worldMap) {
      this.map.hidden = !this.map.hidden;
      this.changed();
    }
  }
  setDestination(pt: Point, p?: AtlasPlace) {
    if (!this.state.party) return;
    this.destination = {
      x: pt.x,
      y: pt.y,
      name: p?.name || 'Point choisi',
      markerId: p?.id || null,
      route: this.mj
        ? planRoute(this.state.party, pt, this.state.terrain, this.routeMode)
        : undefined,
    };
  }
  routeChanged() {
    if (this.destination && this.state.party)
      this.destination.route = this.mj
        ? planRoute(
            this.state.party,
            this.destination,
            this.state.terrain,
            this.routeMode,
          )
        : undefined;
  }
  clearParty() {
    if (this.canEdit && !this.state.trip) {
      this.state.party = null;
      this.destination = null;
      this.action = null;
      this.changed();
    }
  }
  toggleTerrain() {
    if (!this.canEdit) return;
    this.terrainOpen = !this.terrainOpen;
    if (this.terrainOpen) {
      this.closeDetail();
      this.action = 'terrain';
    } else if (this.action === 'terrain') this.action = null;
  }
  stroke(e: { point: Point; start: boolean }) {
    if (!this.canEdit || !this.terrainOpen) return;
    if (e.start) {
      this.terrainUndo = this.state.terrain.cells.slice();
      this.lastPaint = undefined;
    }
    const p = e.point,
      a = this.lastPaint;
    if (a) {
      const n = Math.max(
        1,
        Math.ceil(
          Math.hypot((p.x - a.x) * TERRAIN_W, (p.y - a.y) * TERRAIN_H) * 2,
        ),
      );
      for (let i = 1; i <= n; i++)
        paint(
          this.state.terrain,
          { x: a.x + ((p.x - a.x) * i) / n, y: a.y + ((p.y - a.y) * i) / n },
          this.terrainChoice,
          this.brush,
        );
    } else paint(this.state.terrain, p, this.terrainChoice, this.brush);
    this.lastPaint = p;
    this.paintVersion++;
  }
  strokeEnd() {
    this.lastPaint = undefined;
    this.changed();
    this.routeChanged();
  }
  undoTerrain() {
    if (this.canEdit && this.terrainUndo) {
      this.state.terrain.cells = this.terrainUndo;
      this.terrainUndo = null;
      this.paintVersion++;
      this.changed();
      this.routeChanged();
    }
  }
  cost(i: number, n: number) {
    if (
      this.canEdit &&
      !TERRAIN_TYPES[i]?.blocked &&
      TERRAIN_TYPES[i] &&
      Number.isFinite(n) &&
      n >= 0.25 &&
      n <= 10
    ) {
      this.state.terrain.costs[i] = n;
      this.changed();
      this.routeChanged();
    }
  }
  toggleTrip() {
    if (this.trip) {
      this.tripOpen = !this.tripOpen;
      return;
    }
    if (!this.canEdit || this.state.trip || !this.state.party) return;
    this.terrainOpen = false;
    if (this.destination) {
      const d = this.destination;
      void this.startTrip(
        d,
        this.maps['world'].places.find((p) => p.id === d.markerId),
      );
    } else this.setAction('trip');
  }
  async startTrip(pt: Point, p?: AtlasPlace) {
    if (
      !this.canEdit ||
      !this.state.party ||
      this.state.trip ||
      this.closing ||
      distanceKm(this.state.party, pt) < 0.001
    )
      return;
    // Afficher le refus du trajet avant toute lecture ou écriture de session.
    this.setDestination(pt, p);
    if (this.destination?.route === null) return;
    this.closing = true;
    try {
      const participants = await this.session.participants();
      if (
        !this.canEdit ||
        this.state.trip ||
        !this.state.party ||
        !this.worldMap
      )
        return;
      const start = { ...this.state.party },
        route = planRoute(start, pt, this.state.terrain, this.routeMode);
      if (!route) {
        this.setDestination(pt, p);
        return;
      }
      this.state.trip = {
        id: uid(),
        participants,
        start,
        end: { x: pt.x, y: pt.y },
        totalKm: travelCost(route),
        rolls: [],
        name: p?.name || 'Point choisi',
        markerId: p?.id || null,
        route,
        mode: this.routeMode,
      };
      this.tripOpen = true;
      this.terrainOpen = false;
      this.destination = null;
      this.closeDetail();
      this.feedback = '';
      this.changed();
      await this.session.flush();
    } catch (e) {
      this.feedback = this.session.error(e);
      this.session.status = this.feedback;
    } finally {
      this.closing = false;
    }
  }
  roll(n: number) {
    const t = this.state.trip;
    if (
      !this.canEdit ||
      this.closing ||
      !t ||
      tripDone(t) >= t.totalKm ||
      !Number.isInteger(n) ||
      n < 1 ||
      n > 20
    )
      return;
    const left = t.totalKm - tripDone(t);
    t.rolls.push(n);
    this.state.party = tripPoint(t);
    this.feedback =
      n > left
        ? 'Arrivée ! ' + (n - left) + ' points excédentaires ignorés.'
        : '+' + n + ' points utilisés.';
    this.changed();
    void this.session.flush();
  }
  undoRoll() {
    const t = this.state.trip;
    if (!this.canEdit || this.closing || !t?.rolls.length) return;
    t.rolls.pop();
    this.state.party = tripPoint(t);
    this.feedback = 'Dernier lancer annulé.';
    this.changed();
    void this.session.flush();
  }
  async endTrip() {
    if (!this.canEdit || this.closing || !this.state.trip) return;
    this.closing = true;
    try {
      if (!(await this.session.flush())) return;
      const t = this.state.trip;
      if (!t) return;
      this.state.trip = null;
      this.destination = null;
      this.changed();
      if (await this.session.flush(t.id || undefined)) {
        this.tripOpen = false;
        this.feedback = '';
      } else this.state.trip = t;
    } finally {
      this.closing = false;
    }
  }
  manageMaps() {
    this.mapSelect = this.activeId;
    this.mapTitle = this.map.name;
    this.newName = '';
    this.dialog = 'maps';
  }
  manageLevels() {
    this.newName = '';
    this.levelHidden = false;
    this.dialog = 'levels';
  }
  renameMap() {
    if (this.canEdit && this.mapTitle.trim()) {
      this.map.name = this.mapTitle.trim();
      this.changed();
      this.dialog = null;
    }
  }
  renameLevel(id: string, name: string) {
    if (!this.canEdit || !name.trim()) return;
    if (id === this.groupId) this.group.levelName = name.trim();
    else if (this.levels.includes(id)) this.maps[id].name = name.trim();
    this.changed();
  }
  moveLevel(id: string, delta: number) {
    if (!this.canEdit) return;
    const a = this.group.levels || [],
      i = a.indexOf(id),
      j = i + delta;
    if (i >= 0 && j >= 0 && j < a.length) {
      [a[i], a[j]] = [a[j], a[i]];
      this.changed();
    }
  }
  removeLevel(id: string) {
    const parent = this.groupId;
    if (!this.canEdit || id === parent || !this.group.levels?.includes(id))
      return;
    const shared = Object.entries(this.maps).some(
      ([k, m]) =>
        (k !== parent && m.levels?.includes(id)) ||
        m.places.some((p) => p.child === id),
    );
    this.confirm(
      'Supprimer le niveau ?',
      shared
        ? 'Retirer ce niveau ? La carte restera disponible ailleurs.'
        : 'Supprimer définitivement « ' +
            this.maps[id].name +
            ' » et ses marqueurs ?',
      () => {
        if (!this.canEdit) return;
        const m = this.maps[parent];
        if (!m?.levels?.includes(id)) return;
        m.levels = m.levels.filter((l) => l !== id);
        if (!shared) delete this.maps[id];
        if (this.levelId === id) {
          this.levelId = null;
          this.navigate();
        }
        this.changed();
        void this.session.flush();
      },
    );
  }
  chooseImage(target: Upload) {
    if (!this.canEdit) return;
    this.upload = target;
    this.imageInput.nativeElement.click();
  }
  linkImage() {
    const p = this.selected;
    if (p)
      this.chooseImage({
        kind: 'link',
        mapId: this.activeId,
        markerId: p.id,
        name: p.name || 'Carte',
      });
  }
  newLevel() {
    if (this.newName.trim())
      this.chooseImage({
        kind: 'level',
        parentId: this.groupId,
        name: this.newName.trim(),
        hidden: this.levelHidden,
      });
  }
  async importImage(e: Event) {
    const input = e.target as HTMLInputElement,
      file = input.files?.[0],
      target = this.upload;
    input.value = '';
    this.upload = undefined;
    if (!file || !target || !this.canEdit) return;
    try {
      const image = await compressedImage(file);
      if (!this.canEdit) return;
      if (target.kind === 'replace') {
        if (!this.maps[target.id]) return;
        this.maps[target.id].image = image;
        this.refreshImage();
      } else {
        const id = 'map-' + uid();
        this.maps[id] = { name: target.name, image, places: [] };
        if (target.kind === 'level') {
          const parent = this.maps[target.parentId];
          if (!parent) {
            delete this.maps[id];
            return;
          }
          this.maps[id].hidden = target.hidden;
          parent.levelName ??= parent.name;
          (parent.levels ??= []).push(id);
          this.openMap(id);
        } else if (target.kind === 'link') {
          const p = this.maps[target.mapId]?.places.find(
            (p) => p.id === target.markerId,
          );
          if (!p) {
            delete this.maps[id];
            return;
          }
          p.child = id;
          p.hideLink = false;
        } else this.openMap(id);
      }
      this.changed();
      await this.session.flush();
    } catch (err) {
      this.session.status = this.session.error(err);
    }
  }
  async heroes() {
    if (!this.mj || (await this.session.flush()))
      await this.router.navigate(['/gestion']);
  }
  async shop(info: CityInfo) {
    if (!this.mj || (await this.session.flush()))
      await this.router.navigate(['/in-game/shop'], {
        queryParams: { ville: info.type, region: info.region || null },
      });
  }
  async backup() {
    await this.exportJob(async () => {
      const s = structuredClone(this.state);
      for (const m of Object.values(s.maps))
        if (m.image.startsWith('atlas-fs:'))
          m.image = await this.session.image(m.image);
      download(
        new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }),
        'atlas-jdr-sauvegarde-mj.json',
      );
      return 'Sauvegarde MJ préparée. Ne la partage pas avec les joueurs.';
    });
  }
  async playerExport() {
    await this.exportJob(async () => {
      download(
        new Blob([await playerHtml(this.state, (r) => this.session.image(r))], {
          type: 'text/html',
        }),
        'atlas-jdr-joueurs.html',
      );
      return 'Atlas joueur préparé.';
    });
  }
  async restore(e: Event) {
    const input = e.target as HTMLInputElement,
      file = input.files?.[0];
    input.value = '';
    if (!file || !this.canEdit) return;
    try {
      const s = parseAtlas(JSON.parse(await file.text()));
      this.confirm(
        'Restaurer la sauvegarde ?',
        'Remplacer la totalité des cartes et marqueurs actuels ?',
        () => {
          void this.restoreState(s);
        },
      );
    } catch (err) {
      this.exportStatus = this.session.error(err);
    }
  }
  private async restoreState(s: ReturnType<typeof parseAtlas>) {
    if (!this.canEdit) return;
    await this.exportJob(async () => {
      for (const m of Object.values(s.maps))
        if (m.image.startsWith('data:') && m.image.length > 6.8 * 1024 * 1024)
          m.image = await compressedImage(await (await fetch(m.image)).blob());
      upgradeAtlasMaps(s);
      this.session.state = s;
      this.terrainUndo = null;
      this.changed();
      if (await this.session.flush()) {
        this.dialog = null;
        this.world();
        return 'Sauvegarde restaurée.';
      }
      throw Error(this.session.status);
    });
  }
  private async exportJob(fn: () => Promise<string>) {
    if (this.busy) return;
    this.busy = true;
    this.exportStatus = 'Préparation…';
    try {
      this.exportStatus = await fn();
    } catch (e) {
      this.exportStatus = this.session.error(e);
    } finally {
      this.busy = false;
    }
  }
  async archive() {
    await this.exportJob(async () => {
      if (!(await this.session.flush()))
        throw Error('Sauvegarde en ligne requise.');
      const refs = [
        ...new Set(
          Object.values(this.maps)
            .map((m) => m.image)
            .filter((r) => r.startsWith('atlas-fs:')),
        ),
      ];
      const files: { name: string; bytes: Uint8Array }[] = [],
        manifest = [];
      for (const ref of refs) {
        const data = await this.session.image(ref),
          m = /^data:image\/(png|jpeg|webp);base64,(.+)$/.exec(data);
        if (!m) throw Error('Image invalide.');
        const filename =
          'import-' + ref.slice(9) + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]);
        files.push({
          name: 'src/assets/atlas/assets/' + filename,
          bytes: Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0)),
        });
        manifest.push({
          reference: ref,
          filename,
          maps: Object.entries(this.maps)
            .filter(([_, v]) => v.image === ref)
            .map(([id, v]) => ({ id, name: v.name, hidden: !!v.hidden })),
        });
      }
      if (!files.length) return 'Aucune nouvelle image à exporter.';
      files.push({
        name: 'atlas-images-manifest.json',
        bytes: new TextEncoder().encode(JSON.stringify(manifest, null, 2)),
      });
      download(makeZip(files), 'atlas-nouvelles-cartes.zip');
      return 'Archive préparée. Attention aux images secrètes sur un dépôt public.';
    });
  }
  async migrate() {
    await this.exportJob(async () => {
      if (!(await this.session.flush()))
        throw Error('Sauvegarde en ligne requise.');
      const published = await this.session.published(),
        refs = Object.keys(published);
      if (!refs.length) return 'Aucune image publiée vérifiée.';
      this.confirm(
        'Transférer les images publiées ?',
        refs.length +
          ' fichier(s) GitHub vérifié(s) par empreinte. Les copies non utilisées seront supprimées.',
        () => {
          void this.exportJob(async () => {
            if (!this.canEdit) throw Error('Édition indisponible.');
            for (const m of Object.values(this.maps))
              if (published[m.image]) m.image = published[m.image];
            this.changed();
            if (!(await this.session.flush()))
              throw Error('Transfert non enregistré ; aucune suppression.');
            await this.session.cleanup(refs);
            this.refreshImage();
            return refs.length + ' image(s) transférée(s).';
          });
        },
      );
      return 'En attente de confirmation.';
    });
  }
  escape() {
    if (this.confirmation) this.confirmation = null;
    else if (this.dialog) this.dialog = null;
    else if (this.action) this.action = null;
    else this.empty();
  }
}
