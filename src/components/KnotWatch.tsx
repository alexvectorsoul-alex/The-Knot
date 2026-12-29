import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, MapPin, Users } from "lucide-react";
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
  /** Unique per alert, so a dismissed one isn't shown again in this session. */
  key: string;
  userId: string;
  name: string;
  status: AlertStatus | "reunite";
  latitude: number | null;
  longitude: number | null;
  pointName?: string;
}

/** HELP / CRITICAL stays on screen at every app open while it is this recent. */
const ACTIVE_ALERT_MS = 24 * 60 * 60 * 1000;
/** A Reunite call is shown at app open for this long after it was sent. */
const ACTIVE_REUNITE_MS = 6 * 60 * 60 * 1000;
const DISMISSED_KEY = "knot-dismissed-alerts";
const rank = { critical: 0, help: 1, reunite: 2 } as const;

function dismissedSet(): Set<string> {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(DISMISSED_KEY) || "[]"));
  } catch {
    return new Set();
  }
}
function markDismissed(key: string) {
  try {
    const set = dismissedSet();
    set.add(key);
    sessionStorage.setItem(DISMISSED_KEY, JSON.stringify([...set].slice(-50)));
  } catch {
    // storage unavailable: the alert may show again, which is the safe side
  }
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

function showSystemNotification(alert: KnotAlert & { status: AlertStatus }) {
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
 * - pops up an alert with sound when someone else in the Knot switches to HELP or CRITICAL
 *   or calls a Reunite, and shows it again at every app open while it is still active.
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

  // ---- help / critical / reunite pop-ups -----------------------------------
  // Shown live when they happen, and again every time the app is opened while
  // they are still active, until the person taps OK (once per app session).
  const statuses = useRef<Map<string, string | null>>(new Map());
  const [queue, setQueue] = useState<KnotAlert[]>([]);
  const alert = queue[0] ?? null;

  const enqueue = useCallback((items: KnotAlert[]) => {
    const dismissed = dismissedSet();
    setQueue((q) => {
      const next = [...q];
      for (const a of items) {
        if (dismissed.has(a.key) || next.some((x) => x.key === a.key)) continue;
        // One HELP/CRITICAL per person: a newer status replaces the older one.
        const same = next.findIndex((x) => x.userId === a.userId && x.status !== "reunite" && a.status !== "reunite");
        if (same >= 0) next.splice(same, 1);
        next.push(a);
      }
      return next.sort((x, y) => rank[x.status] - rank[y.status]);
    });
  }, []);

  const dismiss = useCallback(() => {
    setQueue((q) => {
      if (q[0]) markDismissed(q[0].key);
      return q.slice(1);
    });
  }, []);

  useEffect(() => {
    if (!knotId || !myId) return;
    let cancelled = false;

    // What is still active right now: shown when the app opens or comes back to the front.
    const loadActive = () => {
      supabase
        .from("members")
        .select("user_id, display_name, status, latitude, longitude, last_check_in")
        .eq("knot_id", knotId)
        .then(({ data }) => {
          if (cancelled || !data) return;
          const items: KnotAlert[] = [];
          data.forEach((m) => {
            statuses.current.set(m.user_id, m.status);
            if (m.user_id === myId || (m.status !== "help" && m.status !== "critical")) return;
            const at = m.last_check_in ? new Date(m.last_check_in).getTime() : 0;
            if (Date.now() - at > ACTIVE_ALERT_MS) return;
            items.push({
              key: `${m.user_id}:${m.status}:${m.last_check_in}`,
              userId: m.user_id,
              name: m.display_name,
              status: m.status,
              latitude: m.latitude,
              longitude: m.longitude,
            });
          });
          // Anyone who is OK again no longer needs a pop-up.
          const active = new Set(items.map((i) => i.userId));
          setQueue((q) => q.filter((x) => x.status === "reunite" || active.has(x.userId)));
          enqueue(items);
        });

      supabase
        .from("activity_log")
        .select("id, actor_user_id, actor_name, point_name, latitude, longitude, created_at")
        .eq("knot_id", knotId)
        .eq("kind", "reunite")
        .gte("created_at", new Date(Date.now() - ACTIVE_REUNITE_MS).toISOString())
        .order("created_at", { ascending: false })
        .limit(5)
        .then(({ data }) => {
          if (cancelled || !data) return;
          const latest = data.find((r) => r.actor_user_id !== myId);
          if (!latest) return;
          enqueue([{
            key: `reunite:${latest.id}`,
            userId: latest.actor_user_id ?? "",
            name: latest.actor_name,
            status: "reunite",
            latitude: latest.latitude,
            longitude: latest.longitude,
            pointName: latest.point_name ?? "the meeting point",
          }]);
        });
    };
    loadActive();
    window.addEventListener("knot-refresh", loadActive);

    const channel = supabase
      .channel(`knot-alerts-${knotId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "members", filter: `knot_id=eq.${knotId}` }, (payload) => {
        const m = payload.new as {
          user_id: string;
          display_name: string;
          status: string | null;
          latitude: number | null;
          longitude: number | null;
          last_check_in: string | null;
        };
        const before = statuses.current.get(m.user_id);
        statuses.current.set(m.user_id, m.status);
        if (m.user_id === myId) return;
        if (m.status === "help" || m.status === "critical") {
          if (before === m.status) return;
          const next: KnotAlert & { status: AlertStatus } = {
            key: `${m.user_id}:${m.status}:${m.last_check_in}`,
            userId: m.user_id,
            name: m.display_name,
            status: m.status,
            latitude: m.latitude,
            longitude: m.longitude,
          };
          enqueue([next]);
          playAlarm(next.status);
          if (document.visibilityState !== "visible") showSystemNotification(next);
        } else if (before === "help" || before === "critical") {
          // They're OK again: their pop-up is no longer needed.
          setQueue((q) => q.filter((x) => x.userId !== m.user_id || x.status === "reunite"));
        }
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "activity_log", filter: `knot_id=eq.${knotId}` }, (payload) => {
        const r = payload.new as {
          id: string; kind: string | null; actor_user_id: string | null; actor_name: string;
          point_name: string | null; latitude: number | null; longitude: number | null;
        };
        if (r.kind !== "reunite" || r.actor_user_id === myId) return;
        enqueue([{
          key: `reunite:${r.id}`,
          userId: r.actor_user_id ?? "",
          name: r.actor_name,
          status: "reunite",
          latitude: r.latitude,
          longitude: r.longitude,
          pointName: r.point_name ?? "the meeting point",
        }]);
        playAlarm("help");
      })
      .subscribe();

    return () => {
      cancelled = true;
      window.removeEventListener("knot-refresh", loadActive);
      supabase.removeChannel(channel);
    };
  }, [knotId, myId, enqueue]);

  const critical = alert?.status === "critical";
  const reunite = alert?.status === "reunite";
  const hasLocation = alert?.latitude != null && alert?.longitude != null && !(alert.latitude === 0 && alert.longitude === 0);
  const tone = reunite ? "text-primary" : critical ? "text-critical" : "text-warning";

  return (
    <Dialog open={!!alert} onOpenChange={(open) => !open && dismiss()}>
      <DialogContent className={reunite ? "border-primary" : critical ? "border-critical" : "border-warning"}>
        <DialogHeader>
          <DialogTitle className={`flex items-center gap-2 text-xl ${tone}`}>
            {reunite ? <Users className="h-6 w-6" /> : <AlertTriangle className="h-6 w-6" />}
            {reunite ? `REUNITE · ${alert?.pointName}` : critical ? "CRITICAL" : "NEEDS HELP"}
          </DialogTitle>
          <DialogDescription className="text-base text-foreground">
            {alert &&
              (reunite
                ? `${alert.name} is calling everyone to meet at ${alert.pointName}.`
                : critical
                  ? `${alert.name} is in a critical state.`
                  : `${alert.name} needs help.`)}{" "}
            {critical && "If their life may be in danger, call 112 now."}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          {hasLocation && (
            <Button
              className="w-full bg-primary text-black font-bold"
              onClick={() => {
                navigate("/map", { state: { focusLat: alert!.latitude, focusLng: alert!.longitude } });
                dismiss();
              }}
            >
              <MapPin className="h-4 w-4 mr-2" /> {reunite ? "See the meeting point" : "See where they checked in"}
            </Button>
          )}
          {critical && (
            <Button asChild variant="destructive" className="w-full font-bold">
              <a href="tel:112">Call 112</a>
            </Button>
          )}
          <Button variant="secondary" className="w-full" onClick={dismiss}>
            OK{queue.length > 1 ? ` · ${queue.length - 1} more` : ""}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
