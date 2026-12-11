import Link from "next/link";
import type { Role } from "@/lib/roles";
import { ROLE_LABEL } from "@/lib/roles";

export function AppHeader({ athleteName, role }: { athleteName: string; role: Role }) {
  return (
    <header className="border-b border-neutral-200 dark:border-neutral-800">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 p-4">
        <Link href="/" className="font-semibold">
          {athleteName}
        </Link>
        <nav className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-sm">
          <Link href="/profile">Profile</Link>
          <Link href="/clips">{role === "coach" ? "Review" : "Clips"}</Link>
          {role === "admin" ? <Link href="/team">Team</Link> : null}
          <span className="text-neutral-500">{ROLE_LABEL[role]}</span>
          <form action="/auth/signout" method="post">
            <button type="submit" className="text-neutral-500 underline">
              Sign out
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
