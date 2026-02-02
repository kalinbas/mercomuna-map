#!/usr/bin/env python3
"""
Geocode business addresses using Google and Mapbox APIs with fallback strategy.

Strategy:
1. Try Google Geocoding API first (best accuracy)
2. Fall back to Mapbox for low-confidence results
3. Take best result from both providers
4. Validate coordinates are within CDMX polygon
5. Fix outliers using colonia/alcaldia centers

Usage:
    python geocode.py              # Run full geocoding
    python geocode.py --reset      # Reset and start fresh
    python geocode.py --limit 100  # Process only 100 businesses (for testing)
"""

import sys
sys.stdout.reconfigure(line_buffering=True)

import json
import os
import time
from pathlib import Path
from collections import defaultdict
import requests

# Directories
DATA_DIR = Path(__file__).parent.parent / "data"
SCRAPED_FILE = DATA_DIR / "scraped" / "businesses.json"
OUTPUT_FILE = DATA_DIR / "geocoded" / "businesses_geocoded.json"
CACHE_DIR = DATA_DIR.parent / "cache"
GOOGLE_CACHE_FILE = CACHE_DIR / "google_cache.json"
MAPBOX_CACHE_FILE = CACHE_DIR / "mapbox_cache.json"
CDMX_BOUNDARY_FILE = DATA_DIR / "cdmx_boundary.geojson"

# API Keys
GOOGLE_API_KEY = os.environ.get("GOOGLE_API_KEY", "")
MAPBOX_TOKEN = os.environ.get("MAPBOX_ACCESS_TOKEN", "")

# API URLs
GOOGLE_GEOCODE_URL = "https://maps.googleapis.com/maps/api/geocode/json"
MAPBOX_GEOCODE_URL = "https://api.mapbox.com/geocoding/v5/mapbox.places"

# Rate limiting
GOOGLE_RATE_LIMIT = 0.05  # 20 requests/second
MAPBOX_RATE_LIMIT = 0.1   # 10 requests/second

# Mexico City bounding box for Mapbox
MEXICO_CITY_BBOX = "-99.4,-19.0,-98.9,19.6"

# Borough center coordinates (final fallback)
BOROUGH_CENTERS = {
    "ALVARO OBREGON": (19.3574, -99.2454),
    "AZCAPOTZALCO": (19.4869, -99.1837),
    "BENITO JUAREZ": (19.3984, -99.1676),
    "COYOACAN": (19.3467, -99.1617),
    "CUAJIMALPA DE MORELOS": (19.3559, -99.2911),
    "CUAUHTEMOC": (19.4326, -99.1332),
    "GUSTAVO A. MADERO": (19.4969, -99.1185),
    "GUSTAVO A MADERO": (19.4969, -99.1185),
    "IZTACALCO": (19.3953, -99.0975),
    "IZTAPALAPA": (19.3552, -99.0522),
    "LA MAGDALENA CONTRERAS": (19.3181, -99.2270),
    "MAGDALENA CONTRERAS": (19.3181, -99.2270),
    "MIGUEL HIDALGO": (19.4326, -99.1918),
    "MILPA ALTA": (19.1926, -99.0230),
    "TLAHUAC": (19.2847, -99.0045),
    "TLALPAN": (19.2930, -99.1661),
    "VENUSTIANO CARRANZA": (19.4239, -99.1070),
    "XOCHIMILCO": (19.2614, -99.1036),
}

# Confidence ranking (higher is better)
CONF_RANK = {
    "high": 4,
    "medium": 3,
    "low": 2,
    "borough": 1,
    "failed": 0,
}


def load_json(filepath: Path) -> dict | list:
    """Load JSON file."""
    if filepath.exists():
        with open(filepath, "r", encoding="utf-8") as f:
            return json.load(f)
    return {}


def save_json(filepath: Path, data: dict | list):
    """Save JSON file."""
    filepath.parent.mkdir(parents=True, exist_ok=True)
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def cache_key(direccion: str, colonia: str, alcaldia: str) -> str:
    """Generate cache key from address components."""
    return f"{direccion}|{colonia}|{alcaldia}".lower().strip()


# ============================================================================
# Point-in-Polygon Check for CDMX boundary
# ============================================================================

def point_in_polygon(x: float, y: float, polygon: list) -> bool:
    """Check if a point (x, y) is inside a polygon using ray casting algorithm."""
    n = len(polygon)
    inside = False
    p1x, p1y = polygon[0]
    for i in range(1, n + 1):
        p2x, p2y = polygon[i % n]
        if y > min(p1y, p2y):
            if y <= max(p1y, p2y):
                if x <= max(p1x, p2x):
                    if p1y != p2y:
                        xinters = (y - p1y) * (p2x - p1x) / (p2y - p1y) + p1x
                    if p1x == p2x or x <= xinters:
                        inside = not inside
        p1x, p1y = p2x, p2y
    return inside


def load_cdmx_polygon() -> list:
    """Load Mexico City boundary polygon from GeoJSON."""
    if not CDMX_BOUNDARY_FILE.exists():
        print(f"Warning: CDMX boundary file not found at {CDMX_BOUNDARY_FILE}")
        return None

    geojson = load_json(CDMX_BOUNDARY_FILE)
    feature = geojson["features"][0]
    return feature["geometry"]["coordinates"][0]


def is_in_cdmx(lat: float, lng: float, polygon: list) -> bool:
    """Check if coordinates are within Mexico City polygon."""
    if lat is None or lng is None or polygon is None:
        return True  # Assume valid if we can't check
    return point_in_polygon(lng, lat, polygon)


# ============================================================================
# Google Geocoding
# ============================================================================

def geocode_google(
    session: requests.Session,
    cache: dict,
    direccion: str,
    colonia: str,
    alcaldia: str,
) -> dict:
    """Geocode using Google Geocoding API."""
    key = cache_key(direccion, colonia, alcaldia)

    if key in cache:
        return cache[key]

    address = f"{direccion}, {colonia}, {alcaldia}, Ciudad de Mexico, Mexico"

    try:
        response = session.get(
            GOOGLE_GEOCODE_URL,
            params={
                "address": address,
                "key": GOOGLE_API_KEY,
                "components": "country:MX",
            },
            timeout=10,
        )
        response.raise_for_status()
        data = response.json()

        if data.get("status") == "OK" and data.get("results"):
            result_data = data["results"][0]
            location = result_data["geometry"]["location"]
            location_type = result_data["geometry"].get("location_type", "APPROXIMATE")

            # Determine confidence based on location_type
            if location_type == "ROOFTOP":
                confidence = "high"
            elif location_type == "RANGE_INTERPOLATED":
                confidence = "medium"
            elif location_type == "GEOMETRIC_CENTER":
                confidence = "low"
            else:
                confidence = "borough"

            result = {
                "lat": location["lat"],
                "lng": location["lng"],
                "confidence": confidence,
                "source": "google",
            }
            cache[key] = result
            return result

        elif data.get("status") == "ZERO_RESULTS":
            result = {"lat": None, "lng": None, "confidence": "failed", "source": "google"}
            cache[key] = result
            return result

        elif data.get("status") == "OVER_QUERY_LIMIT":
            print("  Google rate limited! Waiting 60 seconds...")
            time.sleep(60)
            return geocode_google(session, cache, direccion, colonia, alcaldia)

    except requests.RequestException as e:
        print(f"  Google API error: {e}")

    return {"lat": None, "lng": None, "confidence": "failed", "source": "google"}


# ============================================================================
# Mapbox Geocoding
# ============================================================================

def geocode_mapbox(
    session: requests.Session,
    cache: dict,
    direccion: str,
    colonia: str,
    alcaldia: str,
) -> dict:
    """Geocode using Mapbox Geocoding API."""
    key = cache_key(direccion, colonia, alcaldia)

    if key in cache:
        return cache[key]

    query = f"{direccion}, {colonia}, {alcaldia}, Ciudad de Mexico"

    try:
        response = session.get(
            f"{MAPBOX_GEOCODE_URL}/{requests.utils.quote(query)}.json",
            params={
                "access_token": MAPBOX_TOKEN,
                "country": "MX",
                "bbox": MEXICO_CITY_BBOX,
                "limit": 1,
                "types": "address,poi",
            },
            timeout=10,
        )
        response.raise_for_status()
        data = response.json()

        if data.get("features"):
            feature = data["features"][0]
            coords = feature["geometry"]["coordinates"]
            relevance = feature.get("relevance", 0)

            if relevance > 0.8:
                confidence = "high"
            elif relevance > 0.5:
                confidence = "medium"
            else:
                confidence = "low"

            result = {
                "lat": coords[1],
                "lng": coords[0],
                "confidence": confidence,
                "source": "mapbox",
            }
            cache[key] = result
            return result

    except requests.RequestException as e:
        print(f"  Mapbox API error: {e}")

    # Fallback: try colonia only
    colonia_key = f"|{colonia}|{alcaldia}".lower().strip()
    if colonia_key in cache:
        result = cache[colonia_key].copy()
        result["confidence"] = "low"
        cache[key] = result
        return result

    colonia_query = f"{colonia}, {alcaldia}, Ciudad de Mexico"
    try:
        response = session.get(
            f"{MAPBOX_GEOCODE_URL}/{requests.utils.quote(colonia_query)}.json",
            params={
                "access_token": MAPBOX_TOKEN,
                "country": "MX",
                "bbox": MEXICO_CITY_BBOX,
                "limit": 1,
                "types": "neighborhood,locality",
            },
            timeout=10,
        )
        response.raise_for_status()
        data = response.json()

        if data.get("features"):
            feature = data["features"][0]
            coords = feature["geometry"]["coordinates"]

            result = {
                "lat": coords[1],
                "lng": coords[0],
                "confidence": "low",
                "source": "mapbox",
            }
            cache[colonia_key] = result
            cache[key] = result
            return result

    except requests.RequestException as e:
        print(f"  Mapbox colonia fallback error: {e}")

    return {"lat": None, "lng": None, "confidence": "failed", "source": "mapbox"}


# ============================================================================
# Main Geocoding Logic
# ============================================================================

def geocode_business(
    session: requests.Session,
    google_cache: dict,
    mapbox_cache: dict,
    direccion: str,
    colonia: str,
    alcaldia: str,
    use_google: bool,
    use_mapbox: bool,
) -> dict:
    """
    Geocode a business using available APIs.
    Returns the best result based on confidence.
    """
    results = []

    # Try Google first (usually better accuracy)
    if use_google:
        google_key = cache_key(direccion, colonia, alcaldia)
        need_api_call = google_key not in google_cache

        if need_api_call:
            time.sleep(GOOGLE_RATE_LIMIT)

        google_result = geocode_google(session, google_cache, direccion, colonia, alcaldia)
        if google_result["lat"] is not None:
            results.append(google_result)

    # Try Mapbox
    if use_mapbox:
        mapbox_key = cache_key(direccion, colonia, alcaldia)
        need_api_call = mapbox_key not in mapbox_cache

        if need_api_call:
            time.sleep(MAPBOX_RATE_LIMIT)

        mapbox_result = geocode_mapbox(session, mapbox_cache, direccion, colonia, alcaldia)
        if mapbox_result["lat"] is not None:
            results.append(mapbox_result)

    # Select best result
    if results:
        best = max(results, key=lambda r: CONF_RANK.get(r["confidence"], 0))
        return best

    # Final fallback: borough center
    alcaldia_upper = alcaldia.upper().strip()
    if alcaldia_upper in BOROUGH_CENTERS:
        lat, lng = BOROUGH_CENTERS[alcaldia_upper]
        return {
            "lat": lat,
            "lng": lng,
            "confidence": "borough",
            "source": "fallback",
        }

    return {"lat": None, "lng": None, "confidence": "failed", "source": "none"}


def fix_outliers(businesses: list, cdmx_polygon: list) -> tuple[list, int]:
    """
    Fix businesses with coordinates outside CDMX by using colonia centers.
    Returns updated businesses and count of fixed outliers.
    """
    if cdmx_polygon is None:
        return businesses, 0

    # Calculate colonia centers from valid businesses
    colonia_coords = defaultdict(list)

    for b in businesses:
        lat, lng = b.get("lat"), b.get("lng")
        if lat is not None and lng is not None and is_in_cdmx(lat, lng, cdmx_polygon):
            key = (b["colonia"].lower().strip(), b["alcaldia"].lower().strip())
            colonia_coords[key].append((lat, lng))

    # Calculate average for each colonia
    colonia_centers = {}
    for key, coords in colonia_coords.items():
        avg_lat = sum(c[0] for c in coords) / len(coords)
        avg_lng = sum(c[1] for c in coords) / len(coords)
        colonia_centers[key] = (avg_lat, avg_lng)

    # Fix outliers
    fixed_count = 0

    for b in businesses:
        lat, lng = b.get("lat"), b.get("lng")

        if lat is None or lng is None:
            continue

        if not is_in_cdmx(lat, lng, cdmx_polygon):
            # Try colonia center
            key = (b["colonia"].lower().strip(), b["alcaldia"].lower().strip())

            if key in colonia_centers:
                center = colonia_centers[key]
                b["lat"] = center[0]
                b["lng"] = center[1]
                b["geocode_confidence"] = "low"
                b["geocode_source"] = "colonia_center"
                fixed_count += 1
            else:
                # Try alcaldia center
                alcaldia_key = b["alcaldia"].lower().strip()
                alcaldia_coords = [
                    (lat, lng) for (col, alc), (lat, lng) in colonia_centers.items()
                    if alc == alcaldia_key
                ]

                if alcaldia_coords:
                    avg_lat = sum(c[0] for c in alcaldia_coords) / len(alcaldia_coords)
                    avg_lng = sum(c[1] for c in alcaldia_coords) / len(alcaldia_coords)
                    b["lat"] = avg_lat
                    b["lng"] = avg_lng
                    b["geocode_confidence"] = "borough"
                    b["geocode_source"] = "alcaldia_center"
                    fixed_count += 1

    return businesses, fixed_count


def geocode_businesses(reset: bool = False, limit: int = None):
    """Main geocoding function."""
    # Check API keys
    use_google = bool(GOOGLE_API_KEY)
    use_mapbox = bool(MAPBOX_TOKEN)

    if not use_google and not use_mapbox:
        print("Error: No API keys found!")
        print("Set GOOGLE_API_KEY or MAPBOX_ACCESS_TOKEN environment variables.")
        return

    print(f"APIs available: Google={use_google}, Mapbox={use_mapbox}")

    # Load scraped businesses
    if not SCRAPED_FILE.exists():
        print(f"Error: Scraped data not found at {SCRAPED_FILE}")
        print("Run scrape_businesses.py first.")
        return

    businesses = load_json(SCRAPED_FILE)
    print(f"Loaded {len(businesses)} businesses from scraped data")

    # Load caches
    google_cache = {} if reset else load_json(GOOGLE_CACHE_FILE)
    mapbox_cache = {} if reset else load_json(MAPBOX_CACHE_FILE)
    print(f"Loaded caches: Google={len(google_cache)}, Mapbox={len(mapbox_cache)}")

    # Load CDMX polygon
    cdmx_polygon = load_cdmx_polygon()
    if cdmx_polygon:
        print(f"Loaded CDMX polygon with {len(cdmx_polygon)} vertices")

    # Determine how many to process
    end_index = len(businesses)
    if limit:
        end_index = min(limit, len(businesses))

    # Setup session
    session = requests.Session()

    # Stats
    stats = {"high": 0, "medium": 0, "low": 0, "borough": 0, "failed": 0}
    api_calls = {"google": 0, "mapbox": 0}

    geocoded = []

    print(f"\nGeocoding {end_index} businesses...")

    for i in range(end_index):
        business = businesses[i]

        # Check if we need API calls
        key = cache_key(business["direccion"], business["colonia"], business["alcaldia"])
        if use_google and key not in google_cache:
            api_calls["google"] += 1
        if use_mapbox and key not in mapbox_cache:
            api_calls["mapbox"] += 1

        result = geocode_business(
            session,
            google_cache,
            mapbox_cache,
            business["direccion"],
            business["colonia"],
            business["alcaldia"],
            use_google,
            use_mapbox,
        )

        geocoded_business = {
            **business,
            "id": f"b-{i:05d}",
            "lat": result["lat"],
            "lng": result["lng"],
            "geocode_confidence": result["confidence"],
            "geocode_source": result["source"],
        }
        geocoded.append(geocoded_business)

        stats[result["confidence"]] += 1

        # Save progress every 100 businesses
        if (i + 1) % 100 == 0:
            save_json(GOOGLE_CACHE_FILE, google_cache)
            save_json(MAPBOX_CACHE_FILE, mapbox_cache)

            total = sum(stats.values())
            print(
                f"  Progress: {i + 1}/{end_index} | "
                f"API calls: G={api_calls['google']}, M={api_calls['mapbox']} | "
                f"High: {stats['high']}, Med: {stats['medium']}, Low: {stats['low']}"
            )

    # Fix outliers
    print("\nValidating coordinates against CDMX boundary...")
    geocoded, fixed_count = fix_outliers(geocoded, cdmx_polygon)
    if fixed_count > 0:
        print(f"  Fixed {fixed_count} outliers using colonia/alcaldia centers")

    # Recalculate stats after fixing outliers
    stats = {"high": 0, "medium": 0, "low": 0, "borough": 0, "failed": 0}
    for b in geocoded:
        conf = b.get("geocode_confidence", "failed")
        if conf in stats:
            stats[conf] += 1
        else:
            stats["failed"] += 1

    # Save results
    save_json(GOOGLE_CACHE_FILE, google_cache)
    save_json(MAPBOX_CACHE_FILE, mapbox_cache)
    save_json(OUTPUT_FILE, geocoded)

    # Print final stats
    total = len(geocoded)
    print(f"\n{'=' * 60}")
    print("GEOCODING COMPLETE")
    print(f"{'=' * 60}")
    print(f"Total processed: {total:,}")
    print(f"API calls: Google={api_calls['google']:,}, Mapbox={api_calls['mapbox']:,}")
    print(f"\n--- Confidence Levels ---")
    print(f"  High:    {stats['high']:,} ({stats['high']/total*100:.1f}%)")
    print(f"  Medium:  {stats['medium']:,} ({stats['medium']/total*100:.1f}%)")
    print(f"  Low:     {stats['low']:,} ({stats['low']/total*100:.1f}%)")
    print(f"  Borough: {stats['borough']:,} ({stats['borough']/total*100:.1f}%)")
    print(f"  Failed:  {stats['failed']:,} ({stats['failed']/total*100:.1f}%)")

    high_medium = stats['high'] + stats['medium']
    print(f"\n  High + Medium: {high_medium:,} ({high_medium/total*100:.1f}%)")

    print(f"\nOutput saved to: {OUTPUT_FILE}")


def main():
    """Main entry point."""
    import argparse

    parser = argparse.ArgumentParser(
        description="Geocode MERCOMUNA businesses using Google and Mapbox APIs"
    )
    parser.add_argument("--reset", action="store_true", help="Clear caches and start fresh")
    parser.add_argument("--limit", type=int, help="Max businesses to process (for testing)")

    args = parser.parse_args()

    geocode_businesses(reset=args.reset, limit=args.limit)


if __name__ == "__main__":
    main()
