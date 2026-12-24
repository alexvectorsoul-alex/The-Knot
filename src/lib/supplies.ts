import type { Enums } from "@/integrations/supabase/types";

export type SupplyCategory = Enums<"supply_category">;

export const categoryColors: Record<string, string> = {
  Water: "border-blue-500/40 border-2 text-blue-400 font-semibold bg-secondary",
  Food: "border-amber-500/40 border-2 text-amber-400 font-semibold bg-secondary",
  Medicine: "border-red-500/20 border-2 text-red-400 font-semibold bg-secondary",
  Energy: "border-yellow-500/20 border-2 text-yellow-400 font-semibold bg-secondary",
  Tools: "border-primary/20 border-2 text-primary font-semibold bg-secondary",
  Communications: "border-purple-500/20 border-2 text-purple-400 font-semibold bg-secondary",
  Other: "border-zinc-400/30 border-2 text-zinc-300 font-semibold bg-secondary",
};

/** Short labels for the filter chips and badges. */
export const categoryLabels: Record<string, string> = {
  Communications: "Comms",
};

/** Who has a supply: the chosen holder, or the person who added it. */
export function supplyHolderId(s: { user_id: string; holder_id?: string | null }) {
  return s.holder_id ?? s.user_id;
}