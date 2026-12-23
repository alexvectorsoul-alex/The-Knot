import { useMemo, useState } from "react";
import { Bell, Mail, Share2, Copy, Check, MapPin, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useMapMarkers } from "@/hooks/useMapMarkers";
import type { Dependent } from "@/hooks/useLocalUser";
import { buildReuniteMessage, findMeetingPoints, mailtoLink, selectablePoints } from "@/lib/reunite";
import { cn } from "@/lib/utils";
import { sendReuniteToKnot } from "@/lib/push";

interface Props {
  displayName: string;
  dependents: Dependent[];
}

// Prepares a message with the chosen meeting point and hands it to the phone's
// own mail app or share sheet. Nothing is sent from our servers.
export function ReuniteFamilyDialog({ displayName, dependents }: Props) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const { markers } = useMapMarkers();
  const { toast } = useToast();

  const points = useMemo(() => selectablePoints(markers), [markers]);
  const { alpha, beta } = useMemo(() => findMeetingPoints(markers), [markers]);
  const selected = points.find((p) => p.id === selectedId) ?? points[0] ?? null;

  const emails = dependents.map((d) => d.email?.trim()).filter((e): e is string => !!e);
  const message = selected ? buildReuniteMessage(displayName, selected) : null;
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const tagFor = (id: string) => (id === alpha?.id ? "ALPHA" : id === beta?.id ? "BETA" : null);

  const sendEmail = () => {
    if (!message) return;
    window.location.href = mailtoLink(emails, message.subject, message.body);
  };

  const sendToKnot = async () => {
    if (!selected) return;
    setSending(true);
    try {
      const r = await sendReuniteToKnot(selected.id);
      if (r.reason === "already sent") {
        toast({ title: "Already sent", description: "Your Knot got this Reunite less than 2 minutes ago." });
      } else if (r.members === 0) {
        toast({ title: "No one else in your Knot yet", description: "Invite them first, or share the message below." });
      } else {
        toast({
          title: `Reunite sent · ${selected.name}`,
          description: r.sent > 0
            ? "Your Knot is getting an alert. It's in the Activity Feed too."
            : "It's in the Activity Feed. No one has alerts turned on yet, so share it below too.",
        });
      }
    } catch {
      toast({ title: "Couldn't send", description: "Check your connection, or share the message below.", variant: "destructive" });
    } finally {
      setSending(false);
    }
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
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setSelectedId(null); }}>
      <DialogTrigger asChild>
        <Button size="sm" className="bg-critical/70 flex-1 text-white">
          <Bell className="h-4 w-4 mr-1" />
          Reunite
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-card sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Reunite</DialogTitle>
          <DialogDescription className="sr-only">Choose a meeting point and send it to your Knot.</DialogDescription>
        </DialogHeader>

        {!selected || !message ? (
          <div className="space-y-3 text-sm text-muted-foreground">
            <p className="flex gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-primary mt-0.5" />
              First add a meeting point on the map, for example <b className="text-foreground">Alpha</b> and{" "}
              <b className="text-foreground">Beta</b>.
            </p>
            <p>Open the Map, press and hold where you want to meet, choose "Meeting Point" and save it.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Where do you meet?</p>
              <div role="radiogroup" aria-label="Meeting point" className="space-y-2">
                {points.map((p) => {
                  const tag = tagFor(p.id);
                  const isSelected = p.id === selected.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSelectedId(p.id)}
                      className={cn(
                        "w-full flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
                        isSelected ? "border-primary bg-primary/10" : "border-border bg-secondary/50",
                      )}
                    >
                      <span className={cn("h-4 w-4 rounded-full border-2 shrink-0", isSelected ? "border-primary bg-primary" : "border-muted-foreground")} />
                      <span className="flex-1 text-sm font-heading font-semibold truncate">{p.name}</span>
                      {tag && <span className="text-[10px] font-bold tracking-wider text-primary">{tag}</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            <pre className="whitespace-pre-wrap break-words rounded-lg bg-secondary/60 p-3 text-xs font-sans text-foreground">
              {message.body}
            </pre>

            <div className="space-y-2">
              <Button className="w-full bg-critical hover:bg-critical/90 text-white font-bold" onClick={sendToKnot} disabled={sending}>
                <Send className="h-4 w-4 mr-2" />
                {sending ? "Sending..." : "Send to my Knot"}
              </Button>
              <p className="text-[11px] text-muted-foreground text-center">
                Everyone in your Knot gets an alert with the point on the map.
              </p>
              <Button variant="outline" className="w-full font-bold" onClick={sendEmail} disabled={emails.length === 0}>
                <Mail className="h-4 w-4 mr-2" />
                {emails.length > 0
                  ? `Email ${emails.length} linked ${emails.length > 1 ? "people" : "person"}`
                  : "No linked emails"}
              </Button>
              {emails.length === 0 && (
                <p className="text-xs text-muted-foreground text-center">
                  Link people outside the app with their email to send it to them too.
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
