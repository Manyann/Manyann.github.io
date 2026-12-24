import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
  inject,
  PLATFORM_ID,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  AtlasPlace,
  MapAction,
  Point,
  RoutePoint,
  Terrain,
} from './atlas.models';
import {
  TERRAIN_TYPES,
  TERRAIN_W,
  TERRAIN_H,
  validPoint,
} from './atlas-terrain';

@Component({
  selector: 'app-atlas-map',
  standalone: true,
  imports: [CommonModule],
  template: ` <div
    #viewport
    id="viewport"
    tabindex="0"
    aria-label="Carte interactive : zoom et déplacement"
    (pointerdown)="down($event)"
    (pointermove)="move($event)"
    (pointerup)="up($event)"
    (pointercancel)="up($event)"
    (wheel)="wheel($event)"
    (dblclick)="double($event)"
    (keydown)="key($event)"
    (click)="clicked($event)"
    [class.positioning]="!!action"
  >
    <div
      #scene
      id="scene"
      [class.dragging]="dragging"
      [style.width.px]="w"
      [style.height.px]="h"
      [style.transform]="transform"
      [style.--pin-scale]="1 / (fitScale * zoom || 1)"
    >
      <img
        #image
        id="mapImage"
        [src]="src"
        [alt]="name"
        draggable="false"
        (load)="loaded($event)"
        (error)="loading = 'Impossible de charger cette carte.'"
      />
      <canvas
        #canvas
        id="terrainCanvas"
        aria-hidden="true"
        [width]="terrainW"
        [height]="terrainH"
        [hidden]="!terrain"
      ></canvas>
      <div id="hotspots" [class.editing]="mj" [class.hide-marks]="!marks">
        <button
          *ngFor="let p of places; trackBy: track"
          class="hotspot"
          [class.selected]="p.id === selectedId"
          [class.secret-mark]="mj && hiddenIds.includes(p.id)"
          [style.left.%]="p.x * 100"
          [style.top.%]="p.y * 100"
          [style.width.%]="p.w * 100"
          [style.height.%]="p.h * 100"
          [title]="p.name"
          [attr.aria-label]="'Ouvrir la fiche : ' + p.name"
          (click)="marker($event, p)"
        ></button>
      </div>
      <div id="journeyLayer" aria-hidden="true">
        <svg
          [attr.viewBox]="'0 0 ' + w + ' ' + h"
          width="100%"
          height="100%"
          class="atlas-route"
        >
          <polyline
            [attr.points]="line(route)"
            fill="none"
            stroke="#ffe0a2"
            stroke-width="2.5"
            stroke-dasharray="7 4"
            vector-effect="non-scaling-stroke"
          />
          <polyline
            [attr.points]="line(covered)"
            fill="none"
            stroke="#70d6b1"
            stroke-width="3"
            vector-effect="non-scaling-stroke"
          />
        </svg>
        <div
          *ngIf="destination"
          class="journey-end"
          [style.left.%]="destination.x * 100"
          [style.top.%]="destination.y * 100"
        ></div>
        <div
          *ngIf="party"
          class="party-pin"
          [style.left.%]="party.x * 100"
          [style.top.%]="party.y * 100"
        >
          <span class="party-symbol"></span
          ><span class="party-label">Groupe</span>
        </div>
      </div>
    </div>
    <div class="map-tools">
      <button
        aria-label="Zoom avant"
        (click)="zoomTo(zoom * 1.4)"
        [disabled]="zoom >= 8"
      >
        +</button
      ><button
        aria-label="Zoom arrière"
        (click)="zoomTo(zoom / 1.4)"
        [disabled]="zoom <= 1"
      >
        −</button
      ><button aria-label="Recentrer" (click)="fit()">⌖</button
      ><button aria-label="Plein écran" (click)="fullscreen()">⛶</button>
    </div>
    <div class="map-hint">
      <span>{{ zoom * 100 | number: '1.0-0' }} %</span
      ><span class="desktop-hint"
        >Molette pour zoomer · Glisser pour déplacer</span
      ><span class="mobile-hint"
        >Pincer pour zoomer · Glisser pour déplacer</span
      >
    </div>
    <div id="journeySummary" *ngIf="summary">{{ summary }}</div>
    <div id="editHint" *ngIf="hint">{{ hint }}</div>
    <div id="loading" *ngIf="loading">{{ loading }}</div>
  </div>`,
})
export class AtlasMapComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() src = '';
  @Input() name = '';
  @Input() places: AtlasPlace[] = [];
  @Input() selectedId?: string;
  @Input() mj = false;
  @Input() marks = true;
  @Input() hiddenIds: string[] = [];
  @Input() action: MapAction = null;
  @Input() terrain: Terrain | null = null;
  @Input() paintVersion = 0;
  @Input() party: Point | null = null;
  @Input() destination: Point | null = null;
  @Input() route: Point[] = [];
  @Input() covered: RoutePoint[] = [];
  @Input() summary = '';
  @Input() hint = '';
  @Output() point = new EventEmitter<Point>();
  @Output() place = new EventEmitter<AtlasPlace>();
  @Output() empty = new EventEmitter<void>();
  @Output() stroke = new EventEmitter<{ point: Point; start: boolean }>();
  @Output() strokeEnd = new EventEmitter<void>();
  @ViewChild('viewport') viewport!: ElementRef<HTMLDivElement>;
  @ViewChild('scene') scene!: ElementRef<HTMLDivElement>;
  @ViewChild('canvas') canvas!: ElementRef<HTMLCanvasElement>;
  private platform = inject(PLATFORM_ID);
  private observer?: ResizeObserver;
  terrainW = TERRAIN_W;
  terrainH = TERRAIN_H;
  w = 2048;
  h = 1229;
  zoom = 1;
  fitScale = 1;
  tx = 0;
  ty = 0;
  loading = 'Chargement de la carte…';
  dragging = false;
  private pointers = new Map<number, Point>();
  private gesture?: {
    x: number;
    y: number;
    tx: number;
    ty: number;
    zoom: number;
    dist: number;
  };
  private painting?: number;
  private suppress = 0;
  get transform() {
    return (
      'translate(' +
      this.tx +
      'px,' +
      this.ty +
      'px) scale(' +
      this.fitScale * this.zoom +
      ')'
    );
  }
  ngAfterViewInit() {
    if (!isPlatformBrowser(this.platform)) return;
    this.observer = new ResizeObserver(() => this.fit(false));
    this.observer.observe(this.viewport.nativeElement);
    this.drawTerrain();
  }
  ngOnChanges(c: SimpleChanges) {
    if (c['src']) {
      this.loading = 'Chargement de la carte…';
      this.zoom = 1;
    }
    if (c['terrain'] || c['paintVersion']) this.drawTerrain();
  }
  ngOnDestroy() {
    this.observer?.disconnect();
  }
  track(_: number, p: AtlasPlace) {
    return p.id;
  }
  line(points: Point[]) {
    return points.map((p) => [p.x * this.w, p.y * this.h].join(',')).join(' ');
  }
  loaded(e: Event) {
    const im = e.target as HTMLImageElement;
    if (!im.naturalWidth) return;
    this.w = im.naturalWidth;
    this.h = im.naturalHeight;
    this.loading = '';
    this.fit();
  }
  fit(reset = true) {
    if (!this.viewport) return;
    const el = this.viewport.nativeElement;
    this.fitScale = Math.min(el.clientWidth / this.w, el.clientHeight / this.h);
    if (reset) {
      this.zoom = 1;
      this.tx = 0;
      this.ty = 0;
    }
    this.clamp();
  }
  clamp() {
    const el = this.viewport.nativeElement,
      sw = this.w * this.fitScale * this.zoom,
      sh = this.h * this.fitScale * this.zoom;
    this.tx =
      sw <= el.clientWidth
        ? (el.clientWidth - sw) / 2
        : Math.min(0, Math.max(el.clientWidth - sw, this.tx));
    this.ty =
      sh <= el.clientHeight
        ? (el.clientHeight - sh) / 2
        : Math.min(0, Math.max(el.clientHeight - sh, this.ty));
  }
  zoomTo(
    value: number,
    x = this.viewport.nativeElement.clientWidth / 2,
    y = this.viewport.nativeElement.clientHeight / 2,
  ) {
    const next = Math.max(1, Math.min(8, value)),
      ratio = next / this.zoom;
    this.tx = x - (x - this.tx) * ratio;
    this.ty = y - (y - this.ty) * ratio;
    this.zoom = next;
    this.clamp();
  }
  focus(p: Point) {
    this.zoom = Math.min(8, Math.max(this.zoom, 2));
    this.tx =
      this.viewport.nativeElement.clientWidth / 2 -
      p.x * this.w * this.fitScale * this.zoom;
    this.ty =
      this.viewport.nativeElement.clientHeight / 2 -
      p.y * this.h * this.fitScale * this.zoom;
    this.clamp();
  }
  private relative(e: PointerEvent | WheelEvent | MouseEvent) {
    const r = this.viewport.nativeElement.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  private onMap(e: MouseEvent) {
    const r = this.scene.nativeElement.getBoundingClientRect(),
      p = {
        x: (e.clientX - r.left) / r.width,
        y: (e.clientY - r.top) / r.height,
      };
    return validPoint(p) ? p : null;
  }
  private startGesture() {
    const pts = [...this.pointers.values()],
      a = pts[0],
      b = pts[1];
    if (!a) {
      this.gesture = undefined;
      return;
    }
    this.gesture = {
      x: b ? (a.x + b.x) / 2 : a.x,
      y: b ? (a.y + b.y) / 2 : a.y,
      tx: this.tx,
      ty: this.ty,
      zoom: this.zoom,
      dist: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0,
    };
  }
  down(e: PointerEvent) {
    if (e.button !== 0 || (e.target as HTMLElement).closest('.map-tools'))
      return;
    if (this.action === 'terrain') {
      const p = this.onMap(e);
      if (p) {
        this.painting = e.pointerId;
        this.stroke.emit({ point: p, start: true });
        this.viewport.nativeElement.setPointerCapture(e.pointerId);
        e.preventDefault();
      }
      return;
    }
    this.pointers.set(e.pointerId, this.relative(e));
    this.startGesture();
    if (this.pointers.size === 2) this.dragging = true;
  }
  move(e: PointerEvent) {
    if (this.painting === e.pointerId) {
      const p = this.onMap(e);
      if (p) this.stroke.emit({ point: p, start: false });
      return;
    }
    if (!this.pointers.has(e.pointerId) || !this.gesture) return;
    this.pointers.set(e.pointerId, this.relative(e));
    const [a, b] = this.pointers.values(),
      g = this.gesture;
    if (b && g.dist) {
      this.zoom = Math.max(
        1,
        Math.min(8, (g.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / g.dist),
      );
      const ratio = this.zoom / g.zoom;
      this.tx = (a.x + b.x) / 2 - (g.x - g.tx) * ratio;
      this.ty = (a.y + b.y) / 2 - (g.y - g.ty) * ratio;
      this.dragging = true;
    } else if (this.dragging || Math.hypot(a.x - g.x, a.y - g.y) > 5) {
      this.dragging = true;
      this.tx = g.tx + a.x - g.x;
      this.ty = g.ty + a.y - g.y;
      this.clamp();
    }
    if (this.dragging) {
      if (!this.viewport.nativeElement.hasPointerCapture(e.pointerId))
        this.viewport.nativeElement.setPointerCapture(e.pointerId);
      this.clamp();
    }
  }
  up(e: PointerEvent) {
    if (this.painting === e.pointerId) {
      this.painting = undefined;
      this.strokeEnd.emit();
      this.suppress = performance.now() + 250;
      return;
    }
    if (!this.pointers.delete(e.pointerId)) return;
    if (this.dragging) this.suppress = performance.now() + 250;
    this.startGesture();
    if (!this.pointers.size) this.dragging = false;
  }
  wheel(e: WheelEvent) {
    e.preventDefault();
    const p = this.relative(e);
    this.zoomTo(this.zoom * Math.exp(-e.deltaY * 0.0018), p.x, p.y);
  }
  double(e: MouseEvent) {
    if ((e.target as HTMLElement).closest('button')) return;
    const p = this.relative(e);
    this.zoomTo(this.zoom * 1.6, p.x, p.y);
  }
  key(e: KeyboardEvent) {
    if (e.target !== this.viewport.nativeElement) return;
    const dirs: Record<string, [number, number]> = {
      ArrowLeft: [60, 0],
      ArrowRight: [-60, 0],
      ArrowUp: [0, 60],
      ArrowDown: [0, -60],
    };
    if (dirs[e.key]) {
      e.preventDefault();
      this.tx += dirs[e.key][0];
      this.ty += dirs[e.key][1];
      this.clamp();
    } else if (e.key === '+' || e.key === '=') this.zoomTo(this.zoom * 1.4);
    else if (e.key === '-') this.zoomTo(this.zoom / 1.4);
  }
  clicked(e: MouseEvent) {
    if (
      performance.now() < this.suppress ||
      (e.target as HTMLElement).closest('button') ||
      this.action === 'terrain'
    )
      return;
    const p = this.onMap(e);
    if (p && this.action) this.point.emit(p);
    else this.empty.emit();
  }
  marker(e: MouseEvent, p: AtlasPlace) {
    e.stopPropagation();
    if (performance.now() < this.suppress || this.action === 'terrain') return;
    if (this.action === 'add' || this.action === 'move') {
      const pt = this.onMap(e);
      if (pt) this.point.emit(pt);
    } else this.place.emit(p);
  }
  async fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await this.viewport.nativeElement.requestFullscreen();
    } catch {}
  }
  drawTerrain() {
    if (!this.canvas || !this.terrain) return;
    const ctx = this.canvas.nativeElement.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, TERRAIN_W, TERRAIN_H);
    this.terrain.cells.forEach((v, i) => {
      if (v) {
        ctx.fillStyle = TERRAIN_TYPES[v].color;
        ctx.fillRect(i % TERRAIN_W, Math.floor(i / TERRAIN_W), 1, 1);
      }
    });
  }
}
