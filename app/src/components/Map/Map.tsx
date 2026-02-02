import { useState, useCallback, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMapEvents, useMap } from 'react-leaflet';
import { MapMarkers } from './MapMarkers';
import { LocationButton } from './LocationButton';
import { useFilteredBusinesses } from '../../hooks/useBusinesses';
import type { Business } from '../../types';
import 'leaflet/dist/leaflet.css';

const MEXICO_CITY_CENTER: [number, number] = [19.4326, -99.1332];
const DEFAULT_ZOOM = 11;

interface MapState {
  bounds: [number, number, number, number] | null;
  zoom: number;
}

function MapController({
  onMapChange,
  selectedBusiness,
  shouldPanToSelected,
}: {
  onMapChange: (state: MapState) => void;
  selectedBusiness: Business | null;
  shouldPanToSelected: boolean;
}) {
  const map = useMap();
  const lastSelectedIdRef = useRef<string | null>(null);

  // Handle resize to fix grey areas on mobile
  useEffect(() => {
    const handleResize = () => {
      setTimeout(() => {
        map.invalidateSize();
      }, 100);
    };

    window.addEventListener('resize', handleResize);
    // Also invalidate on mount after a short delay
    handleResize();

    return () => window.removeEventListener('resize', handleResize);
  }, [map]);

  // Initialize bounds on mount
  useEffect(() => {
    const bounds = map.getBounds();
    onMapChange({
      bounds: [
        bounds.getWest(),
        bounds.getSouth(),
        bounds.getEast(),
        bounds.getNorth(),
      ],
      zoom: map.getZoom(),
    });
  }, [map, onMapChange]);

  useMapEvents({
    moveend: () => {
      const bounds = map.getBounds();
      onMapChange({
        bounds: [
          bounds.getWest(),
          bounds.getSouth(),
          bounds.getEast(),
          bounds.getNorth(),
        ],
        zoom: map.getZoom(),
      });
    },
  });

  // Center on selected business (only when selection changes AND shouldPanToSelected is true)
  useEffect(() => {
    if (shouldPanToSelected && selectedBusiness && selectedBusiness.lat && selectedBusiness.lng) {
      if (lastSelectedIdRef.current !== selectedBusiness.id) {
        lastSelectedIdRef.current = selectedBusiness.id;
        map.setView([selectedBusiness.lat, selectedBusiness.lng], 18, { animate: true });
      }
    } else if (!selectedBusiness) {
      lastSelectedIdRef.current = null;
    }
  }, [selectedBusiness, shouldPanToSelected, map]);

  return null;
}

interface BusinessMapProps {
  onBusinessSelect: (business: Business | null) => void;
  selectedBusiness: Business | null;
  shouldPanToSelected: boolean;
  onBoundsChange?: (bounds: [number, number, number, number] | null) => void;
}

export function BusinessMap({ onBusinessSelect, selectedBusiness, shouldPanToSelected, onBoundsChange }: BusinessMapProps) {
  const { businesses } = useFilteredBusinesses();
  const [mapState, setMapState] = useState<MapState>({
    bounds: null,
    zoom: DEFAULT_ZOOM,
  });

  const handleMapChange = useCallback((state: MapState) => {
    setMapState(state);
    onBoundsChange?.(state.bounds);
  }, [onBoundsChange]);

  return (
    <MapContainer
      center={MEXICO_CITY_CENTER}
      zoom={DEFAULT_ZOOM}
      className="h-full w-full"
      zoomControl={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapController onMapChange={handleMapChange} selectedBusiness={selectedBusiness} shouldPanToSelected={shouldPanToSelected} />
      <MapMarkers
        businesses={businesses}
        bounds={mapState.bounds}
        zoom={mapState.zoom}
        onBusinessSelect={onBusinessSelect}
        selectedBusiness={selectedBusiness}
      />
      <LocationButton />
    </MapContainer>
  );
}
