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
    for (let y = 44; y < 63; y++)
      for (let x = 70; x < 110; x++) terrain.cells[y * 180 + x] = 4;
    const a = { x: 0.2, y: 0.5 },
      b = { x: 0.8, y: 0.5 };
    const direct = planRoute(a, b, terrain, 'direct');
    const auto = planRoute(a, b, terrain, 'auto');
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

  it('masque la crypte et les champs secrets au joueur', () => {
    const s = initialAtlas();
    expect(mapPublic(s, 'temple-crypte')).toBeFalse();
    const p = s.maps['world'].places[0];
    p.facts.push({ label: 'Secret', value: 'Exemple', hidden: true });
    expect(publicFacts(s, p).some((f) => f.label === 'Secret')).toBeFalse();
  });
});
