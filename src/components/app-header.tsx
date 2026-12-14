import Link from "next/link";
import type { Role } from "@/lib/roles";
import { ROLE_LABEL } from "@/lib/roles";
import { BoltIcon, SignOutIcon } from "./icons";
import { DesktopNav, MobileTabBar } from "./nav-links";

export function AppHeader({ athleteName, role }: { athleteName: string; role: Role }) {
  return (
    <>
      <header className="bg-ink pt-[env(safe-area-inset-top)] text-white">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent">
              <BoltIcon className="size-5" />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-display text-lg font-bold tracking-wide uppercase">{athleteName}</span>
              <span className="block text-[11px] text-white/60">Speed Coach · {ROLE_LABEL[role]}</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <DesktopNav role={role} />
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="grid size-10 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
                aria-label="Sign out"
                title="Sign out"
              >
                <SignOutIcon className="size-5" />
              </button>
            </form>
          </div>
        </div>
      </header>
      <MobileTabBar role={role} />
    </>
  );
}
