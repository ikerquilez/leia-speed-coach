import "server-only";
import { createClient } from "@supabase/supabase-js";

// Service-role client. Bypasses row-level security, so use it only after
// checking the caller's role, and only for things RLS cannot do (sending invites).
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
