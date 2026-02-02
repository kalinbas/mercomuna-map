import { useState, useCallback, useMemo } from 'react';
import { FilterProvider } from './context/FilterContext';
import { Sidebar } from './components/Sidebar/Sidebar';
import { BusinessMap } from './components/Map/Map';
import type { Business } from './types';
import { useFilteredBusinesses } from './hooks/useBusinesses';

type MapBounds = [number, number, number, number] | null; // [west, south, east, north]

function AppContent() {
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [shouldPanToSelected, setShouldPanToSelected] = useState(false);
  const [mapBounds, setMapBounds] = useState<MapBounds>(null);
  const { businesses, loading, error } = useFilteredBusinesses();

  // Filter businesses to those visible in current map bounds
  const visibleBusinesses = useMemo(() => {
    if (!mapBounds) return businesses;
    const [west, south, east, north] = mapBounds;
    return businesses.filter((b) => {
      if (b.lat === null || b.lng === null) return false;
      return b.lat >= south && b.lat <= north && b.lng >= west && b.lng <= east;
    });
  }, [businesses, mapBounds]);

  // Limit to 100 for the list
  const listBusinesses = useMemo(() => {
    return visibleBusinesses.slice(0, 100);
  }, [visibleBusinesses]);

  // Selection from sidebar should pan to business
  const handleSidebarSelect = useCallback((business: Business | null) => {
    setShouldPanToSelected(true);
    setSelectedBusiness(business);
  }, []);

  // Selection from map should NOT pan (already visible)
  const handleMapSelect = useCallback((business: Business | null) => {
    setShouldPanToSelected(false);
    setSelectedBusiness(business);
  }, []);

  if (error) {
    return (
      <div style={{ height: '100%', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f3f4f6' }}>
        <div style={{ textAlign: 'center', padding: '2rem', backgroundColor: 'white', borderRadius: '0.5rem', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#dc2626', marginBottom: '0.5rem' }}>Error</h1>
          <p style={{ color: '#4b5563' }}>No se pudieron cargar los datos de negocios.</p>
          <p style={{ fontSize: '0.875rem', color: '#9ca3af', marginTop: '0.5rem' }}>{error.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100%', width: '100%' }}>
      {/* Sidebar - manages its own width (320px expanded, 48px collapsed) */}
      <div style={{ flexShrink: 0, height: '100%', width: 'auto' }}>
        <Sidebar
          businesses={listBusinesses}
          totalVisible={visibleBusinesses.length}
          onBusinessSelect={handleSidebarSelect}
          selectedBusiness={selectedBusiness}
          loading={loading}
        />
      </div>

      {/* Map - takes remaining space */}
      <div style={{ flex: 1, height: '100%', position: 'relative', minWidth: 0 }}>
        {loading && (
          <div style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(255,255,255,0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 500
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: '3rem',
                height: '3rem',
                border: '4px solid #E91E8C',
                borderTopColor: 'transparent',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                margin: '0 auto'
              }}></div>
              <p style={{ marginTop: '1rem', color: '#4b5563' }}>Cargando negocios...</p>
            </div>
          </div>
        )}
        <BusinessMap
          onBusinessSelect={handleMapSelect}
          selectedBusiness={selectedBusiness}
          shouldPanToSelected={shouldPanToSelected}
          onBoundsChange={setMapBounds}
        />
      </div>
    </div>
  );
}

function App() {
  return (
    <FilterProvider>
      <AppContent />
    </FilterProvider>
  );
}

export default App;
