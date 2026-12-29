// Push alerts for a Knot.
// GET  -> { publicKey }   the VAPID public key browsers subscribe with.
// POST                    called by the app right after the signed-in user switches
//                         to HELP or CRITICAL. The user comes from their token and
//                         everything else is re-read from the database, so a call can
//                         only announce the caller's own real alert; repeats within
//                         2 minutes are dropped.
// POST {kind:"reunite", markerId}  sends the chosen meeting point to everyone else in
//                         the caller's Knot. The point is re-read from the caller's own
//                         Knot, and one Reunite per 2 minutes per person goes out.
// The VAPID key pair is created here on first use and kept in a server-only table:
// the private key never leaves the backend.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

async function getKeys(): Promise<{ public_key: string; private_key: string }> {
  const { data } = await admin.from("push_keys").select("public_key, private_key").eq("id", 1).maybeSingle();
  if (data) return data;
  const keys = webpush.generateVAPIDKeys();
  await admin.from("push_keys").upsert({ id: 1, public_key: keys.publicKey, private_key: keys.privateKey }, { onConflict: "id", ignoreDuplicates: true });
  const { data: saved, error } = await admin.from("push_keys").select("public_key, private_key").eq("id", 1).single();
  if (error || !saved) throw new Error("could not store push keys");
  return saved;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    const keys = await getKeys();
    if (req.method === "GET") return json({ publicKey: keys.public_key });
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Not authenticated" }, 401);
    const { data: { user }, error: userError } = await admin.auth.getUser(token);
    if (userError || !user) return json({ error: "Not authenticated" }, 401);
    const user_id = user.id;

    const { data: member } = await admin
      .from("members")
      .select("user_id, knot_id, display_name, status, last_check_in")
      .eq("user_id", user_id)
      .maybeSingle();
    if (!member) return json({ sent: 0, reason: "no knot" });

    const body = await req.json().catch(() => ({}));
    const reunite = body?.kind === "reunite";
    const since = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    let payload: string;

    if (reunite) {
      const markerId = typeof body.markerId === "string" ? body.markerId : "";
      const { data: point } = await admin
        .from("map_markers")
        .select("id, name, latitude, longitude")
        .eq("id", markerId)
        .eq("knot_id", member.knot_id)
        .maybeSingle();
      if (!point) return json({ sent: 0, reason: "no point" }, 400);

      const { data: recent } = await admin
        .from("push_log").select("id").eq("member_user_id", user_id).eq("kind", "reunite").gte("sent_at", since).limit(1);
      if (recent && recent.length) return json({ sent: 0, reason: "already sent" });
      await admin.from("push_log").insert({ member_user_id: user_id, kind: "reunite" });
      await admin.from("activity_log").insert({
        knot_id: member.knot_id, actor_user_id: user_id, actor_name: member.display_name,
        action: `called everyone to meet at ${point.name}`,
        kind: "reunite", point_name: point.name, latitude: point.latitude, longitude: point.longitude,
      });

      payload = JSON.stringify({
        title: `REUNITE · ${point.name}`,
        body: `${member.display_name} is calling everyone to meet at ${point.name}. Tap to see it on the map.`,
        tag: `knot-reunite-${member.user_id}`,
        critical: true,
        url: `/map?lat=${point.latitude}&lng=${point.longitude}`,
      });
    } else {
      if (member.status !== "help" && member.status !== "critical") return json({ sent: 0, reason: "no alert" });
      if (!member.last_check_in || Date.now() - new Date(member.last_check_in).getTime() > 30 * 60 * 1000) {
        return json({ sent: 0, reason: "not recent" });
      }
      const { data: recent } = await admin
        .from("push_log").select("id").eq("member_user_id", user_id).eq("status", member.status).gte("sent_at", since).limit(1);
      if (recent && recent.length) return json({ sent: 0, reason: "already sent" });
      await admin.from("push_log").insert({ member_user_id: user_id, status: member.status, kind: "alert" });

      const critical = member.status === "critical";
      payload = JSON.stringify({
        title: critical ? "CRITICAL · Bond Knot" : "NEEDS HELP · Bond Knot",
        body: critical
          ? `${member.display_name} is in a critical state. If their life may be in danger, call 112.`
          : `${member.display_name} needs help. Open Bond Knot to see where they checked in.`,
        tag: `knot-alert-${member.user_id}`,
        critical,
        url: "/",
      });
    }

    const { data: others } = await admin.from("members").select("user_id").eq("knot_id", member.knot_id).neq("user_id", user_id);
    const ids = (others ?? []).map((o) => o.user_id);
    if (!ids.length) return json({ sent: 0, members: 0 });
    const { data: subs } = await admin.from("push_subscriptions").select("id, endpoint, p256dh, auth").in("user_id", ids);
    if (!subs?.length) return json({ sent: 0, members: ids.length });

    webpush.setVapidDetails("mailto:support@bond-knot.com", keys.public_key, keys.private_key);
    let sent = 0;
    await Promise.all(
      subs.map(async (s) => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
            TTL: 60 * 60,
            urgency: "high",
          });
          sent++;
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) await admin.from("push_subscriptions").delete().eq("id", s.id);
          else console.error("push failed", code);
        }
      }),
    );
    return json({ sent, members: ids.length });
  } catch (e) {
    console.error("notify-knot error", (e as Error).message);
    return json({ error: "internal" }, 500);
  }
});
