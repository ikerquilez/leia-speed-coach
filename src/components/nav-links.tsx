"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/lib/roles";
import { ClipsIcon, CoachesIcon, HomeIcon, LogIcon, ProfileIcon, TeamIcon } from "./icons";

function items(role: Role) {
  return [
    { href: "/", label: "Home", Icon: HomeIcon },
    { href: "/clips", label: role === "coach" ? "Review" : "Clips", Icon: ClipsIcon },
    { href: "/log", label: role === "coach" ? "Training" : "Log", Icon: LogIcon },
    { href: "/profile", label: "Profile", Icon: ProfileIcon },
    { href: "/coaches", label: "Coaches", Icon: CoachesIcon },
    ...(role === "admin" ? [{ href: "/team", label: "Team", Icon: TeamIcon }] : []),
  ];
}

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
}

/** Inline nav for tablets and desktop. */
export function DesktopNav({ role }: { role: Role }) {
  const path = usePathname();
  return (
    <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
      {items(role).map(({ href, label }) => {
        const active = isActive(path, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              active ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/8 hover:text-white"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Thumb-reach tab bar for phones. */
export function MobileTabBar({ role }: { role: Role }) {
  const path = usePathname();
  return (
    <nav
      data-tabbar
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-md">
        {items(role).map(({ href, label, Icon }) => {
          const active = isActive(path, href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  active ? "text-accent" : "text-muted"
                }`}
              >
                <Icon className="size-6" strokeWidth={active ? 2.2 : 1.8} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
