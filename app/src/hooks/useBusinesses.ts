import { useState, useEffect, useMemo } from 'react';
import Fuse from 'fuse.js';
import type { BusinessData } from '../types';
import { useFilters } from '../context/FilterContext';

const FUSE_OPTIONS = {
  keys: [
    { name: 'nombre', weight: 0.5 },
    { name: 'direccion', weight: 0.3 },
    { name: 'colonia', weight: 0.2 },
  ],
  threshold: 0.3,
  ignoreLocation: true,
  minMatchCharLength: 2,
};

export function useBusinessData() {
  const [data, setData] = useState<BusinessData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}data/businesses.json`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load business data');
        return res.json();
      })
      .then(setData)
      .catch(setError)
      .finally(() => setLoading(false));
  }, []);

  return { data, loading, error };
}

export function useFilteredBusinesses() {
  const { data, loading, error } = useBusinessData();
  const { state: filters } = useFilters();

  // Filter businesses with valid coordinates
  const filtered = useMemo(() => {
    if (!data) return [];
    return data.businesses.filter((b) => b.lat !== null && b.lng !== null);
  }, [data]);

  // Create Fuse instance for search
  const fuse = useMemo(() => {
    return new Fuse(filtered, FUSE_OPTIONS);
  }, [filtered]);

  // Apply search
  const searchResults = useMemo(() => {
    if (!filters.search || filters.search.length < 2) {
      return filtered;
    }
    return fuse.search(filters.search).map((result) => result.item);
  }, [fuse, filters.search, filtered]);

  return {
    businesses: searchResults,
    allBusinesses: data?.businesses ?? [],
    filterOptions: data?.filters,
    metadata: data?.metadata,
    totalCount: data?.businesses.length ?? 0,
    filteredCount: searchResults.length,
    loading,
    error,
  };
}
