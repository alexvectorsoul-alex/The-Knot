import { supabase } from "@/integrations/supabase/client";

export function pushSupported(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

/** iPhone/iPad only allow push for apps added to the Home Screen. */
export function iosNeedsInstall(): boolean {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone =
    window.matchMedia?.("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
  return ios && !standalone;
}

function urlB64ToUint8Array(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

export async function pushEnabled(): Promise<boolean> {
  if (!pushSupported() || Notification.permission !== "granted") return false;
  return !!(await currentSubscription());
}

export async function enablePush(): Promise<{ ok: boolean; reason?: string }> {
  if (!pushSupported()) return { ok: false, reason: "unsupported" };
  if (iosNeedsInstall()) return { ok: false, reason: "ios-install" };
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return { ok: false, reason: "denied" };

  const { data: keyData, error: keyError } = await supabase.functions.invoke("notify-knot", { method: "GET" });
  const publicKey = (keyData as { publicKey?: string } | null)?.publicKey;
  if (keyError || !publicKey) return { ok: false, reason: "server" };

  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8Array(publicKey) });
  }
  const j = sub.toJSON();
  const { error } = await supabase.rpc("save_push_subscription", {
    p_endpoint: j.endpoint!,
    p_p256dh: j.keys!.p256dh,
    p_auth: j.keys!.auth,
  });
  if (error) return { ok: false, reason: "server" };
  return { ok: true };
}

export async function disablePush(): Promise<void> {
  const sub = await currentSubscription();
  if (!sub) return;
  await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
  await sub.unsubscribe().catch(() => {});
}

/**
 * Ask the server to push an alert to the rest of the Knot. The server only acts
 * if the signed-in user's own status really is HELP or CRITICAL, and drops repeats.
 * Never throws: an alert that can't be pushed must not break the status update.
 */
export function notifyKnotAlert(status: string | null | undefined): void {
  if (status !== "help" && status !== "critical") return;
  try {
    supabase.functions.invoke("notify-knot", { method: "POST", body: {} }).catch(() => {});
  } catch {
    // never let an alert break the status update
  }
}

export interface ReuniteResult { sent: number; members: number; reason?: string }

/** Send a meeting point of this Knot to everyone else in it as a push alert. */
export async function sendReuniteToKnot(markerId: string): Promise<ReuniteResult> {
  const { data, error } = await supabase.functions.invoke("notify-knot", {
    method: "POST",
    body: { kind: "reunite", markerId },
  });
  if (error) throw error;
  return { sent: data?.sent ?? 0, members: data?.members ?? 0, reason: data?.reason };
}
