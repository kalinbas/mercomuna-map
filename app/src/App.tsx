import { useState, useCallback, useMemo, useEffect } from 'react';
import { FilterProvider } from './context/FilterContext';
import { Sidebar } from './components/Sidebar/Sidebar';
import { MobileSearchBar } from './components/Sidebar/MobileSearchBar';
import { BusinessMap } from './components/Map/Map';
import { Footer } from './components/Footer/Footer';
import { AboutModal } from './components/AboutModal/AboutModal';
import type { Business } from './types';
import { useFilteredBusinesses } from './hooks/useBusinesses';

type MapBounds = [number, number, number, number] | null; // [west, south, east, north]

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return isMobile;
}

function AppContent() {
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [shouldPanToSelected, setShouldPanToSelected] = useState(false);
  const [mapBounds, setMapBounds] = useState<MapBounds>(null);
  const [showAbout, setShowAbout] = useState(false);
  const { businesses, loading, error } = useFilteredBusinesses();
  const isMobile = useIsMobile();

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
      <div className="h-full w-full flex items-center justify-center bg-gray-100">
        <div className="text-center p-8 bg-white rounded-lg shadow-lg">
          <h1 className="text-xl font-bold text-red-600 mb-2">Error</h1>
          <p className="text-gray-600">No se pudieron cargar los datos de negocios.</p>
          <p className="text-sm text-gray-400 mt-2">{error.message}</p>
        </div>
      </div>
    );
  }

  // Mobile layout: search bar on top, full screen map
  if (isMobile) {
    return (
      <div className="h-full w-full flex flex-col">
        <MobileSearchBar loading={loading} />
        <div className="flex-1 relative">
          {loading && (
            <div className="absolute inset-0 bg-white/75 flex items-center justify-center z-[500]">
              <div className="text-center">
                <div className="w-12 h-12 border-4 border-[#E91E8C] border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p className="mt-4 text-gray-600">Cargando...</p>
              </div>
            </div>
          )}
          <BusinessMap
            onBusinessSelect={handleMapSelect}
            selectedBusiness={selectedBusiness}
            shouldPanToSelected={shouldPanToSelected}
            onBoundsChange={setMapBounds}
          />
          <Footer onAboutClick={() => setShowAbout(true)} />
        </div>
        <AboutModal isOpen={showAbout} onClose={() => setShowAbout(false)} />
      </div>
    );
  }

  // Desktop layout: sidebar + map
  return (
    <div className="h-full w-full flex">
      {/* Sidebar */}
      <div className="flex-shrink-0 h-full">
        <Sidebar
          businesses={listBusinesses}
          totalVisible={visibleBusinesses.length}
          onBusinessSelect={handleSidebarSelect}
          selectedBusiness={selectedBusiness}
          loading={loading}
        />
      </div>

      {/* Map */}
      <div className="flex-1 h-full relative min-w-0">
        {loading && (
          <div className="absolute inset-0 bg-white/75 flex items-center justify-center z-[500]">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-[#E91E8C] border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="mt-4 text-gray-600">Cargando negocios...</p>
            </div>
          </div>
        )}
        <BusinessMap
          onBusinessSelect={handleMapSelect}
          selectedBusiness={selectedBusiness}
          shouldPanToSelected={shouldPanToSelected}
          onBoundsChange={setMapBounds}
        />
        <Footer onAboutClick={() => setShowAbout(true)} />
      </div>
      <AboutModal isOpen={showAbout} onClose={() => setShowAbout(false)} />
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
