import { useState, useEffect, useCallback } from "react";
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { TILE_URL, TILE_ATTRIBUTION } from "@/lib/mapTiles";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { X, Maximize2, MapPin, Trash2, LocateFixed, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useMapMarkers, type MarkerCategory } from "@/hooks/useMapMarkers";
import { formatWhen, STALE_POSITION_MS } from "@/lib/timeAgo";
import { usePodLocations } from "@/hooks/useLocationSharing";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { CachedMapTiles } from "@/components/CachedMapTiles";


delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const markerColors: Record<string, string> = {
  meeting: "#22c55e",
  danger: "#ef4444",
  resource: "#3b82f6",
  shelter: "#eab308",
};

const markerLabels: Record<MarkerCategory, string> = {
  meeting: "Meeting Point",
  danger: "Danger Zone",
  resource: "Resource",
  shelter: "Shelter",
};

const allCategories: MarkerCategory[] = ["meeting", "danger", "resource", "shelter"];

function poiIcon(type: string) {
  const color = markerColors[type] || "#9ca3af";
  return L.divIcon({
    className: "",
    html: `<div style="width: 16px; height: 16px; border-radius: 9999px; background: ${color}; ;"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

function memberIcon(status: string | null | undefined, stale = false) {
  const color = status === "ok" ? "#22c55e" : status === "help" ? "#eab308" : status === "critical" ? "#ef4444" : "#9ca3af";
  return L.divIcon({
    className: "",
    html: `
      <div style="
        width: 28px; height: 28px; border-radius: 9999px;
        background: ${color};
        display: flex; align-items: center; justify-content: center;
        opacity: ${stale ? 0.45 : 1};
        ${stale ? "border: 2px dashed #ffffff;" : ""}
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
          <circle cx="12" cy="7" r="4"/>
        </svg>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function isStale(iso: string | null | undefined) {
  if (!iso) return true;
  const t = new Date(iso).getTime();
  return Number.isNaN(t) || Date.now() - t > STALE_POSITION_MS;
}

function pendingIcon() {
  return L.divIcon({
    className: "",
    html: `<div style="width: 18px; height: 18px; border-radius: 9999px; background: #fef400;"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function InvalidateOnMount() {
  const map = useMap();
  useEffect(() => {
    setTimeout(() => map.invalidateSize(), 100);
  }, [map]);
  return null;
}

// Moves the map only when the target position (or the nonce) actually changes,
// not on every re-render, so panning by hand isn't undone by realtime updates
function RecenterMap({ center, nonce = 0 }: { center: [number, number]; nonce?: number }) {
  const map = useMap();
  const [lat, lng] = center;
  useEffect(() => {
    map.setView([lat, lng], map.getZoom());
  }, [lat, lng, nonce, map]);
  return null;
}

// "You are here" dot for the device's own position (local only)
function DeviceDot({ position }: { position: { lat: number; lng: number } }) {
  return (
    <CircleMarker
      center={[position.lat, position.lng]}
      radius={7}
      pathOptions={{ color: "#ffffff", weight: 2, fillColor: "#FFF700", fillOpacity: 1 }}
    />
  );
}

// Listens for long-press (mobile) / right-click (desktop) on the map
function LongPressListener({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    contextmenu(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

interface Props {
  heightClass?: string;
  focusPoint?: { lat: number; lng: number } | null;
}

export default function AegisMap({ heightClass = "h-48", focusPoint }: Props) {
  const [fullscreen, setFullscreen] = useState(false);
  const { markers, addMarker, removeMarker } = useMapMarkers();
  const podMembers = usePodLocations();
  const { user: authUser } = useAuth();
  const { toast } = useToast();

  const [pendingPoint, setPendingPoint] = useState<{ lat: number; lng: number } | null>(null);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<MarkerCategory>("meeting");
  const [submitting, setSubmitting] = useState(false);

  // Device position, used only on this phone to center the map. It is never
  // sent to the server here; sharing with the Knot happens only on check-in.
  const [deviceLocation, setDeviceLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [recenterNonce, setRecenterNonce] = useState(0);

  const locate = useCallback((userAsked: boolean) => {
    if (!navigator.geolocation) {
      if (userAsked) toast({ title: "Location not available", description: "Your browser doesn't support it.", variant: "destructive" });
      return;
    }
    setLocating(userAsked);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDeviceLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setRecenterNonce((n) => n + 1);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        if (userAsked) {
          toast({
            title: "Couldn't get your location",
            description: err.code === err.PERMISSION_DENIED
              ? "Location is blocked for this site. Allow it in your browser settings to center the map on you."
              : "Try again in a moment, ideally with a clear view of the sky.",
            variant: "destructive",
          });
        }
      },
      { enableHighAccuracy: userAsked, timeout: 10000, maximumAge: 5 * 60 * 1000 },
    );
  }, [toast]);

  // If location is already allowed, center on the user right away without prompting.
  // If it isn't, wait for the "locate me" button so the browser doesn't ask out of the blue.
  useEffect(() => {
    let cancelled = false;
    if (!navigator.permissions?.query) return;
    navigator.permissions
      .query({ name: "geolocation" as PermissionName })
      .then((status) => {
        if (!cancelled && status.state === "granted") locate(false);
      })
      .catch(() => {
        // Permissions API unavailable: just wait for the button
      });
    return () => {
      cancelled = true;
    };
  }, [locate]);

  // Marker deletion confirmation
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const { error } = await removeMarker(deleteTarget.id);
    if (error) {
      toast({ title: "Couldn't delete point", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Point deleted", description: deleteTarget.name });
    }
    setDeleteTarget(null);
  };

  useEffect(() => {
    if (focusPoint) {
      setFullscreen(true);
    }
  }, [focusPoint]);

  const myLocation = (() => {
    if (!authUser) return null;
    const me = podMembers.find((m) => m.user_id === authUser.id);
    if (me?.latitude && me?.longitude && !(me.latitude === 0 && me.longitude === 0)) {
      return { lat: me.latitude, lng: me.longitude };
    }
    return null;
  })();

  const getCenter = (): [number, number] => {
    // Priority 1: explicit focus point (e.g. jumped here from a member's card)
    if (focusPoint) {
      return [focusPoint.lat, focusPoint.lng];
    }
    // Priority 2: where this device is right now (kept on the phone)
    if (deviceLocation) {
      return [deviceLocation.lat, deviceLocation.lng];
    }
    // Priority 3: your last location shared with the Knot
    if (myLocation) {
      return [myLocation.lat, myLocation.lng];
    }
    // Priority 4: average of existing map markers
    if (markers.length > 0) {
      const avgLat = markers.reduce((s, m) => s + m.latitude, 0) / markers.length;
      const avgLng = markers.reduce((s, m) => s + m.longitude, 0) / markers.length;
      return [avgLat, avgLng];
    }
    // Last resort, before anything is known: Madrid
    return [40.4168, -3.7038];
  };

  const handleConfirmAdd = async () => {
    if (!pendingPoint || !newName.trim()) return;
    setSubmitting(true);
    const { error } = await addMarker({
      name: newName.trim(),
      category: newCategory,
      latitude: pendingPoint.lat,
      longitude: pendingPoint.lng,
    });
    setSubmitting(false);
    if (error) {
      toast({ title: "Couldn't add point", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Point added", description: newName.trim() });
    setPendingPoint(null);
    setNewName("");
    setNewCategory("meeting");
  };

  return (
    <>
      {/* Compact Preview */}
      <div onClick={() => setFullscreen(true)} className={cn("relative w-full rounded-lg overflow-hidden tactical-border cursor-pointer group", heightClass)}>
        <div className="pointer-events-none absolute inset-0 z-0">
          <MapContainer center={getCenter()} zoom={13} scrollWheelZoom={false} dragging={false} doubleClickZoom={false} zoomControl={false} touchZoom={false} attributionControl={true} className="w-full h-full">
            <RecenterMap center={getCenter()} nonce={recenterNonce} />
            <CachedMapTiles url={TILE_URL} attribution={TILE_ATTRIBUTION} />
            {deviceLocation && <DeviceDot position={deviceLocation} />}

            {markers.map((marker) => (
              <Marker key={marker.id} position={[marker.latitude, marker.longitude]} icon={poiIcon(marker.category)} />
            ))}
            {podMembers.map((member) => (
              member.latitude && member.longitude && (
                <Marker key={member.id} position={[member.latitude, member.longitude]} icon={memberIcon(member.status, isStale(member.location_updated_at))} />
              )
            ))}
          </MapContainer>
        </div>
        <div className="absolute inset-0 z-[500] flex items-center justify-center bg-black/0 group-hover:bg-black/20 transition-colors">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-card/90 rounded-full p-2">
            <Maximize2 className="h-5 w-5 text-primary" />
          </div>
        </div>
      </div>

      {/* Fullscreen Overlay */}
      {fullscreen && (
        <div className="fixed inset-0 z-[1000] bg-background">
          <button onClick={() => setFullscreen(false)} className="absolute top-4 right-4 z-[1100] bg-card rounded-full p-2 shadow-lg text-primary hover:text-critical transition-all duration-300">
            <X className="h-5 w-5" />
          </button>

          {!pendingPoint && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1100] bg-card border border-border rounded-lg p-3 text-sm text-muted-foreground max-w-[220px] text-center">
              <span className="sm:hidden">Press and hold anywhere on the map to add a point</span>
              <span className="hidden sm:inline">Right click anywhere on the map to add a point</span>
            </div>
          )}

          <div className="w-full h-full">
            <MapContainer center={getCenter()} zoom={focusPoint ? 16 : 13} scrollWheelZoom={true} dragging={true} doubleClickZoom={true} zoomControl={true} touchZoom={true} attributionControl={true} className="w-full h-full">
              <InvalidateOnMount />
              <RecenterMap center={getCenter()} nonce={recenterNonce} />
              {deviceLocation && <DeviceDot position={deviceLocation} />}
              <LongPressListener onPick={(lat, lng) => setPendingPoint({ lat, lng })} />
              <CachedMapTiles url={TILE_URL} attribution={TILE_ATTRIBUTION} />

              {markers.map((marker) => (
                <Marker key={marker.id} position={[marker.latitude, marker.longitude]} icon={poiIcon(marker.category)}>
                  <Popup>
                    <div className="flex gap-5 items-center">
                      <span className="font-bold">{marker.name}</span>
                      <button onClick={() => setDeleteTarget({ id: marker.id, name: marker.name })}>
                        <Trash2 className="text-critical w-5"/>
                      </button>
                    </div>
                  </Popup>
                </Marker>
              ))}

              {podMembers.map((member) => (
                member.latitude && member.longitude && (
                  <Marker key={member.id} position={[member.latitude, member.longitude]} icon={memberIcon(member.status, isStale(member.location_updated_at))}>
                    <Popup>
                      <span style={{ fontWeight: 600 }}>{member.display_name}</span>
                      <br />
                      <span style={{ fontSize: 12 }}>
                        Checked in here · {formatWhen(member.location_updated_at) ?? "time unknown"}
                      </span>
                      {isStale(member.location_updated_at) && (
                        <>
                          <br />
                          <span style={{ fontSize: 11, opacity: 0.7 }}>Last known position, may be out of date</span>
                        </>
                      )}
                    </Popup>
                  </Marker>
                )
              ))}

              {pendingPoint && (
                <Marker position={[pendingPoint.lat, pendingPoint.lng]} icon={pendingIcon()} />
              )}
            </MapContainer>
          </div>

          {!pendingPoint && (
            <button
              onClick={() => locate(true)}
              disabled={locating}
              aria-label="Center the map on my location"
              className="absolute bottom-8 right-4 z-[1100] bg-card rounded-full p-3 shadow-lg text-primary border border-border disabled:opacity-70"
            >
              {locating ? <Loader2 className="h-5 w-5 animate-spin" /> : <LocateFixed className="h-5 w-5" />}
            </button>
          )}

          {pendingPoint && (
            <div className="absolute bottom-0 left-0 right-0 z-[1100] bg-card/60 backdrop-blur-lg p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-heading font-semibold">
                <MapPin className="h-4 w-4 text-primary" />
                New Point
              </div>
              <p className="text-xs text-muted-foreground font-mono">
                {pendingPoint.lat.toFixed(5)}, {pendingPoint.lng.toFixed(5)}
              </p>
              <Input placeholder="Point name" value={newName} onChange={e => setNewName(e.target.value)} className="bg-secondary" autoFocus />
              <select value={newCategory} onChange={e => setNewCategory(e.target.value as MarkerCategory)} className="w-full rounded-md bg-secondary border border-border px-2 py-2 text-sm text-foreground">
                {allCategories.map(c => (
                  <option key={c} value={c}>{markerLabels[c]}</option>
                ))}
              </select>
              <div className="flex gap-2">
                <Button onClick={handleConfirmAdd} size="sm" className="flex-1 text-black font-extrabold" disabled={submitting || !newName.trim()}>
                  {submitting ? "Adding..." : "Add Point"}
                </Button>
                <Button onClick={() => { setPendingPoint(null); setNewName(""); }} size="sm" variant="outline" className="flex-1">
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Delete Marker Confirmation */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="bg-card z-[1200]">
          <DialogHeader>
            <DialogTitle>Delete this point?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-foreground text-center">
            "{deleteTarget?.name}" will be removed from the map for everyone in your Knot. This can't be undone.
          </p>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="destructive" className="flex-1" onClick={confirmDelete}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}