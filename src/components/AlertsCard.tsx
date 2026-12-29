import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { disablePush, enablePush, iosNeedsInstall, pushEnabled, pushSupported } from "@/lib/push";

/** Settings card: turn on push alerts for when someone in the Knot needs HELP or is CRITICAL. */
export function AlertsCard() {
  const { toast } = useToast();
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const supported = pushSupported();
  const needsInstall = supported && iosNeedsInstall();

  useEffect(() => {
    pushEnabled().then(setOn).catch(() => setOn(false));
  }, []);

  const turnOn = async () => {
    setBusy(true);
    try {
      const r = await enablePush();
      if (r.ok) {
        setOn(true);
        toast({ title: "Alerts on", description: "You'll be notified if someone in your Knot needs help, even with the app closed." });
      } else if (r.reason === "denied") {
        toast({ title: "Notifications are blocked", description: "Allow notifications for Bond Knot in your phone or browser settings, then try again." });
      } else if (r.reason === "ios-install") {
        toast({ title: "Add Bond Knot to your Home Screen first", description: "On iPhone, alerts only work in the installed app." });
      } else {
        toast({ title: "Couldn't turn on alerts", description: "Please try again in a moment." });
      }
    } catch {
      toast({ title: "Couldn't turn on alerts", description: "Please try again in a moment." });
    }
    setBusy(false);
  };

  const turnOff = async () => {
    setBusy(true);
    await disablePush().catch(() => {});
    setOn(false);
    setBusy(false);
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-xs text-muted-foreground">Emergency alerts</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-xs text-muted-foreground">
          Get a notification when someone in your Knot taps HELP or CRITICAL, even when the app is closed.
        </p>
        {!supported ? (
          <p className="text-xs text-warning">This browser doesn't support notifications. Try Chrome, or install the app.</p>
        ) : needsInstall ? (
          <p className="text-xs text-warning">
            On iPhone, add Bond Knot to your Home Screen (Share → Add to Home Screen) and open it from there to turn on alerts.
          </p>
        ) : on ? (
          <Button variant="outline" className="w-full justify-start" onClick={turnOff} disabled={busy}>
            <BellOff className="h-4 w-4 mr-2" /> {busy ? "Turning off..." : "Alerts are on · turn off on this device"}
          </Button>
        ) : (
          <Button className="w-full justify-start bg-primary text-black font-bold" onClick={turnOn} disabled={busy}>
            <Bell className="h-4 w-4 mr-2" /> {busy ? "Turning on..." : "Turn on alerts on this device"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
