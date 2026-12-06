export interface Spot{
  uuid?: string;
  name:string;
  latitude:number;
  longitude:number;
  commentCount?:number;
  creatorUsername?:string;
  creationDate?:string;
  siteType?: string | null;
  waterType?: string | null;
  entryType?: string | null;
  maxDepth?: number | null;
  recommendedLicence?: string | null;
  description?: string | null;
  region?: string | null;
}

/** details suggested by the backend from open data (OpenStreetMap, Wikidata) */
export interface SpotLookup {
  /** true: on or next to water, false: not, null: the map data could not be checked */
  onWater: boolean | null;
  suggestedName: string | null;
  siteType: string | null;
  waterType: string | null;
  maxDepth: number | null;
  region: string | null;
  sources: string[];
}

export interface WaterTemperature {
  temperature: number | null;
  measuredAt: string | null;
  source: string;
  place: string | null;
  distanceKm: number | null;
  note: string | null;
  /** true when temperature is an estimate from recent air temperatures, not a measurement */
  estimated?: boolean;
  /** newest diver readings from the spot's comments (surface: last 3 days, at depth: last 14 days) */
  reportedSurface?: DiverTemperature | null;
  reportedDepth?: DiverTemperature | null;
}

export interface DiverTemperature {
  temperature: number;
  /** null for a surface reading */
  depth: number | null;
  username: string;
  reportedAt: string;
}
