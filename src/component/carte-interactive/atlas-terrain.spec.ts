import {
  initialAtlas,
  mapPublic,
  parseAtlas,
  publicFacts,
} from './atlas-state';
import {
  distanceKm,
  planRoute,
  positionAt,
  readTerrain,
  tripDone,
  tripPoint,
  travelCost,
  paint,
  IMPASSABLE_TERRAIN,
  TERRAIN_W,
  TERRAIN_H,
  TERRAIN_COUNT,
} from './atlas-terrain';
import { Trip } from './atlas.models';

describe('Atlas interactif — règles de déplacement et visibilité', () => {
  it('conserve les 45 cartes et la référence de 60 km', () => {
    const s = initialAtlas();
    expect(Object.keys(s.maps).length).toBe(45);
    const a = s.maps['world'].places.find((p) => p.name === 'Arathor')!;
    const b = s.maps['world'].places.find((p) => p.name === 'Ormeval')!;
    expect(distanceKm(a, b)).toBeCloseTo(60, 1);
    expect(
      Object.keys(parseAtlas(JSON.parse(JSON.stringify(s))).maps).length,
    ).toBe(45);
  });

  it('pondère les montagnes sans les rendre infranchissables', () => {
    const terrain = readTerrain(null);
    for (let y = 88; y < 126; y++)
      for (let x = 140; x < 220; x++) terrain.cells[y * TERRAIN_W + x] = 4;
    const a = { x: 0.2, y: 0.5 },
      b = { x: 0.8, y: 0.5 };
    const direct = planRoute(a, b, terrain, 'direct')!;
    const auto = planRoute(a, b, terrain, 'auto')!;
    expect(direct.at(-1)!.cost).toBeGreaterThan(direct.at(-1)!.km);
    expect(auto.at(-1)!.cost).toBeLessThan(direct.at(-1)!.cost);
    const trip: Trip = {
      id: 'test',
      participants: [],
      start: a,
      end: b,
      totalKm: travelCost(auto),
      rolls: [20, 15],
      name: 'Test',
      markerId: null,
      route: auto,
      mode: 'auto',
    };
    expect(tripDone(trip)).toBe(35);
    const point = positionAt(auto, 35);
    expect(tripPoint(trip)).toEqual({ x: point.x, y: point.y });
  });

  it('migre sans perte les terrains et coefficients historiques', () => {
    const cells = Array.from({ length: 180 * 108 }, (_, i) => i % 7);
    const terrain = readTerrain({ cells, costs: [1, 0.5, 1.75, 2, 4, 2.5, 1] });
    expect(terrain.cells.length).toBe(TERRAIN_COUNT);
    for (let y = 0; y < TERRAIN_H; y++)
      for (let x = 0; x < TERRAIN_W; x++) {
        const original = cells[Math.floor(y / 2) * 180 + Math.floor(x / 2)];
        if (terrain.cells[y * TERRAIN_W + x] !== original)
          fail('Cellule historique modifiée');
      }
    expect(terrain.costs.slice(0, 7)).toEqual([1, 0.5, 1.75, 2, 4, 2.5, 1]);
    expect(readTerrain(JSON.parse(JSON.stringify(terrain)))).toEqual(terrain);
  });

  it('peint une seule nouvelle cellule avec le pinceau 0,5 et conserve le diamètre historique du pinceau 1', () => {
    const terrain = readTerrain(null);
    const p = { x: 100.5 / TERRAIN_W, y: 80.5 / TERRAIN_H };
    paint(terrain, p, IMPASSABLE_TERRAIN, 0.5);
    expect(terrain.cells.filter((v) => v === IMPASSABLE_TERRAIN).length).toBe(
      1,
    );
    expect(terrain.cells[80 * TERRAIN_W + 100]).toBe(IMPASSABLE_TERRAIN);
    const saved = readTerrain(JSON.parse(JSON.stringify(terrain)));
    expect(saved.cells[80 * TERRAIN_W + 100]).toBe(IMPASSABLE_TERRAIN);
    paint(terrain, p, 4, 1);
    expect(terrain.cells.filter((v) => v === 4).length).toBeGreaterThan(1);
    paint(terrain, p, 0, 0.5);
    expect(terrain.cells[80 * TERRAIN_W + 100]).toBe(0);
    expect(terrain.cells.filter((v) => v === 4).length).toBeGreaterThan(0);
  });

  it('bloque un trajet direct, trouve un détour automatique et refuse une barrière complète', () => {
    const terrain = readTerrain(null);
    const a = { x: 0.2, y: 0.5 },
      b = { x: 0.8, y: 0.5 };
    const col = Math.floor(TERRAIN_W / 2);
    for (let y = 90; y < 126; y++)
      terrain.cells[y * TERRAIN_W + col] = IMPASSABLE_TERRAIN;
    // Le coefficient stocké ne permet jamais de franchir cet obstacle.
    terrain.costs[IMPASSABLE_TERRAIN] = 0.25;
    expect(planRoute(a, b, terrain, 'direct')).toBeNull();
    const auto = planRoute(a, b, terrain, 'auto')!;
    expect(auto).not.toBeNull();
    expect(auto.at(-1)!.km).toBeGreaterThan(distanceKm(a, b));
    expect(auto.every((p) => Number.isFinite(p.cost))).toBeTrue();
    const inside = { x: (col + 0.5) / TERRAIN_W, y: 100.5 / TERRAIN_H };
    expect(planRoute(a, inside, terrain, 'auto')).toBeNull();
    expect(planRoute(inside, b, terrain, 'direct')).toBeNull();
    for (let y = 0; y < TERRAIN_H; y++)
      terrain.cells[y * TERRAIN_W + col] = IMPASSABLE_TERRAIN;
    expect(planRoute(a, b, terrain, 'auto')).toBeNull();
  });

  it('interdit un passage diagonal entre deux obstacles qui se touchent', () => {
    const terrain = readTerrain(null);
    const a = { x: 10.5 / TERRAIN_W, y: 10.5 / TERRAIN_H };
    const b = { x: 11.5 / TERRAIN_W, y: 11.5 / TERRAIN_H };
    terrain.cells[10 * TERRAIN_W + 11] = IMPASSABLE_TERRAIN;
    terrain.cells[11 * TERRAIN_W + 10] = IMPASSABLE_TERRAIN;
    expect(planRoute(a, b, terrain, 'direct')).toBeNull();
    const auto = planRoute(a, b, terrain, 'auto')!;
    expect(auto.at(-1)!.km).toBeGreaterThan(distanceKm(a, b));
  });

  it('masque la crypte et les champs secrets au joueur', () => {
    const s = initialAtlas();
    expect(mapPublic(s, 'temple-crypte')).toBeFalse();
    const p = s.maps['world'].places[0];
    p.facts.push({ label: 'Secret', value: 'Exemple', hidden: true });
    expect(publicFacts(s, p).some((f) => f.label === 'Secret')).toBeFalse();
  });
});
