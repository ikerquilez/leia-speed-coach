"use client";

import { useActionState } from "react";
import { inviteMember, type InviteState } from "./actions";
import { ROLE_HELP, ROLE_LABEL, type Role } from "@/lib/roles";

const ROLES: Role[] = ["coach", "pt", "athlete", "admin"];

export function InviteForm({ athleteId }: { athleteId: string }) {
  const [state, action, pending] = useActionState<InviteState, FormData>(inviteMember, null);

  return (
    <form action={action} className="space-y-3 rounded-md border border-neutral-200 p-4 dark:border-neutral-800">
      <input type="hidden" name="athlete_id" value={athleteId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          Email
          <input name="email" type="email" required className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900" />
        </label>
        <label className="text-sm">
          Name
          <input name="display_name" className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900" />
        </label>
      </div>
      <fieldset className="space-y-1 text-sm">
        <legend className="mb-1">Role</legend>
        {ROLES.map((r) => (
          <label key={r} className="flex items-start gap-2">
            <input type="radio" name="role" value={r} defaultChecked={r === "coach"} className="mt-1" />
            <span>
              <strong>{ROLE_LABEL[r]}</strong> <span className="text-neutral-500">{ROLE_HELP[r]}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <button disabled={pending} className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900">
        {pending ? "Sending…" : "Send invite"}
      </button>
      {state ? <p className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>{state.message}</p> : null}
    </form>
  );
}
