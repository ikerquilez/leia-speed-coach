"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Role } from "@/lib/roles";

const ROLES: Role[] = ["admin", "athlete", "pt", "coach"];

export type InviteState = { ok: boolean; message: string } | null;

export async function inviteMember(_prev: InviteState, form: FormData): Promise<InviteState> {
  const athleteId = String(form.get("athlete_id") ?? "");
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const displayName = String(form.get("display_name") ?? "").trim() || null;
  const role = String(form.get("role") ?? "") as Role;

  if (!email.includes("@") || !ROLES.includes(role)) {
    return { ok: false, message: "Enter an email and pick a role." };
  }

  // Row-level security only lets an admin of this athlete insert an invite,
  // so this insert doubles as the permission check.
  const supabase = await createClient();
  const { error } = await supabase
    .from("invites")
    .upsert({ athlete_id: athleteId, email, role, display_name: displayName, accepted_at: null }, {
      onConflict: "athlete_id,email",
    });
  if (error) return { ok: false, message: "Only an admin can invite people." };

  // Send the invite email. If the person already has an account, they just sign in.
  const admin = createAdminClient();
  const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
    data: { display_name: displayName },
  });
  revalidatePath("/team");

  if (inviteError && !/already/i.test(inviteError.message)) {
    return { ok: false, message: `Invite saved, but the email failed: ${inviteError.message}` };
  }
  return {
    ok: true,
    message: inviteError
      ? `${email} already has an account. They'll get access next time they sign in.`
      : `Invite sent to ${email}.`,
  };
}

export async function revokeInvite(form: FormData) {
  const supabase = await createClient();
  await supabase.from("invites").delete().eq("id", String(form.get("id")));
  revalidatePath("/team");
}

export async function removeMember(form: FormData) {
  const supabase = await createClient();
  await supabase
    .from("memberships")
    .delete()
    .eq("athlete_id", String(form.get("athlete_id")))
    .eq("user_id", String(form.get("user_id")));
  revalidatePath("/team");
}
