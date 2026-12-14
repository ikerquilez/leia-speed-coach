"use client";

import { useActionState } from "react";
import { inviteMember, type InviteState } from "./actions";
import { ROLE_HELP, ROLE_LABEL, type Role } from "@/lib/roles";

const ROLES: Role[] = ["coach", "pt", "athlete", "admin"];

export function InviteForm({ athleteId }: { athleteId: string }) {
  const [state, action, pending] = useActionState<InviteState, FormData>(inviteMember, null);

  return (
    <form action={action} className="space-y-3 card">
      <input type="hidden" name="athlete_id" value={athleteId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="label">
          Email
          <input name="email" type="email" required className="field" />
        </label>
        <label className="label">
          Name
          <input name="display_name" className="field" />
        </label>
      </div>
      <fieldset className="space-y-1 text-sm">
        <legend className="mb-1">Role</legend>
        {ROLES.map((r) => (
          <label key={r} className="flex items-start gap-2">
            <input type="radio" name="role" value={r} defaultChecked={r === "coach"} className="mt-1" />
            <span>
              <strong>{ROLE_LABEL[r]}</strong> <span className="text-muted">{ROLE_HELP[r]}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <button disabled={pending} className="btn-primary">
        {pending ? "Sending…" : "Send invite"}
      </button>
      {state ? <p className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>{state.message}</p> : null}
    </form>
  );
}
