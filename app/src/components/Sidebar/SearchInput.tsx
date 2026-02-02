import { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { useFilters } from '../../context/FilterContext';

export function SearchInput() {
  const { state, dispatch } = useFilters();
  const [inputValue, setInputValue] = useState(state.search);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch({ type: 'SET_SEARCH', payload: inputValue });
    }, 300);

    return () => clearTimeout(timer);
  }, [inputValue, dispatch]);

  const handleClear = () => {
    setInputValue('');
    dispatch({ type: 'SET_SEARCH', payload: '' });
  };

  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
      <input
        type="text"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        placeholder="Buscar negocio, direccion, colonia..."
        className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cdmx-pink focus:border-transparent text-sm"
      />
      {inputValue && (
        <button
          onClick={handleClear}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
