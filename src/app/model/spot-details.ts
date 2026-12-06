/**
 * Values of the spot detail enums sent by the backend. Their labels are translated
 * ('site.LAKE', 'water.FRESH', 'entry.SHORE'); licence names are the same in every language.
 */

export const SITE_TYPES = ['LAKE', 'QUARRY', 'RESERVOIR', 'RIVER', 'SEA', 'WRECK', 'OTHER'];
export const WATER_TYPES = ['FRESH', 'SALT'];
export const ENTRY_TYPES = ['SHORE', 'BOAT', 'PLATFORM'];

export const LICENCES: Record<string, string> = {
  OPEN_WATER_DIVER: 'Open Water Diver',
  ADVANCED_OPEN_WATER_DIVER: 'Advanced Open Water',
  RESCUE_DIVER: 'Rescue Diver',
  DIVEMASTER: 'Divemaster',
  INSTRUCTOR: 'Instructor',
  CMAS_ONE_STAR: 'CMAS P1 ★',
  CMAS_TWO_STAR: 'CMAS P2 ★★',
  CMAS_THREE_STAR: 'CMAS P3 ★★★',
};

/** [value, label] pairs for a <select> */
export const options = (labels: Record<string, string>) => Object.entries(labels);
