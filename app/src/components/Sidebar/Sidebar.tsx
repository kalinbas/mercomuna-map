import { useState } from 'react';
import { MapPin, ChevronLeft, ChevronRight } from 'lucide-react';
import { SearchInput } from './SearchInput';
import { BusinessList } from '../BusinessList/BusinessList';
import { useFilters } from '../../context/FilterContext';
import type { Business } from '../../types';

interface SidebarProps {
  businesses: Business[];
  totalVisible: number;
  onBusinessSelect: (business: Business | null) => void;
  selectedBusiness: Business | null;
  loading?: boolean;
}

export function Sidebar({ businesses, totalVisible, onBusinessSelect, selectedBusiness, loading }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { state: filters, dispatch } = useFilters();

  const hasActiveFilters = filters.search.length > 0;

  // Collapsed state - show only toggle button
  if (isCollapsed) {
    return (
      <div className="h-full bg-white shadow-lg flex flex-col w-12">
        <button
          onClick={() => setIsCollapsed(false)}
          className="p-3 bg-[#E91E8C] text-white hover:bg-[#d11a7d] transition-colors"
          title="Expandir panel"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
        <div className="flex-1 flex flex-col items-center py-4 gap-4">
          <MapPin className="w-5 h-5 text-[#E91E8C]" />
          {hasActiveFilters && (
            <span className="w-2 h-2 bg-[#E91E8C] rounded-full" title="Filtros activos" />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-white shadow-lg flex flex-col w-80">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 bg-[#E91E8C] text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-6 h-6" />
            <h1 className="text-xl font-bold">MERCOMUNA</h1>
          </div>
          <button
            onClick={() => setIsCollapsed(true)}
            className="p-1 hover:bg-white/20 rounded transition-colors"
            title="Colapsar panel"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
        <p className="text-sm opacity-90 mt-1">Mapa de negocios CDMX</p>
      </div>

      {/* Search */}
      <div className="p-4 border-b border-gray-200">
        <SearchInput />
        <div className="mt-2 text-xs text-gray-500 flex items-center justify-between">
          <span>
            {loading ? (
              'Cargando...'
            ) : (
              <>
                {totalVisible > 100
                  ? `${businesses.length} de ${totalVisible.toLocaleString()} en vista`
                  : `${totalVisible.toLocaleString()} en vista`}
              </>
            )}
          </span>
          {hasActiveFilters && (
            <button
              onClick={() => dispatch({ type: 'CLEAR_ALL' })}
              className="text-[#E91E8C] hover:underline"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {/* Business List */}
      <div className="flex-1 overflow-hidden">
        <BusinessList
          businesses={businesses}
          onBusinessSelect={onBusinessSelect}
          selectedBusiness={selectedBusiness}
        />
      </div>
    </div>
  );
}
