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
 * Type an address or place name and pick it from a list.
 * Uses Photon (komoot), a free search over OpenStreetMap data.
 * Needs a connection; the caller offers "use my location" and long-press on the map for offline use.
 */
export default function AddressSearch({ value, onPick, near }: Props) {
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
        if (near) {
          params.set("lat", String(near.lat));
          params.set("lon", String(near.lng));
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
        if (list.length === 0) setError("No places found. Try adding the city.");
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError("Search isn't available right now. Try again in a moment.");
      } finally {
        setLoading(false);
      }
    }, 450);
    return () => window.clearTimeout(timer.current);
  }, [query, near, value]);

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
      <div className="relative">
        <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Address or place"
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
