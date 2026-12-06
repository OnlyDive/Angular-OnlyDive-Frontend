import type { StyleSpecification } from 'maplibre-gl';
import { MAP_COLORS as C, MAP_SHOW as SHOW } from './map-theme';

/**
 * The base map is OpenFreeMap's "positron" vector style (free, no API key, OpenStreetMap data).
 * It is downloaded at runtime and repainted with the values from map-theme.ts.
 */
const BASE_STYLE = 'https://tiles.openfreemap.org/styles/positron';

export const VECTOR_ATTRIBUTION =
  '<a href="https://openfreemap.org">OpenFreeMap</a> &copy; <a href="https://openmaptiles.org">OpenMapTiles</a> ' +
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

/** Polish names where the data has them, otherwise the local name */
const NAME = ['coalesce', ['get', 'name:pl'], ['get', 'name:latin'], ['get', 'name']];

export async function loadDiveStyle(): Promise<StyleSpecification> {
  const response = await fetch(BASE_STYLE, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`map style: HTTP ${response.status}`);
  const style: any = await response.json();
  style.layers = style.layers.filter(visible).map(paint);
  return style;
}

function visible({ id }: { id: string }): boolean {
  if (id.startsWith('highway-shield') || id.startsWith('road_shield')) return SHOW.roadNumbers;
  if (id === 'highway_path' || id === 'highway-name-path') return SHOW.paths;
  if (id.startsWith('highway-name')) return SHOW.streetNames;
  if (id.startsWith('highway_') || id.startsWith('tunnel_') || id.startsWith('road_')) return SHOW.roads;
  if (id.startsWith('railway')) return SHOW.railways;
  if (id === 'building') return SHOW.buildings;
  if (id.startsWith('aeroway') || id === 'airport') return SHOW.airports;
  if (id.startsWith('boundary')) return SHOW.borders && id !== 'boundary_disputed';
  if (id === 'park') return SHOW.parks;
  if (id === 'landcover_wood') return SHOW.forests;
  if (id.startsWith('label_city') || id === 'label_town') return SHOW.cityNames;
  if (id === 'label_village' || id === 'label_other') return SHOW.villageNames;
  if (id === 'label_state') return SHOW.regionNames;
  if (id.startsWith('water_name') || id === 'waterway_line_label') return SHOW.waterNames;
  return true;
}

function paint(layer: any): any {
  const id: string = layer.id;
  const set = (values: Record<string, unknown>) => ({ ...layer, paint: { ...layer.paint, ...values } });
  const label = (color: string) => ({
    ...layer,
    layout: { ...layer.layout, 'text-field': NAME },
    paint: { ...layer.paint, 'text-color': color, 'text-halo-color': C.nameHalo, 'text-halo-width': 1.4 }
  });

  if (id === 'background') return set({ 'background-color': C.land });
  if (id === 'water') return set({ 'fill-color': C.water });
  if (id === 'waterway') return set({ 'line-color': C.river });
  // lake names: once in the middle of the lake, also when the lake is bent
  if (id === 'water_name_line_label') {
    const named = label(C.waterName);
    return { ...named, layout: { ...named.layout, 'symbol-placement': 'line-center', 'text-max-angle': 80, 'text-size': 12 } };
  }
  if (id.startsWith('water_name') || id === 'waterway_line_label') return label(C.waterName);
  // forests from further away than the base style shows them
  if (id === 'landcover_wood') return { ...set({ 'fill-color': C.forest, 'fill-opacity': 0.8 }), minzoom: 6 };
  if (id === 'park') return set({ 'fill-color': C.park });
  if (id === 'landuse_residential') return set({ 'fill-color': C.town });
  if (id.startsWith('boundary')) return set({ 'line-color': C.border });
  // villages only when zoomed in, so the overview stays calm; no black dots next to towns
  if (id.startsWith('label_')) {
    const named = label(C.placeName);
    const { 'icon-image': _dot, ...layout } = named.layout;
    const village = id === 'label_village' || id === 'label_other';
    return { ...named, layout: { ...layout, 'text-anchor': 'center' }, ...(village ? { minzoom: 11 } : {}) };
  }
  if (id.startsWith('highway-name')) return label(C.placeName);
  if (layer.type === 'line' && /^(highway|tunnel|road)_/.test(id)) {
    return set({ 'line-color': /motorway|major/.test(id) ? C.mainRoad : C.road });
  }
  return layer;
}
