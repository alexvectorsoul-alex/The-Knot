import { useEffect, useRef, useState } from "react";
import { Search, MapPin, Loader2, LocateFixed } from "lucide-react";
import { Input } from "@/components/ui/input";

export type PickedPlace = { label: string; lat: number; lng: number };

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: Record<string, string | undefined>;
};

// Builds a short, readable line from an OpenStreetMap (Photon) result.
function labelFor(p: PhotonFeature["properties"]): string {
  const street = [p.street, p.housenumber].filter(Boolean).join(" ");
  const first = p.name && p.name !== p.street ? p.name : street;
  const parts = [first, first === street ? undefined : street, p.postcode, p.city || p.town || p.village || p.county, p.country];
  return parts.filter((x, i, a) => x && a.indexOf(x) === i).join(", ");
}

interface Props {
  value: PickedPlace | null;
  onPick: (place: PickedPlace | null) => void;
  /** Used to rank nearby results first. */
  near?: { lat: number; lng: number } | null;
}

/**
 * Type an address or place name and pick it from a list. Suggestions come from
 * Photon (komoot) while typing; Search runs a fuller address lookup (Nominatim).
 * Both use OpenStreetMap data. Coordinates and Google Maps links also work.
 * Needs a connection; the caller offers "use my location" and long-press on the map for offline use.
 */
/** "40.4168, -3.7038" or a Google Maps link with @lat,lng or q=lat,lng. */
function parseCoords(text: string): PickedPlace | null {
  const t = text.trim();
  const m =
    t.match(/@(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/) ||
    t.match(/[?&](?:q|query|ll)=(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/) ||
    t.match(/^(-?\d{1,2}(?:[.,]\d+)?)[\s,;]+(-?\d{1,3}(?:[.,]\d+)?)$/);
  if (!m) return null;
  const lat = parseFloat(m[1].replace(",", "."));
  const lng = parseFloat(m[2].replace(",", "."));
  if (isNaN(lat) || isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { label: `${lat.toFixed(5)}, ${lng.toFixed(5)}`, lat, lng };
}

type NominatimResult = { lat: string; lon: string; display_name: string };

/** Fuller address search (OpenStreetMap Nominatim), used when the person presses Search. */
async function searchFull(q: string, signal: AbortSignal): Promise<PickedPlace[]> {
  const params = new URLSearchParams({ q, format: "jsonv2", limit: "5", addressdetails: "0" });
  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    signal,
    headers: { "Accept-Language": navigator.language || "en" },
  });
  if (!res.ok) throw new Error(String(res.status));
  const data = (await res.json()) as NominatimResult[];
  return data.map((r) => ({ label: r.display_name, lat: parseFloat(r.lat), lng: parseFloat(r.lon) }));
}

export default function AddressSearch({ value, onPick, near }: Props) {
  const nearLat = near?.lat;
  const nearLng = near?.lng;
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PickedPlace[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const timer = useRef<number>();
  const abort = useRef<AbortController>();

  useEffect(() => {
    window.clearTimeout(timer.current);
    abort.current?.abort();
    const q = query.trim();
    const coords = parseCoords(q);
    if (coords && !(value && q === value.label)) {
      setResults([{ ...coords, label: `Coordinates ${coords.label}` }]);
      setLoading(false);
      setError(null);
      return;
    }
    if (q.length < 3 || (value && q === value.label)) {
      setResults([]);
      setLoading(false);
      return;
    }
    if (!navigator.onLine) {
      setError("No connection. Use your location or long-press the map instead.");
      setResults([]);
      return;
    }
    setLoading(true);
    setError(null);
    timer.current = window.setTimeout(async () => {
      const ctrl = new AbortController();
      abort.current = ctrl;
      try {
        const params = new URLSearchParams({ q, limit: "5" });
        const lang = (navigator.language || "en").slice(0, 2);
        if (["en", "de", "fr"].includes(lang)) params.set("lang", lang);
        if (nearLat != null && nearLng != null) {
          params.set("lat", String(nearLat));
          params.set("lon", String(nearLng));
        }
        const res = await fetch(`https://photon.komoot.io/api/?${params}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { features: PhotonFeature[] };
        const list = data.features.map(f => ({
          label: labelFor(f.properties),
          lat: f.geometry.coordinates[1],
          lng: f.geometry.coordinates[0],
        })).filter(r => r.label);
        setResults(list);
        if (list.length === 0) setError("No suggestions yet. Press Search to look up the full address.");
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError("Search isn't available right now. Try again in a moment.");
      } finally {
        setLoading(false);
      }
    }, 450);
    return () => window.clearTimeout(timer.current);
  }, [query, nearLat, nearLng, value]);

  const runFullSearch = async () => {
    const q = query.trim();
    if (q.length < 3) return;
    const coords = parseCoords(q);
    if (coords) {
      choose(coords);
      return;
    }
    if (!navigator.onLine) {
      setError("No connection. Use your location or long-press the map instead.");
      return;
    }
    window.clearTimeout(timer.current);
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setLoading(true);
    setError(null);
    try {
      const list = await searchFull(q, ctrl.signal);
      if (list.length === 1) choose(list[0]);
      else {
        setResults(list);
        if (list.length === 0) setError("Address not found. Check the spelling and add the town or city.");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError("Search isn't available right now. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  };

  const choose = (p: PickedPlace) => {
    onPick(p);
    setQuery(p.label);
    setResults([]);
    setError(null);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError("This device can't share its location.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLocating(false);
        choose({ label: "My current location", lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setLocating(false);
        setError("Couldn't get your location. Check that location is allowed for Bond Knot.");
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  return (
    <div className="space-y-2">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          runFullSearch();
        }}
      >
      <div className="relative flex-1">
        <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Street, number, city — or a place"
          value={query}
          onChange={e => {
            setQuery(e.target.value);
            if (value) onPick(null);
          }}
          className="bg-secondary pl-9 pr-9"
          autoComplete="off"
          enterKeyHint="search"
          aria-label="Address or place"
        />
        {loading && <Loader2 className="h-4 w-4 absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>
        <button type="submit" className="h-10 px-3 rounded-md bg-primary text-black text-sm font-bold shrink-0">
          Search
        </button>
      </form>

      {results.length > 0 && (
        <ul className="rounded-md border border-border bg-card overflow-hidden" role="listbox">
          {results.map((r, i) => (
            <li key={`${r.lat},${r.lng},${i}`}>
              <button
                type="button"
                onClick={() => choose(r)}
                className="w-full text-left px-3 py-2.5 text-sm flex gap-2 items-start hover:bg-secondary focus:bg-secondary outline-none"
              >
                <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                <span>{r.label}</span>
              </button>
            </li>
          ))}
          <li className="px-3 py-1.5 text-[11px] text-muted-foreground border-t border-border">Search © OpenStreetMap contributors</li>
        </ul>
      )}

      {error && <p className="text-xs text-muted-foreground">{error}</p>}

      {value && (
        <p className="text-xs text-safe flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5" /> {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
        </p>
      )}

      <button
        type="button"
        onClick={useMyLocation}
        disabled={locating}
        className="text-sm text-primary flex items-center gap-1.5 disabled:opacity-60"
      >
        <LocateFixed className="h-4 w-4" /> {locating ? "Finding you…" : "Use my current location"}
      </button>
    </div>
  );
}
