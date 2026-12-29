import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLocalUser } from "@/hooks/useLocalUser";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/** How often "last seen" is written while the app is open and visible. */
const SEEN_EVERY_MS = 5 * 60 * 1000;
/** Never write "last seen" more often than this (tab switches, reloads). */
const SEEN_MIN_GAP_MS = 2 * 60 * 1000;
const SEEN_KEY = "knot-last-seen-write";

type AlertStatus = "help" | "critical";
interface KnotAlert {
  userId: string;
  name: string;
  status: AlertStatus;
  latitude: number | null;
  longitude: number | null;
}

/** A short, loud-enough alarm made with Web Audio, so no sound file is needed. */
function playAlarm(status: AlertStatus) {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const beeps = status === "critical" ? 6 : 3;
    const freq = status === "critical" ? 1046 : 880;
    for (let i = 0; i < beeps; i++) {
      const t = ctx.currentTime + i * 0.32;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    }
    setTimeout(() => ctx.close().catch(() => {}), beeps * 320 + 500);
  } catch {
    // Audio can be blocked until the person has touched the page; the popup still shows.
  }
  try {
    navigator.vibrate?.(status === "critical" ? [300, 120, 300, 120, 300, 120, 600] : [250, 120, 250]);
  } catch {
    // not supported
  }
}

function showSystemNotification(alert: KnotAlert) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const body = alert.status === "critical" ? `${alert.name} is in a CRITICAL state` : `${alert.name} needs HELP`;
  navigator.serviceWorker?.ready
    .then((reg) => reg.showNotification("Bond Knot", { body, tag: `knot-alert-${alert.userId}`, icon: "/icon-192-v3.png" }))
    .catch(() => {
      try {
        new Notification("Bond Knot", { body });
      } catch {
        // ignore
      }
    });
}

/**
 * Lives inside the signed-in layout:
 * - writes "last seen" while the app is open (a timestamp only, never a location);
 * - pops up an alert with sound when someone else in the Knot switches to HELP or CRITICAL.
 */
export function KnotWatch() {
  const { user: authUser } = useAuth();
  const { user } = useLocalUser();
  const navigate = useNavigate();
  const knotId = user?.knotId;
  const myId = authUser?.id;

  // ---- last seen ----------------------------------------------------------
  const touch = useCallback(async () => {
    if (!myId || !knotId || document.visibilityState !== "visible" || !navigator.onLine) return;
    const last = Number(localStorage.getItem(SEEN_KEY) || 0);
    if (Date.now() - last < SEEN_MIN_GAP_MS) return;
    localStorage.setItem(SEEN_KEY, String(Date.now()));
    const { error } = await supabase.from("members").update({ last_seen_at: new Date().toISOString() }).eq("user_id", myId);
    if (error) localStorage.removeItem(SEEN_KEY);
  }, [myId, knotId]);

  useEffect(() => {
    if (!myId || !knotId) return;
    touch();
    const onVisible = () => document.visibilityState === "visible" && touch();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", touch);
    const timer = window.setInterval(touch, SEEN_EVERY_MS);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", touch);
      window.clearInterval(timer);
    };
  }, [myId, knotId, touch]);

  // ---- help / critical alerts ---------------------------------------------
  const statuses = useRef<Map<string, string | null>>(new Map());
  const [alert, setAlert] = useState<KnotAlert | null>(null);

  useEffect(() => {
    if (!knotId || !myId) return;
    let cancelled = false;

    // Start from the current statuses so opening the app doesn't replay old alerts.
    supabase
      .from("members")
      .select("user_id, status")
      .eq("knot_id", knotId)
      .then(({ data }) => {
        if (cancelled || !data) return;
        data.forEach((m) => statuses.current.set(m.user_id, m.status));
      });

    const channel = supabase
      .channel(`knot-alerts-${knotId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "members", filter: `knot_id=eq.${knotId}` }, (payload) => {
        const m = payload.new as {
          user_id: string;
          display_name: string;
          status: string | null;
          latitude: number | null;
          longitude: number | null;
        };
        const before = statuses.current.get(m.user_id);
        statuses.current.set(m.user_id, m.status);
        if (m.user_id === myId) return;
        if ((m.status === "help" || m.status === "critical") && before !== m.status) {
          const next: KnotAlert = {
            userId: m.user_id,
            name: m.display_name,
            status: m.status,
            latitude: m.latitude,
            longitude: m.longitude,
          };
          setAlert(next);
          playAlarm(next.status);
          if (document.visibilityState !== "visible") showSystemNotification(next);
        }
      })
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [knotId, myId]);

  const critical = alert?.status === "critical";
  const hasLocation = alert?.latitude != null && alert?.longitude != null && !(alert.latitude === 0 && alert.longitude === 0);

  return (
    <Dialog open={!!alert} onOpenChange={(open) => !open && setAlert(null)}>
      <DialogContent className={critical ? "border-critical" : "border-warning"}>
        <DialogHeader>
          <DialogTitle className={`flex items-center gap-2 text-xl ${critical ? "text-critical" : "text-warning"}`}>
            <AlertTriangle className="h-6 w-6" />
            {critical ? "CRITICAL" : "NEEDS HELP"}
          </DialogTitle>
          <DialogDescription className="text-base text-foreground">
            {alert && (critical ? `${alert.name} is in a critical state.` : `${alert.name} needs help.`)}{" "}
            {critical && "If their life may be in danger, call 112 now."}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          {hasLocation && (
            <Button
              className="w-full bg-primary text-black font-bold"
              onClick={() => {
                navigate("/map", { state: { focusLat: alert!.latitude, focusLng: alert!.longitude } });
                setAlert(null);
              }}
            >
              <MapPin className="h-4 w-4 mr-2" /> See where they checked in
            </Button>
          )}
          {critical && (
            <Button asChild variant="destructive" className="w-full font-bold">
              <a href="tel:112">Call 112</a>
            </Button>
          )}
          <Button variant="secondary" className="w-full" onClick={() => setAlert(null)}>
            OK
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
