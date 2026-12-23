import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { User, Users, UserPlus, Trash2, CheckCircle2, AlertTriangle, ShieldAlert, MapPin, ListChecks } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { type StatusType } from "@/lib/store";
import { useMembers } from "@/hooks/useMembers";
import { useActivityLog } from "@/hooks/useActivityLog";
import { formatWhen, isActiveNow, timeAgo } from "@/lib/timeAgo";
import { useLocalUser } from "@/hooks/useLocalUser";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { isValidEmail } from "@/lib/reunite";
import { ReuniteFamilyDialog } from "@/components/ReuniteFamilyDialog";
import { useToast } from "@/hooks/use-toast";
import MemberDetailSheet from "@/components/MemberDetailSheet";

export default function Grupo() {
  const { user, addDependent, removeDependent, shareLocation, updateStatus } = useLocalUser();
  const { user: authUser } = useAuth();
  const { toast } = useToast();
  const { roster } = useMembers();
  const { entries: activity, hasMore } = useActivityLog(10);
  const navigate = useNavigate();
  const [sheetUserId, setSheetUserId] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [depName, setDepName] = useState("");
  const [depRelation, setDepRelation] = useState("Family member");
  const [depLocation, setDepLocation] = useState("");
  const [depEmail, setDepEmail] = useState("");

  const dependents = user?.dependents ?? [];

  const [savingDep, setSavingDep] = useState(false);

  const handleAddDependent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!depName.trim()) return;
    if (depEmail.trim() && !isValidEmail(depEmail)) {
      toast({ title: "Check the email", description: "That email address doesn't look right.", variant: "destructive" });
      return;
    }
    setSavingDep(true);
    const { error } = await addDependent({
      name: depName.trim(),
      relation: depRelation,
      location: depLocation.trim() || "No location set",
      status: null,
      email: depEmail.trim() || undefined,
    });
    setSavingDep(false);
    if (error) {
      toast({ title: "Couldn't link family member", description: "Check your connection and try again.", variant: "destructive" });
      return;
    }
    toast({ title: "Node linked", description: `${depName.trim()} added as ${depRelation}` });
    setDepName("");
    setDepRelation("Family member");
    setDepLocation("");
    setDepEmail("");
    setDialogOpen(false);
  };

  const handleStatusClick = (status: StatusType) => {
    if (!navigator.geolocation) {
      toast({ title: "Geolocation not available", description: "Your browser doesn't support location sharing.", variant: "destructive" });
      return;
    }
    setUpdatingStatus(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { error } = await shareLocation(pos.coords.latitude, pos.coords.longitude, status);
        setUpdatingStatus(false);
        if (error) {
          toast({ title: "Couldn't update status", description: error.message, variant: "destructive" });
        }
      },
      async () => {
        // No permission or no fix: send the status alone, never a fake 0,0 location
        await updateStatus(status);
        setUpdatingStatus(false);
        toast({ title: "Status updated without location", description: "Location access was denied or unavailable." });
      },
      { enableHighAccuracy: true, timeout: 60000 }
    );
  };

  const goToLocation = (e: React.MouseEvent, lat: number, lng: number) => {
    e.stopPropagation();
    navigate("/map", { state: { focusLat: lat, focusLng: lng } });
  };

  const sheetEntry = sheetUserId ? roster.find((r) => r.userId === sheetUserId) : undefined;

  useEffect(() => {
    const quickStatus = searchParams.get("quickstatus");
    if (quickStatus === "ok" || quickStatus === "help" || quickStatus === "critical") {
      handleStatusClick(quickStatus);
      // Clean the URL so refreshing doesn't re-trigger it
      setSearchParams({}, { replace: true });
    }
  }, []);

  return (
    <div className="space-y-5">

      {/* Status Buttons */}
      <div className="grid grid-cols-3 gap-3">
        <Button size="xl" disabled={updatingStatus} className={cn("flex-col gap-1 bg-secondary/70 text-white/70", user?.status === "ok" && "text-safe")} onClick={() => handleStatusClick("ok")}>
          <CheckCircle2 className="h-6 w-6" />
          <span className="text-xs">I´M OK</span>
        </Button>
        <Button size="xl" disabled={updatingStatus} className={cn("flex-col gap-1 bg-secondary/70 text-white/70", user?.status === "help" && "text-warning")} onClick={() => handleStatusClick("help")}>
          <AlertTriangle className="h-6 w-6" />
          <span className="text-xs">HELP</span>
        </Button>
        <Button size="xl" disabled={updatingStatus} className={cn("flex-col gap-1 bg-secondary/70 text-white/70", user?.status === "critical" && "text-critical")} onClick={() => handleStatusClick("critical")}>
          <ShieldAlert className="h-6 w-6" />
          <span className="text-xs">CRITICAL</span>
        </Button>
      </div>

      {/* Members / Activity Accordion */}
      <Accordion type="single" collapsible defaultValue="members">
        <AccordionItem value="members" className="">
          <AccordionTrigger className="hover:no-underline">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              KNOT MEMBERS ({roster.length})
            </CardTitle>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-2">
              {roster.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-2">No members yet</p>
              )}
              {roster.map((entry) => {
                const isCurrentUser = entry.userId === authUser?.id;
                const name = isCurrentUser && user ? user.displayName : entry.displayName;
                const hasValidLocation =
                  entry.latitude != null &&
                  entry.longitude != null &&
                  !(entry.latitude === 0 && entry.longitude === 0);

                return (
                  <Card key={entry.userId} className="relative transition-all"
                    onClick={() => setSheetUserId(entry.userId)}
                  >
                    <span className={cn("absolute top-2 right-2 h-2 w-2 rounded-full shrink-0",
                      entry.status === "ok" ? "bg-safe" :
                      entry.status === "help" ? "bg-warning animate-pulse-glow" :
                      entry.status === "critical" ? "bg-critical animate-pulse-glow" : ""
                    )} />

                    <CardContent className="flex items-center justify-between gap-3">
                      <div className="flex h-10 w-10 items-center justify-center">
                        <User className="text-primary" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="font-semibold truncate">
                          {name}
                          {isCurrentUser && <span className="text-primary text-xs ml-2">(You)</span>}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {entry.lastCheckIn ? `Check-in · ${formatWhen(entry.lastCheckIn)}` : "No check-in yet"}
                        </p>
                        {isActiveNow(entry.lastSeen) && (
                          <p className="text-[11px] text-safe whitespace-nowrap">● active now</p>
                        )}
                      </div>

                      <div className="flex flex-col justify-center items-center gap-2">
                        {hasValidLocation ? (
                          <button
                            onClick={(e) => goToLocation(e, entry.latitude!, entry.longitude!)}
                            className="text-[11px] text-muted-foreground font-mono flex items-center gap-1 mt-0.5 hover:text-primary transition-colors"
                          >
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                            {entry.latitude!.toFixed(4)}, {entry.longitude!.toFixed(4)}
                          </button>
                        ) : (
                          <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                            <MapPin className="h-4 w-4 shrink-0" />
                            Location unknown
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="activity" >
          <AccordionTrigger className="hover:no-underline">
            <CardTitle className="text-base flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-primary" />
              ACTIVITY FEED
            </CardTitle>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-2">
              {activity.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-2">No activity yet</p>
              )}
              {activity.map((item) => (
                <div key={item.id} className="flex items-start gap-3 rounded-lg bg-secondary/50 px-3 py-2.5">
                  <span className="mt-1 h-2 w-2 rounded-full shrink-0 bg-white/30" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">
                      <span className="font-semibold">{item.actor_name}</span>{" "}
                      <span className="text-muted-foreground">{item.action}</span>
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground font-mono shrink-0">{timeAgo(item.created_at)}</span>
                </div>
              ))}
              {hasMore && (
                <Button onClick={() => navigate("/activity")} variant="ghost" size="sm" className="w-full mt-1 text-muted-foreground">
                  See more
                </Button>
              )}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* Family Nodes */}
      <Card >
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            REUNITE ({dependents.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {dependents.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-2">No linked family members</p>
          )}
          {dependents.map((dep) => (
            <div key={dep.id} className="flex items-center gap-3 rounded-lg bg-secondary/50 px-3 py-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-bold">
                {dep.name[0]}
              </div>
              <div className="flex-1">
                <p className="text-sm font-heading font-semibold">{dep.name}</p>
                <p className="text-xs text-muted-foreground">{dep.relation} — {dep.location}</p>
                {dep.email && <p className="text-[11px] text-muted-foreground/80 truncate">{dep.email}</p>}
              </div>
              <span className={cn("h-2.5 w-2.5 rounded-full", dep.status === "ok" ? "bg-safe" : "bg-muted-foreground")} />
              <button
                onClick={async () => {
                  const { error } = await removeDependent(dep.id);
                  toast(error
                    ? { title: "Couldn't remove", description: "Check your connection and try again.", variant: "destructive" }
                    : { title: "Node removed", description: `${dep.name} was unlinked` });
                }}
                className="text-muted-foreground transition-all p-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}

          <div className="flex gap-2 pt-1">
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="flex-1">
                  <UserPlus className="h-4 w-4 mr-1" />Link</Button>
              </DialogTrigger>

              <DialogContent className="bg-card">
                <DialogHeader>
                  <DialogTitle>Link Member</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddDependent} className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input value={depName} onChange={(e) => setDepName(e.target.value)} placeholder="Full Name" className="bg-secondary" required />
                  </div>
                  <div className="space-y-2">
                    <Label>Relationship</Label>
                    <Select value={depRelation} onValueChange={setDepRelation}>
                      <SelectTrigger className="bg-secondary">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Son/Daughter">Son/Daughter</SelectItem>
                        <SelectItem value="Partner">Partner</SelectItem>
                        <SelectItem value="Parent">Parent</SelectItem>
                        <SelectItem value="Family member">Family member</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Usual Location</Label>
                    <Input value={depLocation} onChange={(e) => setDepLocation(e.target.value)} placeholder="Home, Work, School..." className="bg-secondary" />
                  </div>
                  <div className="space-y-2">
                    <Label>Email <span className="text-muted-foreground font-normal">(optional)</span></Label>
                    <Input type="email" inputMode="email" autoComplete="off" value={depEmail} onChange={(e) => setDepEmail(e.target.value)}
                      placeholder="For Reunite Family messages" className="bg-secondary" />
                    <p className="text-[11px] text-muted-foreground">Only you can see it, on any of your devices.</p>
                  </div>
                  <Button type="submit" className="bg-primary w-full text-black font-bold" disabled={savingDep}>
                    <UserPlus className="h-4 w-4 mr-2" /> {savingDep ? "Linking..." : "Link"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>

            <ReuniteFamilyDialog displayName={user?.displayName ?? ""} dependents={dependents} />
          </div>
        </CardContent>
      </Card>

      {/* Member Detail Sheet */}
      <MemberDetailSheet
        member={
          sheetEntry
            ? {
                userId: sheetEntry.userId,
                displayName:
                  sheetEntry.userId === authUser?.id && user ? user.displayName : sheetEntry.displayName,
                status: sheetEntry.status,
                lastCheckIn: sheetEntry.lastCheckIn,
                lastSeen: sheetEntry.lastSeen,
              }
            : null
        }
        onClose={() => setSheetUserId(null)}
      />
    </div>
  );
}