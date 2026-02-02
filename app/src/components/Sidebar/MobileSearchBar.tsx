import { MapPin, Search, X } from 'lucide-react';
import { useFilters } from '../../context/FilterContext';

interface MobileSearchBarProps {
  loading?: boolean;
}

export function MobileSearchBar({ loading }: MobileSearchBarProps) {
  const { state: filters, dispatch } = useFilters();

  return (
    <div className="bg-[#E91E8C] px-3 py-2 shadow-md z-[1000] flex items-center gap-3">
      {/* Header */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <MapPin className="w-5 h-5 text-white" />
        <div>
          <h1 className="text-white font-bold text-sm leading-tight">MERCOMUNA</h1>
          <p className="text-white/80 text-[10px] leading-tight">Negocios CDMX</p>
        </div>
      </div>
      {/* Search */}
      <div className="relative flex-1">
        <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={filters.search}
          onChange={(e) => dispatch({ type: 'SET_SEARCH', payload: e.target.value })}
          placeholder={loading ? 'Cargando...' : 'Buscar...'}
          disabled={loading}
          className="w-full pl-8 pr-8 py-1.5 text-sm rounded-md border-0 focus:ring-2 focus:ring-white/50 disabled:bg-gray-100"
        />
        {filters.search && (
          <button
            onClick={() => dispatch({ type: 'SET_SEARCH', payload: '' })}
            className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
