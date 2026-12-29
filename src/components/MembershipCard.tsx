import { useEffect, useState } from "react";
import { CreditCard, Check, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type Membership = {
  status: string;
  plan_interval: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
};

const ACTIVE = ["active", "trialing", "past_due"];
const PAYWALL_FROM = new Date("2027-02-02T00:00:00+01:00").getTime();

export function MembershipCard({ knotId, isCreator }: { knotId: string; isCreator: boolean }) {
  const { toast } = useToast();
  const [membership, setMembership] = useState<Membership | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [comped, setComped] = useState(false);
  const paywallLive = Date.now() >= PAYWALL_FROM;

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (supabase.from("knot_subscriptions" as any) as any)
        .select("status, plan_interval, current_period_end, cancel_at_period_end")
        .eq("knot_id", knotId)
        .maybeSingle()
        .then(({ data }: { data: Membership | null }) => {
          if (!cancelled) { setMembership(data); setLoaded(true); }
        });
    load();
    supabase.rpc("my_knot_access" as never).then(({ data }) => {
      if (!cancelled && data) setComped(!!(data as { comped?: boolean }).comped);
    });

    // Coming back from Stripe Checkout: the webhook may need a few seconds
    const params = new URLSearchParams(window.location.search);
    const billing = params.get("billing");
    let timer: number | undefined;
    if (billing) {
      window.history.replaceState({}, "", window.location.pathname);
      if (billing === "success") {
        toast({ title: "Thank you!", description: "Your membership is being activated." });
        let tries = 0;
        timer = window.setInterval(() => { tries++; load(); if (tries >= 6) window.clearInterval(timer); }, 2500);
      } else {
        toast({ title: "Payment cancelled", description: "Nothing was charged." });
      }
    }
    return () => { cancelled = true; if (timer) window.clearInterval(timer); };
  }, [knotId, toast]);

  const go = async (action: "checkout" | "portal", interval?: "month" | "year") => {
    setBusy(interval ?? action);
    const { data, error } = await supabase.functions.invoke("stripe-billing", { body: { action, interval } });
    if (error || !data?.url) {
      setBusy(null);
      toast({ title: "Couldn't open the payment page", description: "Check your connection and try again.", variant: "destructive" });
      return;
    }
    window.location.href = data.url;
  };

  const isActive = !!membership && ACTIVE.includes(membership.status);
  const until = membership?.current_period_end
    ? new Date(membership.current_period_end).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
    : null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-xs text-muted-foreground">Membership</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {!loaded ? (
          <div className="flex justify-center py-2"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>
        ) : isActive ? (
          <>
            <div className="flex items-start gap-3 px-2">
              <Check className="h-4 w-4 text-safe shrink-0 mt-0.5" />
              <div className="text-sm">
                <p>Bond Knot · {membership!.plan_interval === "year" ? "Yearly" : "Monthly"}</p>
                {until && (
                  <p className="text-xs text-muted-foreground">
                    {membership!.cancel_at_period_end ? `Ends on ${until}` : `Renews on ${until}`}
                    {membership!.status === "past_due" ? " · payment pending" : ""}
                  </p>
                )}
              </div>
            </div>
            {isCreator ? (
              <Button variant="outline" className="w-full justify-start" onClick={() => go("portal")} disabled={!!busy}>
                {busy === "portal" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CreditCard className="h-4 w-4 mr-2" />}
                Manage membership
              </Button>
            ) : (
              <p className="text-xs text-muted-foreground px-2">Your Knot's creator covers the membership. You join free.</p>
            )}
          </>
        ) : isCreator ? (
          <>
            <p className="text-xs text-foreground px-2">
              {comped
                ? "Founder Knot: free forever, thank you for being here from the start. You can still subscribe to support Bond Knot."
                : paywallLive
                  ? "Try Bond Knot free for 7 days, then choose monthly or yearly. It covers you and up to 10 invited people."
                  : "Bond Knot is free until 2 February. You can already choose a plan: 7 days free, and it covers you and up to 10 invited people."}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" className="flex-col h-auto py-3" onClick={() => go("checkout", "month")} disabled={!!busy}>
                {busy === "month" ? <Loader2 className="h-4 w-4 animate-spin" /> : <><span className="text-base font-bold">€3.99</span><span className="text-xs text-muted-foreground">per month</span></>}
              </Button>
              <Button variant="outline" className="flex-col h-auto py-3" onClick={() => go("checkout", "year")} disabled={!!busy}>
                {busy === "year" ? <Loader2 className="h-4 w-4 animate-spin" /> : <><span className="text-base font-bold">€29.99</span><span className="text-xs text-muted-foreground">per year</span></>}
              </Button>
            </div>
          </>
        ) : (
          <p className="text-xs text-foreground px-2">Only the person who created your Knot pays. You join free, with every feature.</p>
        )}
      </CardContent>
    </Card>
  );
}
