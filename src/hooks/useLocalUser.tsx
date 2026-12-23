import { createContext, useContext, ReactNode, useCallback, useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { notifyKnotAlert } from "@/lib/push";
import type { StatusType } from "@/lib/store";
import { enqueueAction } from "@/lib/syncQueue";

export interface Dependent {
  id: string;
  name: string;
  relation: string;
  location: string;
  status: StatusType;
  // Optional; private to the user, used only to pre-fill "Reunite Family" emails
  email?: string;
}

interface LocalUser {
  displayName: string;
  knotId: string;
  status: StatusType;
  dependents: Dependent[];
}

interface LocalUserContextType {
  user: LocalUser | null;
  isSetup: boolean;
  loading: boolean;
  createKnot: (displayName: string, knotName?: string) => Promise<{ error: Error | null; code?: string }>;
  joinKnot: (code: string, displayName: string) => Promise<{ error: Error | null }>;
  updateStatus: (status: StatusType) => Promise<void>;
  updateName: (name: string) => Promise<void>;
  addDependent: (dep: Omit<Dependent, "id">) => Promise<{ error: Error | null }>;
  removeDependent: (id: string) => Promise<{ error: Error | null }>;
  shareLocation: (lat: number, lng: number, status: StatusType) => Promise<{ error: Error | null }>;
  leaveKnot: () => Promise<{ error: Error | null }>;
  deleteKnot: () => Promise<{ error: Error | null }>;
  stopSharingLocation: () => Promise<{ error: Error | null }>;
  deleteAccount: () => Promise<{ error: Error | null }>;
}

const LEGACY_DEPENDENTS_KEY = "aegis-dependents"; // old device-only storage, migrated on first load
const familyCacheKey = (userId: string) => `family-links-${userId}`;
const CACHED_MEMBER_KEY = "cached-member"; // same key used by useAuth.ts's cacheMember()

// Patches the locally cached member record so the UI reflects an offline
// change immediately, even though the write itself is queued for later.
function patchCachedMember(changes: Record<string, unknown>) {
  try {
    const raw = localStorage.getItem(CACHED_MEMBER_KEY);
    if (!raw) return;
    const cached = JSON.parse(raw);
    localStorage.setItem(CACHED_MEMBER_KEY, JSON.stringify({ ...cached, ...changes }));
  } catch {
    // ignore, this is just a best-effort local reflection
  }
}

const LocalUserContext = createContext<LocalUserContextType | undefined>(undefined);

export function LocalUserProvider({ children }: { children: ReactNode }) {
  const { user: authUser, member, loading: authLoading, refetchMember } = useAuth();
  const [dependents, setDependents] = useState<Dependent[]>([]);

  // Family members are stored on the user's account (private to them, RLS) so
  // they show on every device. A local copy keeps them readable offline.
  const fetchFamily = useCallback(async () => {
    if (!authUser) {
      setDependents([]);
      return;
    }
    const cacheKey = familyCacheKey(authUser.id);
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) setDependents(JSON.parse(cached));
    } catch {
      // ignore corrupted cache
    }

    const { data, error } = await supabase
      .from("family_links")
      .select("id, name, relation, location, email")
      .order("created_at");
    if (error || !data) return; // offline: keep the cached copy

    let rows = data;
    // One-time move of family members saved on this device before syncing existed
    try {
      const legacy = localStorage.getItem(LEGACY_DEPENDENTS_KEY);
      if (legacy) {
        const old: Dependent[] = JSON.parse(legacy);
        const known = new Set(rows.map((r) => `${r.name.toLowerCase()}|${r.email ?? ""}`));
        const toUpload = old
          .filter((d) => d.name?.trim() && !known.has(`${d.name.trim().toLowerCase()}|${d.email ?? ""}`))
          .map((d) => ({
            name: d.name.trim(),
            relation: d.relation || "Family member",
            location: d.location && d.location !== "No location set" ? d.location : null,
            email: d.email || null,
          }));
        if (toUpload.length > 0) {
          const { data: inserted, error: insertError } = await supabase
            .from("family_links")
            .insert(toUpload)
            .select("id, name, relation, location, email");
          if (insertError) throw insertError;
          rows = [...rows, ...(inserted ?? [])];
        }
        localStorage.removeItem(LEGACY_DEPENDENTS_KEY);
      }
    } catch (e) {
      console.error("Couldn't move local family members to the account", e);
    }

    const deps: Dependent[] = rows.map((r) => ({
      id: r.id,
      name: r.name,
      relation: r.relation,
      location: r.location || "No location set",
      email: r.email ?? undefined,
      status: null,
    }));
    setDependents(deps);
    try {
      localStorage.setItem(cacheKey, JSON.stringify(deps));
    } catch {
      // cache is best-effort
    }
  }, [authUser]);

  useEffect(() => {
    fetchFamily();
  }, [fetchFamily]);

  // Live updates when the same user adds or removes someone on another device
  useEffect(() => {
    if (!authUser) return;
    const channel = supabase
      .channel(`family_links-${authUser.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "family_links", filter: `user_id=eq.${authUser.id}` }, () => fetchFamily())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [authUser, fetchFamily]);

  const user: LocalUser | null = member
    ? {
        displayName: member.display_name,
        knotId: member.knot_id,
        status: member.status as StatusType,
        dependents,
      }
    : null;

  const createKnot = useCallback(async (displayName: string, knotName?: string) => {
    const { data, error } = await supabase.rpc("create_knot", {
      p_display_name: displayName,
      p_knot_name: knotName,
    });
    if (!error) await refetchMember();
    return { error: error as Error | null, code: data?.code };
  }, [refetchMember]);

  const joinKnot = useCallback(async (code: string, displayName: string) => {
    const { error } = await supabase.rpc("join_knot", {
      p_code: code.toUpperCase(),
      p_display_name: displayName,
    });
    if (!error) await refetchMember();
    return { error: error as Error | null };
  }, [refetchMember]);

  // The database blocks the creator from leaving (they delete the Knot instead),
  // so an empty result here means that rule was hit
  const leaveKnot = useCallback(async () => {
    if (!authUser || !user) return { error: new Error("Not authenticated") };

    const { data, error } = await supabase
      .from("members")
      .delete()
      .eq("user_id", authUser.id)
      .select();

    if (error) return { error: error as Error };
    if (!data || data.length === 0) {
      return { error: new Error("The creator can't leave the Knot. Delete it instead.") };
    }

    await refetchMember(); // member becomes null, isSetup flips false, Gate redirects to /setup
    return { error: null };
  }, [authUser, user, refetchMember]);

  // Only the creator passes the database policy, an empty result means someone else tried
  const deleteKnot = useCallback(async () => {
    if (!user) return { error: new Error("No knot to delete") };

    const { data, error } = await supabase
      .from("knots")
      .delete()
      .eq("id", user.knotId)
      .select();

    if (error) return { error: error as Error };
    if (!data || data.length === 0) {
      return { error: new Error("Only the creator can delete the Knot.") };
    }

    await refetchMember(); // your own member row is gone too (cascade), isSetup flips false
    return { error: null };
  }, [user, refetchMember]);

  const updateStatus = useCallback(async (status: StatusType) => {
    if (!authUser) return;
    try {
      const { error } = await supabase
        .from("members")
        .update({ status, last_check_in: new Date().toISOString() })
        .eq("user_id", authUser.id);
      if (error) throw error;
      notifyKnotAlert(status);
      await refetchMember();
    } catch {
      enqueueAction("update_status", { userId: authUser.id, status });
      patchCachedMember({ status, last_check_in: new Date().toISOString() });
      await refetchMember();
    }
  }, [authUser, refetchMember]);

  const shareLocation = useCallback(async (lat: number, lng: number, status: StatusType) => {
    if (!authUser) return { error: new Error("Not authenticated") };
    try {
      const { error } = await supabase
        .from("members")
        .update({ latitude: lat, longitude: lng, location_updated_at: new Date().toISOString(), status, last_check_in: new Date().toISOString() })
        .eq("user_id", authUser.id);
      if (error) throw error;
      notifyKnotAlert(status);
      await refetchMember();
      return { error: null };
    } catch {
      enqueueAction("share_location", { userId: authUser.id, lat, lng, status });
      patchCachedMember({
        latitude: lat,
        longitude: lng,
        location_updated_at: new Date().toISOString(),
        status,
        last_check_in: new Date().toISOString(),
      });
      await refetchMember();
      return { error: null };
    }
  }, [authUser, refetchMember]);

  const updateName = useCallback(async (name: string) => {
    if (!authUser) return;
    try {
      const { error } = await supabase.from("members").update({ display_name: name }).eq("user_id", authUser.id);
      if (error) throw error;
      await refetchMember();
    } catch {
      enqueueAction("update_name", { userId: authUser.id, name });
      patchCachedMember({ display_name: name });
      await refetchMember();
    }
  }, [authUser, refetchMember]);

  // Removes the last shared location from the server (privacy policy, section 3)
  const stopSharingLocation = useCallback(async () => {
    if (!authUser) return { error: new Error("Not authenticated") };
    const { error } = await supabase
      .from("members")
      .update({ latitude: null, longitude: null, location_updated_at: null })
      .eq("user_id", authUser.id);
    if (error) return { error: error as Error };
    patchCachedMember({ latitude: null, longitude: null, location_updated_at: null });
    await refetchMember();
    return { error: null };
  }, [authUser, refetchMember]);

  // Deletes the account on the server, then wipes everything this app stored on the device
  const deleteAccount = useCallback(async () => {
    if (!authUser) return { error: new Error("Not authenticated") };
    const { error } = await supabase.functions.invoke("delete-account", { method: "POST" });
    if (error) return { error: error as Error };
    try {
      localStorage.clear();
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // storage may be unavailable; the account is already gone
    }
    await supabase.auth.signOut({ scope: "local" });
    window.location.replace("/auth");
    return { error: null };
  }, [authUser]);

  const addDependent = useCallback(async (dep: Omit<Dependent, "id">) => {
    if (!authUser) return { error: new Error("Not authenticated") };
    const { error } = await supabase.from("family_links").insert({
      name: dep.name,
      relation: dep.relation,
      location: dep.location && dep.location !== "No location set" ? dep.location : null,
      email: dep.email || null,
    });
    if (error) return { error: error as Error };
    await fetchFamily();
    return { error: null };
  }, [authUser, fetchFamily]);

  const removeDependent = useCallback(async (id: string) => {
    const { error } = await supabase.from("family_links").delete().eq("id", id);
    if (error) return { error: error as Error };
    await fetchFamily();
    return { error: null };
  }, [fetchFamily]);

  return (
    <LocalUserContext.Provider value={{
      user,
      isSetup: !!user,
      loading: authLoading,
      createKnot,
      joinKnot,
      updateStatus,
      updateName,
      shareLocation,
      leaveKnot,
      deleteKnot,
      stopSharingLocation,
      deleteAccount,
      addDependent,
      removeDependent,
    }}>
      {children}
    </LocalUserContext.Provider>
  );
}

export function useLocalUser() {
  const ctx = useContext(LocalUserContext);
  if (!ctx) throw new Error("useLocalUser must be used within LocalUserProvider");
  return ctx;
}