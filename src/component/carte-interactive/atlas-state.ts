import { AtlasMap, AtlasPlace, AtlasState, Trip } from './atlas.models';
import { ATLAS_INITIAL } from './atlas-data';
import {
  readTerrain,
  validPoint,
  validatedRoute,
  tripPoint,
} from './atlas-terrain';
export const uid = () => crypto.randomUUID();
export function initialAtlas(): AtlasState {
  return parseAtlas(structuredClone(ATLAS_INITIAL));
}
// Validation de la frontière JSON : seuls les champs du format historique sont acceptés.
export function parseAtlas(value: unknown): AtlasState {
  const s = value as Partial<AtlasState>;
  if (
    !s ||
    s.version !== 1 ||
    !s.maps ||
    typeof s.maps !== 'object' ||
    !s.maps['world']
  )
    throw Error('Sauvegarde incompatible.');
  const result: AtlasState = {
    version: 1,
    capitalMapsVersion: s.capitalMapsVersion ?? 0,
    capitalArtVersion: s.capitalArtVersion ?? 0,
    mapVisibilityVersion: s.mapVisibilityVersion ?? 0,
    installedCityMaps: Array.isArray(s.installedCityMaps)
      ? s.installedCityMaps.filter((id) => typeof id === 'string')
      : [],
    maps: Object.create(null),
    party: validPoint(s.party) ? { x: s.party.x, y: s.party.y } : null,
    trip: readTrip(s.trip),
    terrain: readTerrain(s.terrain),
  };
  if (result.trip) result.party = tripPoint(result.trip);
  for (const [id, m] of Object.entries(s.maps)) {
    if (
      !/^[a-zA-Z0-9_-]+$/.test(id) ||
      !m ||
      typeof m.name !== 'string' ||
      typeof m.image !== 'string' ||
      !/^(assets\/[a-zA-Z0-9_.-]+|atlas-fs:[a-f0-9]{64}|data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+)$/.test(
        m.image,
      ) ||
      !Array.isArray(m.places)
    )
      throw Error('Carte invalide.');
    result.maps[id] = {
      name: m.name,
      image: m.image,
      hidden: id !== 'world' && !!m.hidden,
      levelName: typeof m.levelName === 'string' ? m.levelName : undefined,
      levels: Array.isArray(m.levels)
        ? m.levels.filter((x) => typeof x === 'string')
        : [],
      places: m.places.map((p) => {
        if (
          !p ||
          typeof p.name !== 'string' ||
          !validPoint(p) ||
          ![p.w, p.h].every((n) => Number.isFinite(n) && n >= 0 && n <= 1)
        )
          throw Error('Marqueur invalide.');
        return {
          id: String(p.id || uid()),
          name: p.name,
          type: String(p.type || ''),
          shopType: typeof p.shopType === 'string' ? p.shopType : undefined,
          shopRegion:
            typeof p.shopRegion === 'string' ? p.shopRegion : undefined,
          siteLieuId:
            typeof p.siteLieuId === 'string' ? p.siteLieuId : undefined,
          x: p.x,
          y: p.y,
          w: Math.max(0.005, p.w),
          h: Math.max(0.005, p.h),
          child: typeof p.child === 'string' ? p.child : null,
          hidden: !!p.hidden,
          description: String(p.description || ''),
          secret: String(p.secret || ''),
          hideLink: !!p.hideLink,
          facts: Array.isArray(p.facts)
            ? p.facts.map((f) => ({
                label: String(f.label || ''),
                value: String(f.value || ''),
                hidden: !!f.hidden,
              }))
            : [],
        };
      }),
    };
  }
  for (const m of Object.values(result.maps)) {
    m.levels = m.levels?.filter((id) => Object.hasOwn(result.maps, id));
    for (const p of m.places)
      if (p.child && !Object.hasOwn(result.maps, p.child)) p.child = null;
  }
  return result;
}
function readTrip(t: Trip | null | undefined): Trip | null {
  if (
    !t ||
    !validPoint(t.start) ||
    !validPoint(t.end) ||
    !Number.isInteger(t.totalKm) ||
    t.totalKm < 1 ||
    t.totalKm > 10000 ||
    !Array.isArray(t.rolls) ||
    t.rolls.length > 10000 ||
    t.rolls.some((n) => !Number.isInteger(n) || n < 1 || n > 20)
  )
    return null;
  return {
    id: typeof t.id === 'string' && /^[a-zA-Z0-9_-]+$/.test(t.id) ? t.id : null,
    participants: Array.isArray(t.participants)
      ? t.participants
          .filter(
            (p) => p && typeof p.id === 'string' && typeof p.nom === 'string',
          )
          .map((p) => ({ id: p.id, nom: p.nom }))
      : [],
    start: { ...t.start },
    end: { ...t.end },
    totalKm: t.totalKm,
    rolls: [...t.rolls],
    name: String(t.name || 'Destination'),
    markerId: typeof t.markerId === 'string' ? t.markerId : null,
    route: validatedRoute(t.route),
    mode: t.mode === 'auto' ? 'auto' : 'direct',
  };
}
export function mapPublic(s: AtlasState, id: string | null): boolean {
  return !!id && !!s.maps[id] && (id === 'world' || !s.maps[id].hidden);
}
export function placePublic(s: AtlasState, p: AtlasPlace): boolean {
  return !p.hidden && (!p.child || mapPublic(s, p.child));
}
export function publicFacts(s: AtlasState, p: AtlasPlace) {
  return p.facts
    .filter((f) => !f.hidden)
    .flatMap((f) => {
      if (f.label === 'Plans' && /^\d+\s+niveaux?$/i.test(f.value) && p.child) {
        if (p.hideLink || !mapPublic(s, p.child)) return [];
        const n =
          1 +
          (s.maps[p.child].levels || []).filter((id) => mapPublic(s, id))
            .length;
        return [{ ...f, value: n === 1 ? '1 niveau' : n + ' niveaux' }];
      }
      return [f];
    });
}
export function mapReaches(
  maps: Record<string, AtlasMap>,
  start: string,
  target: string,
  seen = new Set<string>(),
): boolean {
  if (start === target) return true;
  if (seen.has(start) || !maps[start]) return false;
  seen.add(start);
  const m = maps[start];
  return [
    ...(m.levels || []),
    ...m.places.flatMap((p) => (p.child ? [p.child] : [])),
  ].some((id) => mapReaches(maps, id, target, seen));
}
export function findPath(
  maps: Record<string, AtlasMap>,
  target: string,
): { path: string[]; level: string | null } | null {
  const seen = new Set<string>();
  function visit(
    id: string,
    path: string[],
  ): { path: string[]; level: string | null } | null {
    if (seen.has(id) || !maps[id]) return null;
    seen.add(id);
    const next = [...path, id];
    if (id === target) return { path: next, level: null };
    const levels = (maps[id].levels || []).filter((l) => !!maps[l]);
    if (levels.includes(target)) return { path: next, level: target };
    for (const m of [maps[id], ...levels.map((l) => maps[l])])
      for (const p of m.places)
        if (p.child) {
          const r = visit(p.child, next);
          if (r) return r;
        }
    return null;
  }
  return visit('world', []);
}
export const nameKey = (name: string) =>
  name
    .normalize('NFD')
    .toLocaleLowerCase('fr')
    .replace(/[^a-z0-9]/g, '');
function cityKey(name: string) {
  const k = nameKey(name);
  const a = Object.entries(ATLAS_INITIAL.cityAliases || {}).find(
    ([old]) => nameKey(old) === k,
  );
  return a ? nameKey(a[1]) : k;
}
export function officialPlace(p: AtlasPlace) {
  return ATLAS_INITIAL.maps['world'].places.find(
    (o) =>
      (o.child?.startsWith('capital-') || o.child?.startsWith('city-')) &&
      cityKey(o.name) === cityKey(p.name),
  );
}

function upgradeCapitalMaps(saved: AtlasState) {
  if (saved.capitalMapsVersion >= 2) return false;
  const initial = ATLAS_INITIAL;
  const capitals = initial.maps['world'].places.filter(
    (p) => p.child?.startsWith('capital-') && initial.maps[p.child!],
  );
  // An incomplete cached catalogue must never mark the migration as done.
  if (capitals.length !== 8) return false;
  for (const original of capitals) {
    const id = original.child!;
    if (!Object.hasOwn(saved.maps, id))
      saved.maps[id] = structuredClone(initial.maps[id]);
    const matches = saved.maps['world'].places.filter(
      (p) => nameKey(p.name) === nameKey(original.name),
    );
    for (const p of matches) {
      if (!p.child || !Object.hasOwn(saved.maps, p.child!)) p.child = id;
      if (!p.type || p.type === 'Lieu-dit') p.type = original.type;
      if (!p.description) p.description = original.description;
      if (
        !p.facts.length ||
        p.facts.every(
          (f) => !f.hidden && (!f.value || /^non renseign[ée]/i.test(f.value)),
        )
      )
        p.facts = structuredClone(original.facts);
    }
  }
  saved.capitalMapsVersion = 2;
  return true;
}
// Migration par ville approuvée, avec des identifiants stables.
function upgradeCityMaps(saved: AtlasState) {
  const initial = ATLAS_INITIAL;
  const installed = saved.installedCityMaps || [];
  let changed = false;
  for (const original of initial.maps['world'].places) {
    const id = original.child!;
    if (!id?.startsWith('city-') || !initial.maps[id] || installed.includes(id))
      continue;
    if (!Object.hasOwn(saved.maps, id))
      saved.maps[id] = structuredClone(initial.maps[id]);
    for (const p of saved.maps['world'].places.filter(
      (p) => cityKey(p.name) === cityKey(original.name),
    )) {
      p.name = original.name;
      if (
        id !== 'city-dahrasha' ||
        !p.child ||
        !Object.hasOwn(saved.maps, p.child!)
      )
        p.child = id;
      if (!p.type || p.type === 'Lieu-dit') p.type = original.type;
      if (!p.description) p.description = original.description;
      if (
        !p.facts.length ||
        p.facts.every(
          (f) => !f.hidden && (!f.value || /^non renseign[ée]/i.test(f.value)),
        )
      )
        p.facts = structuredClone(original.facts);
    }
    installed.push(id);
    changed = true;
  }
  saved.installedCityMaps = installed;
  return changed;
}
// Actualise les plans officiels sans écraser les modifications du MJ.
function upgradeCapitalArt(saved: AtlasState) {
  if (saved.capitalArtVersion >= 1) return false;
  const initial = ATLAS_INITIAL;
  if (initial.capitalArtVersion !== 1 || !initial.maps['capital-octavalis'])
    return false;
  for (const id of Object.keys(initial.maps).filter(
    (id) => id.startsWith('capital-') && id !== 'capital-octavalis',
  )) {
    const m = saved.maps[id];
    if (!m) saved.maps[id] = structuredClone(initial.maps[id]);
    else if (m.image === 'assets/' + id + '.webp')
      m.image = initial.maps[id].image;
  }
  const arathor = saved.maps['city'];
  if (!arathor) saved.maps['city'] = structuredClone(initial.maps['city']);
  else if (arathor.image === 'assets/arathor.png') {
    arathor.image = initial.maps['city'].image;
    for (const p of arathor.places) {
      const original = initial.maps['city'].places.find(
        (o) =>
          nameKey(o.name) === nameKey(p.name) ||
          (o.id === p.id && o.child === 'temple' && p.child === 'temple'),
      );
      if (original)
        for (const k of ['x', 'y', 'w', 'h'] as const) p[k] = original[k];
    }
  }
  if (!saved.maps['capital-octavalis'])
    saved.maps['capital-octavalis'] = structuredClone(
      initial.maps['capital-octavalis'],
    );
  const island = saved.maps['octavalis'];
  if (!island)
    saved.maps['octavalis'] = structuredClone(initial.maps['octavalis']);
  else if (island.image === 'assets/octavalis.webp') {
    island.image = initial.maps['octavalis'].image;
    const original = initial.maps['octavalis'].places[0];
    const p = island.places.find(
      (p) =>
        p.child === original.child ||
        nameKey(p.name) === nameKey(original.name),
    );
    if (p) {
      for (const k of ['x', 'y', 'w', 'h'] as const) p[k] = original[k];
      if (!p.child) p.child = original.child!;
    } else {
      const added = structuredClone(original);
      if (island.places.some((p) => p.id === added.id))
        added.id = 'octavalis-capital';
      island.places.push(added);
    }
  }
  // Keep official island/Arathor links available for legacy saves where the link was missing.
  for (const original of initial.maps['world'].places.filter(
    (p) => p.child === 'octavalis' || p.child === 'city',
  )) {
    for (const p of saved.maps['world'].places.filter(
      (p) => nameKey(p.name) === nameKey(original.name),
    )) {
      if (!p.child || !saved.maps[p.child!]) p.child = original.child!;
      if (original.child === 'octavalis' && p.type === 'Île')
        p.type = original.type;
    }
  }
  // Older imported backups may also have an official illustration reused on another map.
  const legacyImages = Object.fromEntries(
    Object.keys(initial.maps)
      .filter((id) => id.startsWith('capital-') && id !== 'capital-octavalis')
      .map((id) => ['assets/' + id + '.webp', initial.maps[id].image]),
  );
  legacyImages['assets/arathor.png'] = initial.maps['city'].image;
  legacyImages['assets/octavalis.webp'] = initial.maps['octavalis'].image;
  for (const m of Object.values(saved.maps))
    if (Object.hasOwn(legacyImages, m.image)) m.image = legacyImages[m.image];
  saved.capitalArtVersion = 1;
  return true;
}
function upgradeMapVisibility(saved: AtlasState) {
  if (saved.mapVisibilityVersion >= 1) return false;
  const initial = ATLAS_INITIAL;
  if (initial.mapVisibilityVersion !== 1) return false;
  for (const [id, m] of Object.entries(initial.maps))
    if (id !== 'world' && m.hidden && saved.maps[id])
      saved.maps[id].hidden = true;
  saved.mapVisibilityVersion = 1;
  return true;
}
export function upgradeAtlasMaps(saved: AtlasState) {
  const capitals = upgradeCapitalMaps(saved);
  const cities = upgradeCityMaps(saved);
  const art = upgradeCapitalArt(saved);
  const visibility = upgradeMapVisibility(saved);
  return capitals || cities || art || visibility;
}
