import { useMemo, useRef } from 'react';
import Supercluster from 'supercluster';
import type { Business } from '../types';

interface UseSuperclusterOptions {
  businesses: Business[];
  bounds: [number, number, number, number] | null; // [west, south, east, north]
  zoom: number;
}

interface ClusterFeature {
  type: 'Feature';
  id?: number;
  properties: {
    cluster: boolean;
    cluster_id?: number;
    point_count?: number;
    point_count_abbreviated?: string;
    business?: Business;
  };
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
}

interface PointProperties {
  business: Business;
  cluster: boolean;
}

type SuperclusterInstance = Supercluster<PointProperties, Supercluster.AnyProps>;

export function useSupercluster({ businesses, bounds, zoom }: UseSuperclusterOptions) {
  const superclusterRef = useRef<SuperclusterInstance | null>(null);

  // Convert businesses to GeoJSON points
  const points = useMemo(() => {
    return businesses
      .filter((b) => b.lat !== null && b.lng !== null)
      .map((business) => ({
        type: 'Feature' as const,
        properties: { business, cluster: false },
        geometry: {
          type: 'Point' as const,
          coordinates: [business.lng!, business.lat!] as [number, number],
        },
      }));
  }, [businesses]);

  // Create supercluster index
  const supercluster = useMemo(() => {
    const cluster = new Supercluster<PointProperties, Supercluster.AnyProps>({
      radius: 60,
      maxZoom: 17,
      minZoom: 0,
    });
    cluster.load(points);
    superclusterRef.current = cluster;
    return cluster;
  }, [points]);

  // Get clusters for current viewport
  const clusters = useMemo((): ClusterFeature[] => {
    if (!supercluster || !bounds) return [];
    try {
      return supercluster.getClusters(bounds, Math.floor(zoom)) as ClusterFeature[];
    } catch {
      return [];
    }
  }, [supercluster, bounds, zoom]);

  const getClusterExpansionZoom = (clusterId: number): number => {
    if (!superclusterRef.current) return zoom;
    try {
      return superclusterRef.current.getClusterExpansionZoom(clusterId);
    } catch {
      return zoom + 2;
    }
  };

  return { clusters, supercluster: superclusterRef.current, getClusterExpansionZoom };
}
