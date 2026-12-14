import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { getCurrentMembership } from "@/lib/team";
import { ROLE_LABEL, type Role } from "@/lib/roles";
import { InviteForm } from "./invite-form";
import { removeMember, revokeInvite } from "./actions";

export const metadata = { title: "Team" };

async function TeamContent() {
  const { supabase, userId, membership } = await getCurrentMembership();
  if (!membership || membership.role !== "admin") redirect("/");

  const athleteId = membership.athlete.id;
  const [{ data: members }, { data: invites }] = await Promise.all([
    supabase.from("memberships").select("user_id, role, display_name").eq("athlete_id", athleteId),
    supabase
      .from("invites")
      .select("id, email, role, display_name")
      .eq("athlete_id", athleteId)
      .is("accepted_at", null),
  ]);

  return (
    <>
      <AppHeader athleteName={membership.athlete.name} role="admin" />
      <main className="page space-y-8">
        <div>
          <p className="eyebrow">Admin</p>
          <h1 className="page-title">Team</h1>
        </div>

        <section>
          <h2 className="section-title mb-3">People with access</h2>
          <ul className="card divide-y divide-line py-0">
            {(members ?? []).map((m) => (
              <li key={m.user_id} className="flex min-h-14 items-center justify-between gap-3 py-2 text-sm">
                <span>
                  {m.display_name ?? "Unnamed"} <span className="text-muted">· {ROLE_LABEL[m.role as Role]}</span>
                </span>
                {m.user_id !== userId ? (
                  <form action={removeMember}>
                    <input type="hidden" name="athlete_id" value={athleteId} />
                    <input type="hidden" name="user_id" value={m.user_id} />
                    <button className="link-danger">Remove access</button>
                  </form>
                ) : (
                  <span className="text-muted">You</span>
                )}
              </li>
            ))}
          </ul>
        </section>

        {invites && invites.length > 0 ? (
          <section>
            <h2 className="section-title mb-3">Pending invites</h2>
            <ul className="card divide-y divide-line py-0">
              {invites.map((i) => (
                <li key={i.id} className="flex min-h-14 items-center justify-between gap-3 py-2 text-sm">
                  <span>
                    {i.display_name ?? i.email} <span className="text-muted">· {ROLE_LABEL[i.role as Role]}</span>
                  </span>
                  <form action={revokeInvite}>
                    <input type="hidden" name="id" value={i.id} />
                    <button className="link-danger">Cancel</button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section>
          <h2 className="section-title mb-3">Invite someone</h2>
          <InviteForm athleteId={athleteId} />
        </section>
      </main>
    </>
  );
}

export default function TeamPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <TeamContent />
    </Suspense>
  );
}
