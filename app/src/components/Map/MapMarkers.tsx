import { useEffect, useRef } from 'react';
import { Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useSupercluster } from '../../hooks/useSupercluster';
import type { Business } from '../../types';

// Fix for default marker icon
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// @ts-expect-error - fixing leaflet default icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Custom cluster icon
function createClusterIcon(count: number) {
  let size = 'small';
  let dimensions = 30;

  if (count >= 100) {
    size = 'large';
    dimensions = 50;
  } else if (count >= 10) {
    size = 'medium';
    dimensions = 40;
  }

  return L.divIcon({
    html: `<div class="cluster-marker cluster-marker-${size}">${count}</div>`,
    className: '',
    iconSize: L.point(dimensions, dimensions),
    iconAnchor: L.point(dimensions / 2, dimensions / 2),
  });
}

// Custom pink marker SVG
const pinkMarkerSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="24" height="36">
  <path d="M12 0C5.4 0 0 5.4 0 12c0 7.2 12 24 12 24s12-16.8 12-24c0-6.6-5.4-12-12-12z" fill="#E91E8C"/>
  <circle cx="12" cy="12" r="5" fill="white"/>
</svg>
`;

const selectedMarkerSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="32" height="48">
  <path d="M12 0C5.4 0 0 5.4 0 12c0 7.2 12 24 12 24s12-16.8 12-24c0-6.6-5.4-12-12-12z" fill="#0EA5E9" stroke="#fff" stroke-width="2"/>
  <circle cx="12" cy="12" r="5" fill="white"/>
</svg>
`;

// Custom business icon
const businessIcon = L.divIcon({
  html: pinkMarkerSvg,
  className: '',
  iconSize: L.point(24, 36),
  iconAnchor: L.point(12, 36),
  popupAnchor: L.point(0, -36),
});

const selectedBusinessIcon = L.divIcon({
  html: selectedMarkerSvg,
  className: '',
  iconSize: L.point(32, 48),
  iconAnchor: L.point(16, 48),
  popupAnchor: L.point(0, -48),
});

interface MapMarkersProps {
  businesses: Business[];
  bounds: [number, number, number, number] | null;
  zoom: number;
  onBusinessSelect: (business: Business | null) => void;
  selectedBusiness: Business | null;
}

export function MapMarkers({
  businesses,
  bounds,
  zoom,
  onBusinessSelect,
  selectedBusiness,
}: MapMarkersProps) {
  const map = useMap();
  const { clusters, getClusterExpansionZoom } = useSupercluster({
    businesses,
    bounds,
    zoom,
  });
  const markerRefs = useRef<Map<string, L.Marker>>(new Map());

  // Open popup when business is selected from list
  useEffect(() => {
    if (selectedBusiness) {
      const marker = markerRefs.current.get(selectedBusiness.id);
      if (marker) {
        marker.openPopup();
      }
    }
  }, [selectedBusiness]);

  return (
    <>
      {clusters.map((cluster) => {
        const [lng, lat] = cluster.geometry.coordinates;
        const { cluster: isCluster, point_count: pointCount, business } = cluster.properties;

        if (isCluster && pointCount) {
          return (
            <Marker
              key={`cluster-${cluster.id}`}
              position={[lat, lng]}
              icon={createClusterIcon(pointCount)}
              eventHandlers={{
                click: () => {
                  const expansionZoom = getClusterExpansionZoom(cluster.id as number);
                  map.setView([lat, lng], expansionZoom, { animate: true });
                },
              }}
            />
          );
        }

        if (business) {
          const isSelected = selectedBusiness?.id === business.id;
          return (
            <Marker
              key={business.id}
              position={[lat, lng]}
              icon={isSelected ? selectedBusinessIcon : businessIcon}
              ref={(ref) => {
                if (ref) {
                  markerRefs.current.set(business.id, ref);
                }
              }}
              eventHandlers={{
                click: () => onBusinessSelect(business),
              }}
            >
              <Popup>
                <div className="min-w-56">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-block px-2 py-0.5 bg-pink-100 text-[#E91E8C] text-xs font-medium rounded">
                      {business.giro}
                    </span>
                  </div>
                  <h3 className="font-bold text-base text-gray-900 mb-2">{business.nombre}</h3>
                  <div className="space-y-1 text-sm text-gray-600">
                    <p>{business.direccion}</p>
                    <p className="text-gray-500">
                      {business.colonia}, {business.alcaldia}
                    </p>
                  </div>
                  {business.geocode_confidence !== 'high' && business.geocode_confidence !== 'medium' && (
                    <div className="flex items-center gap-1 mt-2 text-amber-600 text-xs">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      <span>Ubicación aproximada</span>
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        }

        return null;
      })}
    </>
  );
}
