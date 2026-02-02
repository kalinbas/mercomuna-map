import { MapPin, Store, AlertTriangle } from 'lucide-react';
import type { Business } from '../../types';

interface BusinessCardProps {
  business: Business;
  isSelected: boolean;
  onClick: () => void;
}

export function BusinessCard({ business, isSelected, onClick }: BusinessCardProps) {
  return (
    <button
      onClick={onClick}
      className={`
        w-full text-left p-3 border-b border-gray-100 transition-all duration-150
        ${isSelected
          ? 'bg-pink-50 border-l-4 border-l-[#E91E8C] shadow-sm'
          : 'hover:bg-pink-50/50 hover:translate-x-0.5 border-l-4 border-l-transparent'}
      `}
    >
      <div className="flex items-start gap-3">
        <div className={`
          w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0
          ${isSelected ? 'bg-[#E91E8C] text-white' : 'bg-pink-100 text-[#E91E8C]'}
        `}>
          <Store className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-sm text-gray-900 truncate">{business.nombre}</h3>
          <span className="inline-block text-xs text-[#E91E8C] bg-pink-50 px-1.5 py-0.5 rounded mt-1">
            {business.giro}
          </span>
          <div className="flex items-start gap-1 mt-1.5">
            <MapPin className="w-3 h-3 text-gray-400 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-gray-500 line-clamp-2">
              {business.colonia}, {business.alcaldia}
            </p>
          </div>
          {business.geocode_confidence !== 'high' && business.geocode_confidence !== 'medium' && (
            <div className="flex items-center gap-1 mt-1.5 text-amber-600">
              <AlertTriangle className="w-3 h-3 flex-shrink-0" />
              <span className="text-xs">Ubicación aproximada</span>
            </div>
          )}
        </div>
      </div>
    </button>
  );
}
