import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLocalUser } from "@/hooks/useLocalUser";
import { MembershipCard } from "@/components/MembershipCard";

// Blocks the app only when the server says this Knot has no access (no membership,
// not a founder Knot, after the launch date). Offline or on any error the app stays open.
export function AccessGate({ children }: { children: React.ReactNode }) {
  const { user } = useLocalUser();
  const { user: authUser, signOut } = useAuth();
  const [blocked, setBlocked] = useState(false);
  const [creatorId, setCreatorId] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.knotId) return;
    let cancelled = false;
    supabase.rpc("my_knot_access" as never).then(({ data, error }) => {
      if (cancelled || error || !data) return;
      setBlocked((data as { access?: boolean }).access === false);
    });
    supabase.from("knots").select("created_by").eq("id", user.knotId).single()
      .then(({ data }) => { if (!cancelled && data) setCreatorId(data.created_by); });
    return () => { cancelled = true; };
  }, [user?.knotId]);

  if (!blocked || !user?.knotId) return <>{children}</>;
  const isCreator = !!authUser?.id && creatorId === authUser.id;

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 gap-6">
      <img className="max-w-52" src="/logo-bk.png" alt="Bond Knot" />
      <div className="w-full max-w-sm space-y-4">
        <p className="text-sm text-foreground text-center">
          {isCreator
            ? "Your Knot needs a membership to keep going. Start with 7 days free."
            : "Your Knot's membership has ended. Ask the person who created it to renew it from Settings."}
        </p>
        {creatorId !== null && <MembershipCard knotId={user.knotId} isCreator={isCreator} />}
        <Button variant="outline" className="w-full border-0 text-warning" onClick={() => signOut()}>
          <LogOut className="h-4 w-4 mr-2" /> SIGN OUT
        </Button>
      </div>
    </div>
  );
}
