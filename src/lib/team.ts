import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/roles";

export type Membership = {
  athlete_id: string;
  role: Role;
  athlete: { id: string; name: string; sport: string | null; primary_event: string | null; goals: string | null };
};

// v1 has one athlete. Returns the signed-in user's membership, or null if they
// have no invite yet.
export async function getCurrentMembership() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return { supabase, userId: null, membership: null };

  const { data } = await supabase
    .from("memberships")
    .select("athlete_id, role, athlete:athletes(id, name, sport, primary_event, goals)")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();

  return { supabase, userId, membership: (data as unknown as Membership) ?? null };
}
