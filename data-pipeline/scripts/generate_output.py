#!/usr/bin/env python3
"""
Generate final businesses.json with metadata and filter options.
"""

import json
from datetime import datetime
from pathlib import Path
from collections import Counter

DATA_DIR = Path(__file__).parent.parent / "data"
GEOCODED_FILE = DATA_DIR / "geocoded" / "businesses_geocoded.json"
FINAL_FILE = DATA_DIR / "final" / "businesses.json"


def normalize_id(name: str) -> str:
    """Convert a name to a URL-friendly ID."""
    return (
        name.lower()
        .replace("á", "a")
        .replace("é", "e")
        .replace("í", "i")
        .replace("ó", "o")
        .replace("ú", "u")
        .replace("ñ", "n")
        .replace(".", "")
        .replace(" ", "-")
        .strip("-")
    )


def generate_output():
    """Generate final output JSON with metadata."""
    if not GEOCODED_FILE.exists():
        print(f"Error: Geocoded data not found at {GEOCODED_FILE}")
        print("Run geocode.py first.")
        return

    with open(GEOCODED_FILE, "r", encoding="utf-8") as f:
        businesses = json.load(f)

    print(f"Loaded {len(businesses)} geocoded businesses")

    # Count alcaldias and giros
    alcaldia_counts = Counter(b["alcaldia"] for b in businesses)
    giro_counts = Counter(b["giro"] for b in businesses)

    # Count geocoding confidence levels
    confidence_counts = Counter(b.get("geocode_confidence", "unknown") for b in businesses)

    # Build filter options
    alcaldias = [
        {"id": normalize_id(name), "name": name.title(), "count": count}
        for name, count in sorted(alcaldia_counts.items())
    ]

    giros = [
        {"id": normalize_id(name), "name": name.title(), "count": count}
        for name, count in sorted(giro_counts.items())
    ]

    # Normalize business data
    normalized_businesses = []
    for b in businesses:
        normalized_businesses.append({
            "id": b["id"],
            "nombre": b["nombre"],
            "direccion": b["direccion"],
            "colonia": b["colonia"],
            "alcaldia": b["alcaldia"].title() if b["alcaldia"] else "",
            "giro": b["giro"].title() if b["giro"] else "",
            "lat": b["lat"],
            "lng": b["lng"],
            "geocode_confidence": b.get("geocode_confidence", "unknown"),
        })

    # Build final output
    output = {
        "metadata": {
            "generated_at": datetime.utcnow().isoformat() + "Z",
            "total_businesses": len(businesses),
            "boroughs": len(alcaldia_counts),
            "categories": len(giro_counts),
            "geocoding_stats": {
                "high_confidence": confidence_counts.get("high", 0),
                "medium_confidence": confidence_counts.get("medium", 0),
                "low_confidence": confidence_counts.get("low", 0),
                "borough_fallback": confidence_counts.get("borough", 0),
                "failed": confidence_counts.get("failed", 0),
            },
        },
        "businesses": normalized_businesses,
        "filters": {
            "alcaldias": alcaldias,
            "giros": giros,
        },
    }

    # Save output
    FINAL_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(FINAL_FILE, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    print(f"\nFinal output generated!")
    print(f"Total businesses: {len(businesses)}")
    print(f"Boroughs: {len(alcaldias)}")
    print(f"Categories: {len(giros)}")
    print(f"\nGeocoding stats:")
    print(f"  High confidence: {confidence_counts.get('high', 0)}")
    print(f"  Medium confidence: {confidence_counts.get('medium', 0)}")
    print(f"  Low confidence: {confidence_counts.get('low', 0)}")
    print(f"  Borough fallback: {confidence_counts.get('borough', 0)}")
    print(f"  Failed: {confidence_counts.get('failed', 0)}")
    print(f"\nSaved to: {FINAL_FILE}")


if __name__ == "__main__":
    generate_output()
