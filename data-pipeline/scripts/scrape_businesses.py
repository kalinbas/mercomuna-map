#!/usr/bin/env python3
"""
Scrape business listings from MERCOMUNA web portal.
https://comercios-mercomuna.cdmx.gob.mx/
"""

import json
import time
import sys
from pathlib import Path
from typing import Optional

import requests
from bs4 import BeautifulSoup

BASE_URL = "https://comercios-mercomuna.cdmx.gob.mx/"
RATE_LIMIT_SECONDS = 0.2
USER_AGENT = "MERCOMUNA-Map/1.0 (Educational Project)"
OUTPUT_DIR = Path(__file__).parent.parent / "data" / "scraped"
PROGRESS_FILE = OUTPUT_DIR / "progress.json"
BUSINESSES_FILE = OUTPUT_DIR / "businesses.json"


def get_page(page_num: int, session: requests.Session) -> Optional[str]:
    """Fetch a single page of business listings."""
    url = f"{BASE_URL}?page={page_num}"
    try:
        response = session.get(url, timeout=30)
        response.raise_for_status()
        return response.text
    except requests.RequestException as e:
        print(f"Error fetching page {page_num}: {e}")
        return None


def parse_page(html: str) -> list[dict]:
    """Parse business listings from HTML page."""
    soup = BeautifulSoup(html, "lxml")
    businesses = []

    table = soup.find("table")
    if not table:
        return businesses

    rows = table.find_all("tr")
    for row in rows[1:]:  # Skip header row
        cols = row.find_all("td")
        if len(cols) >= 5:
            business = {
                "nombre": cols[0].get_text(strip=True),
                "direccion": cols[1].get_text(strip=True),
                "colonia": cols[2].get_text(strip=True),
                "alcaldia": cols[3].get_text(strip=True),
                "giro": cols[4].get_text(strip=True),
            }
            if business["nombre"]:  # Skip empty rows
                businesses.append(business)

    return businesses


def get_total_pages(html: str) -> int:
    """Extract total number of pages from pagination."""
    soup = BeautifulSoup(html, "lxml")

    # Look for "Última" (Last) link which contains total page count
    last_link = soup.find("a", string=lambda s: s and "Última" in s)
    if last_link and "href" in last_link.attrs:
        href = last_link["href"]
        if "page=" in href:
            try:
                return int(href.split("page=")[-1])
            except ValueError:
                pass

    # Fallback: look for highest page number in pagination
    pagination = soup.find_all("a", href=lambda h: h and "page=" in h)
    max_page = 1
    for link in pagination:
        try:
            page_num = int(link["href"].split("page=")[-1])
            max_page = max(max_page, page_num)
        except ValueError:
            continue

    return max_page


def load_progress() -> dict:
    """Load scraping progress from file."""
    if PROGRESS_FILE.exists():
        with open(PROGRESS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"last_page": 0, "total_pages": 0, "total_businesses": 0}


def save_progress(progress: dict):
    """Save scraping progress to file."""
    with open(PROGRESS_FILE, "w", encoding="utf-8") as f:
        json.dump(progress, f, indent=2)


def load_businesses() -> list[dict]:
    """Load previously scraped businesses."""
    if BUSINESSES_FILE.exists():
        with open(BUSINESSES_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return []


def save_businesses(businesses: list[dict]):
    """Save scraped businesses to file."""
    with open(BUSINESSES_FILE, "w", encoding="utf-8") as f:
        json.dump(businesses, f, indent=2, ensure_ascii=False)


def scrape_all(start_page: int = 1, end_page: Optional[int] = None):
    """
    Scrape all business listings from the web portal.

    Args:
        start_page: Page to start from (for resuming)
        end_page: Page to end at (optional, for testing)
    """
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    session = requests.Session()
    session.headers.update({"User-Agent": USER_AGENT})

    # Load existing progress and data
    progress = load_progress()
    businesses = load_businesses()

    # Resume from last page if available
    if progress["last_page"] > 0 and start_page == 1:
        start_page = progress["last_page"] + 1
        print(f"Resuming from page {start_page}...")

    # Get first page to determine total pages
    print("Fetching first page to determine total pages...")
    first_html = get_page(1, session)
    if not first_html:
        print("Failed to fetch first page. Exiting.")
        return

    total_pages = get_total_pages(first_html)
    if end_page:
        total_pages = min(total_pages, end_page)

    print(f"Total pages to scrape: {total_pages}")
    progress["total_pages"] = total_pages

    # Parse first page if starting from 1
    if start_page == 1:
        page_businesses = parse_page(first_html)
        businesses.extend(page_businesses)
        progress["last_page"] = 1
        progress["total_businesses"] = len(businesses)
        save_progress(progress)
        save_businesses(businesses)
        print(f"Page 1/{total_pages}: {len(page_businesses)} businesses (total: {len(businesses)})")
        start_page = 2
        time.sleep(RATE_LIMIT_SECONDS)

    # Scrape remaining pages
    for page_num in range(start_page, total_pages + 1):
        html = get_page(page_num, session)
        if not html:
            print(f"Failed to fetch page {page_num}. Saving progress and continuing...")
            save_progress(progress)
            save_businesses(businesses)
            time.sleep(RATE_LIMIT_SECONDS * 2)  # Wait longer on error
            continue

        page_businesses = parse_page(html)
        businesses.extend(page_businesses)

        progress["last_page"] = page_num
        progress["total_businesses"] = len(businesses)

        # Save every 10 pages
        if page_num % 10 == 0:
            save_progress(progress)
            save_businesses(businesses)

        # Print progress every 50 pages
        if page_num % 50 == 0:
            print(f"Page {page_num}/{total_pages}: {len(page_businesses)} businesses (total: {len(businesses)})")

        time.sleep(RATE_LIMIT_SECONDS)

    # Final save
    save_progress(progress)
    save_businesses(businesses)

    print(f"\nScraping complete!")
    print(f"Total businesses scraped: {len(businesses)}")
    print(f"Data saved to: {BUSINESSES_FILE}")


def main():
    """Main entry point."""
    import argparse

    parser = argparse.ArgumentParser(description="Scrape MERCOMUNA business listings")
    parser.add_argument("--start", type=int, default=1, help="Starting page number")
    parser.add_argument("--end", type=int, help="Ending page number (for testing)")
    parser.add_argument("--reset", action="store_true", help="Reset progress and start fresh")

    args = parser.parse_args()

    if args.reset:
        if PROGRESS_FILE.exists():
            PROGRESS_FILE.unlink()
        if BUSINESSES_FILE.exists():
            BUSINESSES_FILE.unlink()
        print("Progress reset.")

    scrape_all(start_page=args.start, end_page=args.end)


if __name__ == "__main__":
    main()
