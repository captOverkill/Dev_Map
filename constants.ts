
export const DEFAULT_MAP_CENTER: [number, number] = [52.0, 19.0];
export const DEFAULT_MAP_ZOOM = 7;
export const DEFAULT_CIRCLE_RADIUS_KM = 50.0;

export const PROJECT_COLORS = [
  '#e41a1c', '#377eb8', '#4daf4a', '#984ea3', '#ff7f00',
  '#ffff33', '#a65628', '#f781bf', '#999999', '#8dd3c7',
  '#bebada', '#fb8072', '#80b1d3', '#fdb462', '#b3de69'
];

export const SUPPLIER_DEFAULT_COLOR = '#d9534f';
export const PLANT_DEFAULT_COLOR = '#5cb85c';
export const PROJECT_DEFAULT_COLOR = '#428bca';

// Conversion factors for feedstock potential calculation (example values)
// tons of manure per head per year
export const CATTLE_MANURE_FACTOR = 10; 
export const PIG_MANURE_FACTOR = 1;
export const POULTRY_MANURE_FACTOR = 0.02;

export const AVAILABLE_FEEDSTOCKS = [
  "Cattle Manure",
  "Pig Manure",
  "Poultry Manure",
  "Maize Silage",
  "Grass Silage",
  "Sugar Beet Pulp",
  "Other"
];
