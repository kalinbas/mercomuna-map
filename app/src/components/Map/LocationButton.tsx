import { useState } from 'react';
import { useMap } from 'react-leaflet';
import { Locate, Loader2 } from 'lucide-react';
import L from 'leaflet';

export function LocationButton() {
  const map = useMap();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userMarker, setUserMarker] = useState<L.CircleMarker | null>(null);

  const handleClick = () => {
    if (!navigator.geolocation) {
      setError('Tu navegador no soporta geolocalización');
      return;
    }

    setIsLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;

        // Remove previous marker if exists
        if (userMarker) {
          userMarker.remove();
        }

        // Add a marker for user's position
        const marker = L.circleMarker([latitude, longitude], {
          radius: 10,
          fillColor: '#3b82f6',
          fillOpacity: 1,
          color: '#ffffff',
          weight: 3,
        }).addTo(map);

        // Add a pulsing circle around the marker
        const pulseCircle = L.circleMarker([latitude, longitude], {
          radius: 20,
          fillColor: '#3b82f6',
          fillOpacity: 0.3,
          color: '#3b82f6',
          weight: 1,
        }).addTo(map);

        setUserMarker(marker);

        // Pan to user's location
        map.setView([latitude, longitude], 18, { animate: true });

        setIsLoading(false);

        // Remove pulse circle after animation
        setTimeout(() => {
          pulseCircle.remove();
        }, 2000);
      },
      (err) => {
        setIsLoading(false);
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setError('Permiso de ubicación denegado');
            break;
          case err.POSITION_UNAVAILABLE:
            setError('Ubicación no disponible');
            break;
          case err.TIMEOUT:
            setError('Tiempo de espera agotado');
            break;
          default:
            setError('Error al obtener ubicación');
        }
        // Clear error after 3 seconds
        setTimeout(() => setError(null), 3000);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  return (
    <div className="leaflet-top leaflet-right" style={{ marginTop: '10px', marginRight: '10px' }}>
      <div className="leaflet-control">
        <button
          onClick={handleClick}
          disabled={isLoading}
          className="flex items-center justify-center w-10 h-10 bg-white rounded-md shadow-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors border border-gray-300"
          title="Ir a mi ubicación"
        >
          {isLoading ? (
            <Loader2 className="w-5 h-5 text-gray-600 animate-spin" />
          ) : (
            <Locate className="w-5 h-5 text-gray-600" />
          )}
        </button>
        {error && (
          <div className="mt-2 px-3 py-2 bg-red-100 text-red-700 text-xs rounded-md shadow-md max-w-48">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
