import { useMemo, useState } from "react";
import { Bell, Mail, Share2, Copy, Check, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useMapMarkers } from "@/hooks/useMapMarkers";
import type { Dependent } from "@/hooks/useLocalUser";
import { buildReuniteMessage, findMeetingPoints, mailtoLink } from "@/lib/reunite";

interface Props {
  displayName: string;
  dependents: Dependent[];
}

// Prepares a message with the Alpha/Beta meeting points and hands it to the
// phone's own mail app or share sheet. Nothing is sent from our servers, and
// family emails never leave the device.
export function ReuniteFamilyDialog({ displayName, dependents }: Props) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const { markers } = useMapMarkers();
  const { toast } = useToast();

  const { alpha, beta } = useMemo(() => findMeetingPoints(markers), [markers]);
  const emails = dependents.map((d) => d.email?.trim()).filter((e): e is string => !!e);
  const message = alpha || beta ? buildReuniteMessage(displayName, alpha, beta) : null;
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const sendEmail = () => {
    if (!message) return;
    window.location.href = mailtoLink(emails, message.subject, message.body);
  };

  const share = async () => {
    if (!message) return;
    try {
      await navigator.share({ title: message.subject, text: message.body });
    } catch {
      // the user closed the share sheet
    }
  };

  const copy = async () => {
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message.body);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Couldn't copy", description: "Select the text and copy it by hand.", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="bg-critical/70 flex-1 text-white">
          <Bell className="h-4 w-4 mr-1" />
          Reunite Family
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-card sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reunite Family</DialogTitle>
          <DialogDescription className="sr-only">Send your family the Alpha and Beta meeting points.</DialogDescription>
        </DialogHeader>

        {!message ? (
          <div className="space-y-3 text-sm text-muted-foreground">
            <p className="flex gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-primary mt-0.5" />
              First add your meeting points on the map and name them <b className="text-foreground">Alpha</b> and{" "}
              <b className="text-foreground">Beta</b>.
            </p>
            <p>Open the Map, press and hold where you want to meet, and save the point with that name.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {(!alpha || !beta) && (
              <p className="text-xs text-warning">
                Only the {alpha ? "Alpha" : "Beta"} point is set. Add a point named {alpha ? "Beta" : "Alpha"} on the map to include it.
              </p>
            )}
            <pre className="whitespace-pre-wrap break-words rounded-lg bg-secondary/60 p-3 text-xs font-sans text-foreground max-h-56 overflow-y-auto">
              {message.body}
            </pre>

            <div className="space-y-2">
              <Button className="w-full text-black font-bold" onClick={sendEmail} disabled={emails.length === 0}>
                <Mail className="h-4 w-4 mr-2" />
                {emails.length > 0
                  ? `Email ${emails.length} family member${emails.length > 1 ? "s" : ""}`
                  : "No family emails added"}
              </Button>
              {emails.length === 0 && (
                <p className="text-xs text-muted-foreground text-center">
                  Add an email to your family members to send it by email.
                </p>
              )}
              <div className="flex gap-2">
                {canShare && (
                  <Button variant="outline" className="flex-1" onClick={share}>
                    <Share2 className="h-4 w-4 mr-2" /> WhatsApp / SMS
                  </Button>
                )}
                <Button variant="outline" className="flex-1" onClick={copy}>
                  {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground text-center">
              Your phone opens the message ready to send. Check it and tap Send.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
