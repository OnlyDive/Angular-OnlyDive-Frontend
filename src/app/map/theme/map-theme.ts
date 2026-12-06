/**
 * HOW THE MAP LOOKS - edit this file to change colours and what is shown.
 * Any CSS colour works. The dev server reloads the map after saving.
 * dive-map-style.ts applies these values to the map style.
 */
export const MAP_COLORS = {
  // cool greys as in the rest of the app (styles.css), teal only for water
  land: '#eef1f4',
  /** lakes, reservoirs and the sea */
  water: '#93ced6',
  /** rivers, streams and canals */
  river: '#84c3cc',
  waterName: '#0f766e',
  forest: '#dfe9e5',
  park: '#e2ece7',
  /** built-up areas */
  town: '#e6eaee',
  road: '#ffffff',
  /** motorways and main roads */
  mainRoad: '#ffffff',
  border: '#b9c4ce',
  placeName: '#4b5b6b',
  /** outline around names, so they stay readable on any background */
  nameHalo: '#f7f9fb'
};

/** true = visible, false = hidden */
export const MAP_SHOW = {
  forests: true,
  parks: true,
  roads: true,
  /** road numbers like A4 or S7 */
  roadNumbers: false,
  streetNames: false,
  /** narrow paths and tracks for walking */
  paths: false,
  railways: false,
  buildings: false,
  airports: false,
  borders: true,
  cityNames: true,
  villageNames: true,
  regionNames: false,
  waterNames: true
};
