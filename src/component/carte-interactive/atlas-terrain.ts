import { Point, Terrain, RoutePoint, RouteMode, Trip } from './atlas.models';
const referenceDistance = Math.hypot(
  ((648 - 415) / 1800) * 2048,
  ((601 - 641) / 1080) * 1229,
);
export function validPoint(p: unknown): p is Point {
  return (
    !!p &&
    typeof p === 'object' &&
    'x' in p &&
    'y' in p &&
    typeof p.x === 'number' &&
    typeof p.y === 'number' &&
    Number.isFinite(p.x) &&
    Number.isFinite(p.y) &&
    p.x >= 0 &&
    p.x <= 1 &&
    p.y >= 0 &&
    p.y <= 1
  );
}
export function distanceKm(a: Point, b: Point) {
  return (
    (60 * Math.hypot((b.x - a.x) * 2048, (b.y - a.y) * 1229)) /
    referenceDistance
  );
}
export function formatDistance(km: number) {
  return (
    new Intl.NumberFormat('fr-FR', {
      maximumFractionDigits: km < 10 ? 1 : 0,
    }).format(km) + ' km'
  );
}
// Grille de terrain : 180 colonnes × 108 lignes, alignée sur la carte monde d’origine.
export const TERRAIN_W = 180,
  TERRAIN_H = 108,
  TERRAIN_COUNT = TERRAIN_W * TERRAIN_H;
export const TERRAIN_TYPES = [
  { name: 'Plaine / gomme', color: '#91bd71', cost: 1 },
  { name: 'Route', color: '#b98746', cost: 0.75 },
  { name: 'Forêt', color: '#24623b', cost: 1.5 },
  { name: 'Marais', color: '#999441', cost: 2 },
  { name: 'Montagne', color: '#808080', cost: 3 },
  { name: 'Mer', color: '#3d83cc', cost: 2.5 },
  { name: 'Pont / col', color: '#a78bfa', cost: 1 },
];
export function readTerrain(value: any): Terrain {
  const cells = new Array(TERRAIN_COUNT).fill(0),
    costs = TERRAIN_TYPES.map((t) => t.cost);
  if (
    value?.cells &&
    Array.isArray(value.cells) &&
    value.cells.length === TERRAIN_COUNT
  )
    for (let i = 0; i < TERRAIN_COUNT; i++) {
      let v = value.cells[i];
      if (Number.isInteger(v) && v >= 0 && v < TERRAIN_TYPES.length)
        cells[i] = v;
    }
  if (Array.isArray(value?.costs))
    for (let i = 0; i < costs.length; i++) {
      let c = value.costs[i];
      if (Number.isFinite(c) && c >= 0.25 && c <= 10) costs[i] = c;
    }
  return { cells, costs };
}
function gridCell(p: Point) {
  return (
    Math.min(TERRAIN_H - 1, Math.max(0, Math.floor(p.y * TERRAIN_H))) *
      TERRAIN_W +
    Math.min(TERRAIN_W - 1, Math.max(0, Math.floor(p.x * TERRAIN_W)))
  );
}
function gridCenter(i: number): Point {
  return {
    x: ((i % TERRAIN_W) + 0.5) / TERRAIN_W,
    y: (Math.floor(i / TERRAIN_W) + 0.5) / TERRAIN_H,
  };
}
function cellCost(i: number, terrain: Terrain) {
  return terrain.costs[terrain.cells[i]];
}
// Découpe le segment aux frontières des cellules pour calculer son coût réel.
function segmentParts(a: Point, b: Point, terrain: Terrain): RoutePoint[] {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    ts = [0, 1];
  if (dx !== 0) {
    let l = Math.floor(Math.min(a.x, b.x) * TERRAIN_W) + 1,
      r = Math.ceil(Math.max(a.x, b.x) * TERRAIN_W);
    for (let i = l; i < r; i++) {
      let t = (i / TERRAIN_W - a.x) / dx;
      if (t > 1e-10 && t < 1 - 1e-10) ts.push(t);
    }
  }
  if (dy !== 0) {
    let l = Math.floor(Math.min(a.y, b.y) * TERRAIN_H) + 1,
      r = Math.ceil(Math.max(a.y, b.y) * TERRAIN_H);
    for (let i = l; i < r; i++) {
      let t = (i / TERRAIN_H - a.y) / dy;
      if (t > 1e-10 && t < 1 - 1e-10) ts.push(t);
    }
  }
  ts.sort((x, y) => x - y);
  let result: RoutePoint[] = [];
  for (let i = 1; i < ts.length; i++) {
    const lo = ts[i - 1],
      hi = ts[i];
    if (hi - lo < 1e-10) continue;
    const mid = (lo + hi) / 2,
      km = distanceKm(a, b) * (hi - lo),
      pt = { x: a.x + dx * hi, y: a.y + dy * hi };
    result.push({
      ...pt,
      km,
      cost:
        km *
        cellCost(gridCell({ x: a.x + dx * mid, y: a.y + dy * mid }), terrain),
    });
  }
  return result;
}
function fullRoute(vertices: Point[], terrain: Terrain): RoutePoint[] {
  const pts = [{ x: vertices[0].x, y: vertices[0].y, km: 0, cost: 0 }];
  let km = 0,
    cost = 0;
  for (let i = 1; i < vertices.length; i++)
    for (const p of segmentParts(vertices[i - 1], vertices[i], terrain)) {
      km += p.km;
      cost += p.cost;
      if (p.km > 1e-10) pts.push({ x: p.x, y: p.y, km, cost });
    }
  return pts;
}
export function planRoute(
  a: Point,
  b: Point,
  terrain: Terrain,
  mode: RouteMode = 'direct',
) {
  const direct = fullRoute([a, b], terrain);
  if (mode !== 'auto') return direct;
  // A* minimise le coût : toutes les cellules sont traversables.
  const start = gridCell(a),
    goal = gridCell(b);
  if (start === goal) return direct;
  const minCost = Math.min(...terrain.costs),
    g = new Float64Array(TERRAIN_COUNT).fill(Infinity),
    prev = new Int32Array(TERRAIN_COUNT).fill(-1),
    heap: { n: number; f: number }[] = [];
  function push(n: number, f: number) {
    let i = heap.length;
    heap.push({ n, f });
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p].f <= f) break;
      heap[i] = heap[p];
      i = p;
    }
    heap[i] = { n, f };
  }
  function pop() {
    const top = heap[0],
      last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      while (i * 2 + 1 < heap.length) {
        let c = i * 2 + 1;
        if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++;
        if (heap[c].f >= last.f) break;
        heap[i] = heap[c];
        i = c;
      }
      heap[i] = last;
    }
    return top;
  }
  const target = gridCenter(goal),
    heuristic = (i: number) => distanceKm(gridCenter(i), target) * minCost;
  g[start] = 0;
  push(start, heuristic(start));
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  const horizontal = distanceKm({ x: 0, y: 0 }, { x: 1 / TERRAIN_W, y: 0 }),
    vertical = distanceKm({ x: 0, y: 0 }, { x: 0, y: 1 / TERRAIN_H });
  while (heap.length) {
    const { n, f } = pop();
    if (f > g[n] + heuristic(n) + 1e-7) continue;
    if (n === goal) break;
    const x = n % TERRAIN_W,
      y = Math.floor(n / TERRAIN_W);
    for (const [dx, dy] of dirs) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || nx >= TERRAIN_W || ny < 0 || ny >= TERRAIN_H) continue;
      const k = ny * TERRAIN_W + nx,
        weight = (cellCost(n, terrain) + cellCost(k, terrain)) / 2,
        step = Math.hypot(dx * horizontal, dy * vertical) * weight,
        next = g[n] + step;
      if (next + 1e-9 < g[k]) {
        g[k] = next;
        prev[k] = n;
        push(k, next + heuristic(k));
      }
    }
  }
  if (prev[goal] < 0) return direct;
  const ids: number[] = [];
  for (let i = goal; i >= 0; i = prev[i]) {
    ids.push(i);
    if (i === start) break;
  }
  ids.reverse();
  const route = fullRoute([a, ...ids.map(gridCenter), b], terrain);
  // Conserve le trajet direct si son coût est inférieur ou égal.
  return route.at(-1)!.cost + 1e-7 < direct.at(-1)!.cost ? route : direct;
}
export function validatedRoute(path: unknown): RoutePoint[] | null {
  if (
    !Array.isArray(path) ||
    path.length < 2 ||
    path.length > 80000 ||
    path.some(
      (p) =>
        !validPoint(p) ||
        !Number.isFinite((p as RoutePoint).km) ||
        !Number.isFinite((p as RoutePoint).cost) ||
        (p as RoutePoint).km < 0 ||
        (p as RoutePoint).cost < 0,
    )
  )
    return null;
  if (path[0].cost !== 0 || path[0].km !== 0 || path.at(-1)!.cost <= 0)
    return null;
  for (let i = 1; i < path.length; i++)
    if (path[i].km < path[i - 1].km || path[i].cost < path[i - 1].cost)
      return null;
  return path.map((p: RoutePoint) => ({
    x: p.x,
    y: p.y,
    km: p.km,
    cost: p.cost,
  }));
}
export function travelCost(route: RoutePoint[]) {
  return Math.max(1, Math.ceil(route.at(-1)!.cost - 1e-7));
}
export function positionAt(route: RoutePoint[], effort: number): RoutePoint {
  if (effort >= route.at(-1)!.cost) return { ...route.at(-1)! };
  if (effort <= 0) return { ...route[0] };
  let lo = 1,
    hi = route.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (route[mid].cost < effort) lo = mid + 1;
    else hi = mid;
  }
  const a = route[lo - 1],
    b = route[lo],
    ratio = (effort - a.cost) / (b.cost - a.cost || 1);
  return {
    x: a.x + (b.x - a.x) * ratio,
    y: a.y + (b.y - a.y) * ratio,
    km: a.km + (b.km - a.km) * ratio,
    cost: effort,
  };
}
export function tripRoute(t: Trip): RoutePoint[] {
  return (
    t.route || [
      { ...t.start, km: 0, cost: 0 },
      { ...t.end, km: distanceKm(t.start, t.end), cost: t.totalKm },
    ]
  );
}
export function routeEffort(t: Trip) {
  return Math.min(tripDone(t), tripRoute(t).at(-1)!.cost);
}

export function tripDone(t: Trip): number {
  return Math.min(
    t.totalKm,
    t.rolls.reduce((sum, n) => sum + n, 0),
  );
}
export function tripPoint(t: Trip): Point {
  const p = positionAt(tripRoute(t), routeEffort(t));
  return { x: p.x, y: p.y };
}
export function paint(
  terrain: Terrain,
  p: Point,
  choice: number,
  brush: number,
) {
  const cx = p.x * TERRAIN_W,
    cy = p.y * TERRAIN_H,
    r = Math.max(0.5, brush / 2);
  terrain.cells[gridCell(p)] = choice;
  for (
    let y = Math.max(0, Math.floor(cy - r));
    y < Math.min(TERRAIN_H, Math.ceil(cy + r));
    y++
  )
    for (
      let x = Math.max(0, Math.floor(cx - r));
      x < Math.min(TERRAIN_W, Math.ceil(cx + r));
      x++
    )
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r)
        terrain.cells[y * TERRAIN_W + x] = choice;
}
