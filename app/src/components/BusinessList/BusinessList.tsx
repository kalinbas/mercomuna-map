import type { Business } from '../../types';
import { BusinessCard } from './BusinessCard';

interface BusinessListProps {
  businesses: Business[];
  onBusinessSelect: (business: Business | null) => void;
  selectedBusiness: Business | null;
}

export function BusinessList({ businesses, onBusinessSelect, selectedBusiness }: BusinessListProps) {
  if (businesses.length === 0) {
    return (
      <div className="p-6 text-center">
        <div className="w-16 h-16 mx-auto mb-4 bg-pink-50 rounded-full flex items-center justify-center">
          <svg className="w-8 h-8 text-[#E91E8C]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <p className="font-medium text-gray-700">No se encontraron negocios</p>
        <p className="text-sm text-gray-500 mt-1">Intenta cambiar los filtros o buscar otro termino</p>
      </div>
    );
  }

  // Only show first 100 businesses in list for performance
  const displayedBusinesses = businesses.slice(0, 100);

  return (
    <div className="h-full overflow-y-auto">
      {displayedBusinesses.map((business) => (
        <BusinessCard
          key={business.id}
          business={business}
          isSelected={selectedBusiness?.id === business.id}
          onClick={() => onBusinessSelect(business)}
        />
      ))}
      {businesses.length > 100 && (
        <div className="p-4 text-center border-t border-gray-100 bg-gray-50">
          <p className="text-sm text-gray-600">
            Mostrando <span className="font-semibold text-[#E91E8C]">100</span> de{' '}
            <span className="font-semibold">{businesses.length.toLocaleString()}</span> negocios
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Usa el mapa o los filtros para ver mas
          </p>
        </div>
      )}
    </div>
  );
}
