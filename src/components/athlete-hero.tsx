import type { ReactNode } from "react";
import { AthleteAvatar } from "./athlete-avatar";
import { PitchLines, SoccerBall } from "./soccer";

/**
 * Navy "pitch" banner with the athlete's photo, sport and the team's mission.
 * Used on Home and Profile.
 */
export function AthleteHero({
  name,
  photoUrl,
  sport,
  position,
  age,
  eyebrow,
  action,
  compact = false,
}: {
  name: string;
  photoUrl: string | null;
  sport: string | null;
  position: string | null;
  age: string | null;
  eyebrow: string;
  action?: ReactNode;
  /** Home: photo beside the name, no pillars. */
  compact?: boolean;
}) {
  const first = name.split(" ")[0];
  const chips = [sport, position, age].filter(Boolean) as string[];
  return (
    <section className="relative overflow-hidden rounded-3xl bg-ink text-white shadow-lg">
      <PitchLines className="pointer-events-none absolute inset-0 h-full w-full text-white/[0.07]" />
      <div className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-accent/25 blur-3xl" />
      <div
        className={`relative flex items-center gap-4 sm:gap-6 ${compact ? "p-5" : "flex-col p-6 text-center sm:flex-row sm:text-left"}`}
      >
        <AthleteAvatar url={photoUrl} name={name} className={compact ? "size-20 sm:size-24" : "size-28 sm:size-32"} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-[0.14em] text-accent uppercase">{eyebrow}</p>
          <h1
            className={`font-display leading-none font-bold tracking-tight uppercase ${compact ? "text-3xl sm:text-4xl" : "text-4xl sm:text-5xl"}`}
          >{name}</h1>
          {chips.length ? (
            <ul className={`mt-2 flex flex-wrap gap-1.5 ${compact ? "" : "justify-center sm:justify-start"}`}>
              {chips.map((c, i) => (
                <li key={c} className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold">
                  {i === 0 && sport ? <SoccerBall className="size-3.5" /> : null}
                  {c}
                </li>
              ))}
            </ul>
          ) : null}
          {action ? <div className="mt-3">{action}</div> : null}
        </div>
      </div>
      <div className="relative border-t border-white/10 bg-white/[0.04] px-6 py-4">
        <p className="text-sm leading-relaxed text-white/85">
          <strong className="text-white">Our goal:</strong> keep {first} strong, healthy and fast, so she can keep
          playing the game she loves and stay injury-free for years to come.
        </p>
        {compact ? null : (
        <ul className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px] font-semibold tracking-wide uppercase">
          <li className="rounded-xl bg-white/[0.06] px-2 py-2">
            <span className="block font-display text-lg leading-none text-accent">Strong</span>
            Build strength
          </li>
          <li className="rounded-xl bg-white/[0.06] px-2 py-2">
            <span className="block font-display text-lg leading-none text-accent">Healthy</span>
            Prevent injury
          </li>
          <li className="rounded-xl bg-white/[0.06] px-2 py-2">
            <span className="block font-display text-lg leading-none text-accent">Fast</span>
            Gain speed
          </li>
        </ul>
        )}
      </div>
    </section>
  );
}
