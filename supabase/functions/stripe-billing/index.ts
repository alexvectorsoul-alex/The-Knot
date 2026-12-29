// Membership payments with Stripe, for the signed-in creator of a Knot.
// POST {action:"checkout", interval:"month"|"year"} -> { url } of a Stripe Checkout page
// POST {action:"portal"}                            -> { url } of the Stripe customer portal
// Only the Knot's creator can pay; members are covered by the creator's membership.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import Stripe from "npm:stripe@17.7.0";

const PRODUCT_ID = Deno.env.get("STRIPE_PRODUCT_ID") ?? "prod_VsPBA1cTsku2FO"; // "The Knot"
const ALLOWED_ORIGINS = [
  "https://app.bond-knot.com",
  "https://app.the-knot.xyz",
  "https://the-knot-zeta.vercel.app",
  "http://localhost:8080",
  "http://localhost:5173",
];

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const secret = Deno.env.get("STRIPE_SECRET_KEY");
  if (!secret) return json({ error: "Payments are not set up yet" }, 503);
  const stripe = new Stripe(secret, { httpClient: Stripe.createFetchHttpClient() });

  try {
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Not authenticated" }, 401);
    const { data: { user }, error: userError } = await admin.auth.getUser(token);
    if (userError || !user) return json({ error: "Not authenticated" }, 401);

    const { data: member } = await admin.from("members").select("knot_id").eq("user_id", user.id).maybeSingle();
    if (!member) return json({ error: "You are not in a Knot" }, 400);
    const { data: knot } = await admin.from("knots").select("id, created_by").eq("id", member.knot_id).single();
    if (!knot || knot.created_by !== user.id) {
      return json({ error: "Only the person who created this Knot can manage its membership" }, 403);
    }

    const origin = req.headers.get("Origin") ?? "";
    const base = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
    const body = await req.json().catch(() => ({}));

    // Stripe customer for this user (created once)
    const { data: existing } = await admin.from("stripe_customers").select("customer_id").eq("user_id", user.id).maybeSingle();
    let customerId = existing?.customer_id as string | undefined;

    if (body.action === "portal") {
      if (!customerId) return json({ error: "No membership yet" }, 400);
      const portal = await stripe.billingPortal.sessions.create({ customer: customerId, return_url: `${base}/config` });
      return json({ url: portal.url });
    }

    if (body.action !== "checkout") return json({ error: "Unknown action" }, 400);
    const interval = body.interval === "year" ? "year" : "month";

    // Already paying? Send them to the portal instead of a second subscription
    const { data: sub } = await admin.from("knot_subscriptions").select("status").eq("knot_id", knot.id).maybeSingle();
    if (sub && ["active", "trialing", "past_due"].includes(sub.status) && customerId) {
      const portal = await stripe.billingPortal.sessions.create({ customer: customerId, return_url: `${base}/config` });
      return json({ url: portal.url, alreadyMember: true });
    }

    if (!customerId) {
      const customer = await stripe.customers.create({ email: user.email ?? undefined, metadata: { user_id: user.id } });
      customerId = customer.id;
      await admin.from("stripe_customers").insert({ user_id: user.id, customer_id: customerId });
    }

    const prices = await stripe.prices.list({ product: PRODUCT_ID, active: true, type: "recurring", limit: 10 });
    const price = prices.data.find((p) => p.recurring?.interval === interval);
    if (!price) return json({ error: `No ${interval}ly price found` }, 500);

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: price.id, quantity: 1 }],
      client_reference_id: knot.id,
      // 7 days free the first time a Knot subscribes
      subscription_data: { metadata: { knot_id: knot.id, user_id: user.id }, ...(sub ? {} : { trial_period_days: 7 }) },
      allow_promotion_codes: true,
      success_url: `${base}/config?billing=success`,
      cancel_url: `${base}/config?billing=cancel`,
    });
    return json({ url: session.url });
  } catch (e) {
    console.error(e);
    return json({ error: "Payment service error" }, 500);
  }
});
