export interface Point {
  x: number;
  y: number;
}
export interface AtlasFact {
  label: string;
  value: string;
  hidden?: boolean;
}
export interface AtlasPlace extends Point {
  id: string;
  name: string;
  type: string;
  w: number;
  h: number;
  child: string | null;
  hidden?: boolean;
  description: string;
  secret: string;
  hideLink?: boolean;
  facts: AtlasFact[];
  shopType?: string;
  shopRegion?: string;
  siteLieuId?: string;
}
export interface AtlasMap {
  name: string;
  image: string;
  places: AtlasPlace[];
  hidden?: boolean;
  levelName?: string;
  levels?: string[];
}
export interface Terrain {
  cells: number[];
  costs: number[];
}
export interface RoutePoint extends Point {
  km: number;
  cost: number;
}
export type RouteMode = 'direct' | 'auto';
export interface Participant {
  id: string;
  nom: string;
}
export interface Trip {
  id: string | null;
  participants: Participant[];
  start: Point;
  end: Point;
  totalKm: number;
  rolls: number[];
  name: string;
  markerId: string | null;
  route: RoutePoint[] | null;
  mode: RouteMode;
}
export interface AtlasState {
  version: 1;
  maps: Record<string, AtlasMap>;
  capitalMapsVersion: number;
  capitalArtVersion: number;
  mapVisibilityVersion: number;
  installedCityMaps: string[];
  cityAliases?: Record<string, string>;
  party: Point | null;
  trip: Trip | null;
  terrain: Terrain;
}
export type MapAction =
  'add' | 'move' | 'party' | 'measure' | 'trip' | 'terrain' | null;
export interface Destination extends Point {
  name: string;
  markerId: string | null;
  route?: RoutePoint[] | null;
}
