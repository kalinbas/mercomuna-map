export interface Business {
  id: string;
  nombre: string;
  direccion: string;
  colonia: string;
  alcaldia: string;
  giro: string;
  lat: number | null;
  lng: number | null;
  geocode_confidence: 'high' | 'medium' | 'low' | 'borough' | 'failed';
}

export interface FilterOption {
  id: string;
  name: string;
  count: number;
}

export interface BusinessData {
  metadata: {
    generated_at: string;
    total_businesses: number;
    boroughs: number;
    categories: number;
    geocoding_stats: {
      high_confidence: number;
      low_confidence: number;
      borough_fallback: number;
      failed: number;
    };
  };
  businesses: Business[];
  filters: {
    alcaldias: FilterOption[];
    giros: FilterOption[];
  };
}

export interface FilterState {
  search: string;
}

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export type FilterAction =
  | { type: 'SET_SEARCH'; payload: string }
  | { type: 'CLEAR_ALL' };
