import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { renderCreditCost } from "./render-security";

export type Profile = {
  id: string;
  displayName: string | null;
  credits: number;
  createdAt: string;
};

/** Reads the signed-in user's profile, creating it with the free credit grant on first visit. */
export async function ensureProfile(userId: string): Promise<Profile> {
  const existing = await supabase
    .from("profiles")
    .select("id, display_name, credits, created_at")
    .eq("id", userId)
    .maybeSingle();
  if (existing.error) throw existing.error;

  let row = existing.data;
  if (!row) {
    const created = await supabase
      .from("profiles")
      .insert({ id: userId })
      .select("id, display_name, credits, created_at")
      .single();
    if (created.error) throw created.error;
    row = created.data;
  }

  return {
    id: row.id,
    displayName: row.display_name,
    credits: row.credits,
    createdAt: row.created_at,
  };
}

export async function updateDisplayName(userId: string, displayName: string): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: displayName })
    .eq("id", userId);
  if (error) throw error;
}

/** Atomically spends credits server-side. Throws when the balance is too low. */
export async function consumeCredits(amount: number): Promise<number> {
  const { data, error } = await supabase.rpc("consume_credits", { _amount: amount });
  if (error) {
    if (error.message.includes("INSUFFICIENT_CREDITS")) {
      throw new Error("Not enough credits to render this animation.");
    }
    throw new Error("Could not reserve credits. Please try again.");
  }
  return data as number;
}

/** Gives back credits reserved for a render that never produced a clip. */
export async function refundCredits(amount: number): Promise<void> {
  if (!amount) return;
  const { error } = await supabase.rpc("refund_credits", { _amount: amount });
  if (error) throw error;
}

export const FREE_CREDITS = 100;

/** Credit price of a render: 10 per 4 seconds, doubled at 1080p. */
export function creditCost(seconds: string, resolution: string): number {
  return renderCreditCost(seconds, resolution);
}

export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ["profile", userId],
    enabled: Boolean(userId),
    queryFn: () => {
      if (!userId) throw new Error("Sign in to view your profile.");
      return ensureProfile(userId);
    },
    staleTime: 30_000,
  });
}

export function useInvalidateProfile() {
  const queryClient = useQueryClient();
  return (userId: string | undefined) =>
    queryClient.invalidateQueries({ queryKey: ["profile", userId] });
}
