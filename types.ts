
import { LatLngExpression } from 'leaflet';

export interface GminaFeature {
  type: "Feature";
  properties: {
    Code_clean: string;
    Name: string;
    Voivodeship: string;
    total_livestock?: number;
    total_sown_area?: number;
  };
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
}

export interface LivestockData {
  Code_clean: string;
  Name: string;
  Voivodeship: string;
  cattle_total_all: number;
  pigs_total_all: number;
  poultry_total_all: number;
}

export interface CropData {
  Code_clean: string;
  Name: string;
  Voivodeship: string;
  total_sown_area: number;
  cereals_total: number;
  winter_wheat: number;
  spring_wheat: number;
  maize_grain: number;
  potatoes: number;
  sugar_beets: number;
  rape_turnip: number;
}

export interface POI {
  id: string;
  name: string;
  lat: number;
  lon: number;
  gmina_code: string;
  created_at: string;
  color: string;
  notes?: string;
}

export interface Supplier extends POI {
  address?: string;
  email?: string;
  homepage?: string;
  phone?: string;
  cattle_total: number;
  pigs_total: number;
  poultry_total: number;
}

export enum PlantType {
  Agricultural = "agricultural",
  Waste = "waste",
  IndustryWastewater = "industry/wastewater",
}

export interface FeedstockConsumption {
  id: string;
  name: string;
  tonsPerYear: number;
}

export interface Plant extends POI {
  operator?: string;
  type: PlantType;
  product_electricity_gwh: number;
  product_heat_gwh: number;
  product_biomethane_gwh: number;
  address?: string;
  homepage?: string;
  phone?: string;
  feedstock_consumption: FeedstockConsumption[];
}

export enum ProjectSiteType {
  Brownfield = "brownfield",
  Greenfield = "greenfield",
}

export interface Project extends POI {
  capacity_gwh: number;
  product_grid_injection: boolean;
  product_bio_lng: boolean;
  product_bio_cng: boolean;
  seller_id?: string;
  seller_website?: string;
  team_sharespace_url?: string;
  site_type: ProjectSiteType;
}

export type ClickMode = 'Set Circle Center' | 'Add Supplier' | 'Add Plant' | 'Add Project';
export type ChoroplethLayer = 'none' | 'livestock' | 'crops';
