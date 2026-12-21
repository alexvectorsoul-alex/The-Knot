// Single source for the map tile address, so the live map and the offline
// download build identical URLs (the offline cache is looked up by exact URL).
const CARTO_KEY = import.meta.env.VITE_CARTO_KEY as string | undefined;

// CARTO "Dark Matter" basemap. CARTO requires an API key; without one the tiles show a watermark.
export const TILE_URL =
  "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" +
  (CARTO_KEY ? `?key=${encodeURIComponent(CARTO_KEY)}` : "");

export const TILE_SUBDOMAINS = ["a", "b", "c", "d"];

// Required by the CARTO Basemaps terms (free tier) and the OpenStreetMap licence
export const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>';
