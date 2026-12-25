// Stripe webhook: keeps public.knot_subscriptions in step with Stripe.
// Deployed without JWT checks; every request is verified with STRIPE_WEBHOOK_SECRET instead.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import Stripe from "npm:stripe@17.7.0";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

async function save(stripe: Stripe, sub: Stripe.Subscription) {
  let knotId = sub.metadata?.knot_id;
  let ownerId = sub.metadata?.user_id ?? null;
  if (!knotId) return;
  // Current period end moved to the subscription item in newer API versions
  // deno-lint-ignore no-explicit-any
  const s = sub as any;
  const periodEnd: number | undefined = s.current_period_end ?? s.items?.data?.[0]?.current_period_end;
  const interval = sub.items?.data?.[0]?.price?.recurring?.interval ?? null;
  const { data: knot } = await admin.from("knots").select("id").eq("id", knotId).maybeSingle();
  if (!knot) return; // Knot was deleted
  await admin.from("knot_subscriptions").upsert({
    knot_id: knotId,
    owner_id: ownerId,
    stripe_subscription_id: sub.id,
    status: sub.status,
    plan_interval: interval,
    current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    cancel_at_period_end: !!sub.cancel_at_period_end,
    updated_at: new Date().toISOString(),
  }, { onConflict: "knot_id" });
}

Deno.serve(async (req) => {
  const secret = Deno.env.get("STRIPE_SECRET_KEY");
  const whsec = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (!secret || !whsec) return new Response("not configured", { status: 503 });
  const stripe = new Stripe(secret, { httpClient: Stripe.createFetchHttpClient() });

  const signature = req.headers.get("Stripe-Signature");
  if (!signature) return new Response("missing signature", { status: 400 });
  const raw = await req.text();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(raw, signature, whsec, undefined, Stripe.createSubtleCryptoProvider());
  } catch {
    return new Response("bad signature", { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.subscription) {
          const sub = await stripe.subscriptions.retrieve(session.subscription as string);
          await save(stripe, sub);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await save(stripe, event.data.object as Stripe.Subscription);
        break;
    }
  } catch (e) {
    console.error(e);
    return new Response("handler error", { status: 500 });
  }
  return new Response(JSON.stringify({ received: true }), { headers: { "Content-Type": "application/json" } });
});
