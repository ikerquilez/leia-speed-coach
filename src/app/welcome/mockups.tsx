// Illustrations of the app for the landing page, built from sample data so no
// real athlete's clips or results are ever shown publicly.

import { CATEGORY_CHIP, CATEGORY_LABEL, type Category } from "@/lib/clips";
import { BoltIcon, ClipsIcon, CoachesIcon, HomeIcon, ProfileIcon, TeamIcon } from "@/components/icons";

function Chip({ c }: { c: Category }) {
  return <span className={`chip ${CATEGORY_CHIP[c]}`}>{CATEGORY_LABEL[c]}</span>;
}

/** A stylised sprint frame used in place of real video. */
export function SprintFrame({ className = "", runner = true }: { className?: string; runner?: boolean }) {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#13283d" />
          <stop offset="1" stopColor="#0b1b2b" />
        </linearGradient>
        <linearGradient id="track" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b8452a" />
          <stop offset="1" stopColor="#8f3320" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill="url(#sky)" />
      <path d="M0 112h320v68H0z" fill="url(#track)" />
      <g stroke="#fff" strokeOpacity=".55" strokeWidth="1.5">
        <path d="M0 126h320M0 146h320M0 170h320" />
      </g>
      <g stroke="#fff" strokeOpacity=".18" strokeWidth="1">
        <path d="M40 112v68M120 112v68M200 112v68M280 112v68" />
      </g>
      {runner ? (
        <g stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="172" cy="46" r="9" fill="#fff" stroke="none" />
          <path d="M166 58 150 96" />
          <path d="M163 64l-18 10-10 -10M165 64l20 4 10 -14" />
          <path d="M150 96l24 10 -4 26M150 96l-14 16 -22 -2" />
        </g>
      ) : null}
    </svg>
  );
}

function PhoneShell({ children, tab = "clips" }: { children: React.ReactNode; tab?: string }) {
  const tabs = [
    { id: "home", label: "Home", Icon: HomeIcon },
    { id: "clips", label: "Clips", Icon: ClipsIcon },
    { id: "profile", label: "Profile", Icon: ProfileIcon },
    { id: "coaches", label: "Coaches", Icon: CoachesIcon },
    { id: "team", label: "Team", Icon: TeamIcon },
  ];
  return (
    <div className="relative mx-auto w-[300px] rounded-[2.6rem] border border-white/15 bg-[#05090f] p-2.5 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)]">
      <div className="overflow-hidden rounded-[2.1rem] bg-[#f4f6f9] text-[#0e1726]">
        <div className="flex items-center gap-2 bg-[#0b1b2b] px-4 pt-7 pb-3 text-white">
          <span className="grid size-7 place-items-center rounded-lg bg-[#ff5a1f]/15 text-[#ff5a1f]">
            <BoltIcon className="size-4" />
          </span>
          <div className="leading-tight">
            <p className="font-display text-sm font-bold uppercase">Your athlete</p>
            <p className="text-[10px] text-white/60">Speed Coach · Parent</p>
          </div>
        </div>
        <div className="h-[440px] overflow-hidden">{children}</div>
        <div className="flex justify-between border-t border-[#dde3ea] bg-white px-3 pt-2 pb-4">
          {tabs.map(({ id, label, Icon }) => (
            <span key={id} className={`flex flex-col items-center gap-0.5 text-[9px] ${tab === id ? "text-[#ff5a1f]" : "text-[#5d6b7e]"}`}>
              <Icon className="size-4" />
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function Stamp({ t }: { t: string }) {
  return <span className="shrink-0 whitespace-nowrap rounded-md bg-[#fff0e9] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#e44812]">▶ {t}</span>;
}

/** Hero phone: a clip with comments pinned to moments in the video. */
export function ClipReviewPhone() {
  return (
    <PhoneShell tab="clips">
      <div className="space-y-2.5 p-3.5">
        <div>
          <p className="font-display text-lg leading-none font-bold uppercase">Tournament game</p>
          <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-[#5d6b7e]">
            <Chip c="game" /> Sideline · Saturday
          </div>
        </div>
        <div className="relative overflow-hidden rounded-xl bg-black">
          <video
            className="block aspect-video w-full object-cover"
            src="/landing/game.mp4"
            poster="/landing/game-poster.jpg"
            autoPlay
            muted
            loop
            playsInline
            aria-label="Game footage of one of Alvin's athletes"
          />
          <span className="absolute top-1.5 left-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[9px] font-semibold text-white">
            ● Real clip
          </span>
        </div>
        <div className="flex gap-1 rounded-lg bg-[#eef1f5] p-1 text-center text-[10px] font-semibold">
          <span className="flex-1 py-1">0.25x</span>
          <span className="flex-1 py-1">0.5x</span>
          <span className="flex-1 rounded-md bg-[#ff5a1f] py-1 text-white">1x</span>
        </div>
        <p className="font-display text-sm font-bold uppercase">Comments 2</p>
        <div className="rounded-xl border border-[#dde3ea] bg-white p-2.5">
          <div className="flex items-center gap-2 text-[10px] font-medium">
            <Stamp t="0:01.40" /> Coach Alvin
          </div>
          <p className="mt-1.5 text-[11px] leading-snug">Great first step to close the space. The acceleration work is paying off.</p>
        </div>
        <div className="rounded-xl border border-[#dde3ea] bg-white p-2.5">
          <div className="flex items-center gap-2 text-[10px] font-medium">
            <Stamp t="0:05.10" /> Coach Alvin
          </div>
          <p className="mt-1.5 text-[11px] leading-snug">Arms cross the midline as you open up. Drive them straight back.</p>
        </div>
      </div>
    </PhoneShell>
  );
}

/** Clip library grouped by category. */
export function ClipLibrary() {
  const clips: { title: string; c: Category; when: string; comments?: number; img?: string }[] = [
    { title: "Flying 10 m", c: "drill", when: "Today", comments: 3 },
    { title: "Glute bridge", c: "physical_therapy", when: "Yesterday" },
    { title: "Wall drill", c: "drill", when: "Mon", comments: 1, img: "/landing/wall-drill.jpg" },
    { title: "Box work", c: "personal_training", when: "Sat", img: "/landing/box-work.jpg" },
    { title: "Saturday game", c: "game", when: "Sat", comments: 2, img: "/landing/game-poster.jpg" },
    { title: "Hip mobility", c: "corrective", when: "Fri" },
  ];
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex flex-wrap gap-1.5">
        {(["drill", "physical_therapy", "corrective", "personal_training", "game"] as Category[]).map((c) => (
          <Chip key={c} c={c} />
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {clips.map((clip) => (
          <div key={clip.title} className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="relative">
              {clip.img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={clip.img} alt="" className="block aspect-video w-full object-cover" />
              ) : (
                <SprintFrame className="block aspect-video w-full" runner={clip.c === "drill"} />
              )}
              {clip.comments ? (
                <span className="absolute top-1.5 right-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                  💬 {clip.comments}
                </span>
              ) : null}
            </div>
            <div className="p-2">
              <p className="truncate text-xs font-semibold">{clip.title}</p>
              <div className="mt-1 flex items-center justify-between gap-1">
                <span className={`chip px-1.5 text-[9px] whitespace-nowrap truncate ${CATEGORY_CHIP[clip.c]}`}>{CATEGORY_LABEL[clip.c]}</span>
                <span className="text-[10px] text-muted">{clip.when}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Bulk upload and the To sort queue. */
export function BulkUpload() {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <p className="font-display text-lg font-bold uppercase">
          To sort <span className="text-accent">12</span>
        </p>
        <span className="text-xs text-muted">From your camera roll</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full w-3/4 rounded-full bg-accent" />
      </div>
      <p className="mt-1.5 text-xs text-muted">Uploading 9 of 12 · keeps going in the background</p>
      <ul className="mt-4 space-y-2.5">
        {[
          { t: "IMG_4821.mov", pick: "drill" as Category },
          { t: "IMG_4822.mov", pick: "corrective" as Category },
          { t: "IMG_4825.jpg", pick: null },
        ].map((row) => (
          <li key={row.t} className="flex items-center gap-3 rounded-xl border border-line p-2">
            <SprintFrame className="h-11 w-16 shrink-0 rounded-lg" runner={row.pick === "drill"} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">{row.t}</p>
              {row.pick ? (
                <span className={`chip mt-1 text-[10px] ${CATEGORY_CHIP[row.pick]}`}>{CATEGORY_LABEL[row.pick]}</span>
              ) : (
                <span className="mt-1 inline-block text-[11px] text-muted">Pick a category…</span>
              )}
            </div>
            <span className="text-lg text-muted">›</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** PT note with a plain-language summary and a restriction the coach sees. */
export function PtNote() {
  return (
    <div className="space-y-3">
      <div className="flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
        <span aria-hidden="true">⚠️</span>
        <div className="text-sm">
          <p className="font-semibold">Current restriction · shared with coach</p>
          <p className="mt-0.5">No max-effort sprints this week; tempo runs only.</p>
        </div>
      </div>
      <div className="card p-4 sm:p-5">
        <p className="eyebrow">PT note · evaluation.pdf</p>
        <p className="mt-2 font-mono text-[11px] leading-relaxed text-muted">
          Pt demonstrates ↓ hip ext ROM bilat, (+) Thomas test L &gt; R, mild anterior pelvic tilt. Recommend hip flexor
          mobility and posterior chain strengthening…
        </p>
        <div className="mt-3 rounded-xl bg-accent-soft p-3">
          <p className="text-xs font-semibold text-accent-strong">✨ In plain English</p>
          <p className="mt-1 text-sm leading-snug">
            The muscles at the front of the hips are tight, a bit more on the left. That tips the pelvis forward. Daily hip
            stretches and glute work should help the stride open up.
          </p>
        </div>
      </div>
    </div>
  );
}

/** Speed tests trending down, plus weekly training load. */
export function SpeedProgress() {
  const pts = [2.18, 2.14, 2.11, 2.07, 2.05, 2.01, 1.98];
  const max = 2.2;
  const min = 1.95;
  const path = pts
    .map((v, i) => `${i === 0 ? "M" : "L"}${(i / (pts.length - 1)) * 280 + 10} ${((v - min) / (max - min)) * 80 + 10}`)
    .join(" ");
  const load = [40, 55, 48, 70, 62, 45, 80];
  return (
    <div className="card p-4 sm:p-5">
      <div className="grid grid-cols-2 gap-3">
        {[
          { d: "10 m", v: "1.98", delta: "−0.20 s" },
          { d: "20 m", v: "3.41", delta: "−0.27 s" },
        ].map((s) => (
          <div key={s.d} className="rounded-xl border-l-4 border-accent bg-surface-2 p-3">
            <p className="text-xs font-medium text-muted uppercase">{s.d}</p>
            <p className="font-display text-4xl leading-none font-bold">
              {s.v}
              <span className="text-lg">s</span>
            </p>
            <p className="mt-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">{s.delta} since start</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs font-semibold text-muted uppercase">10 m sprint · getting faster over 12 weeks</p>
      <svg viewBox="0 0 300 100" className="mt-1 w-full" role="img" aria-label="10 meter times getting faster over 12 weeks">
        <path d="M10 90H290" stroke="currentColor" strokeOpacity=".12" />
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((v, i) => (
          <circle
            key={i}
            cx={(i / (pts.length - 1)) * 280 + 10}
            cy={((v - min) / (max - min)) * 80 + 10}
            r={i === pts.length - 1 ? 5 : 3}
            fill="var(--accent)"
          />
        ))}
      </svg>
      <p className="mt-3 text-xs font-semibold text-muted uppercase">Weekly training load</p>
      <div className="mt-2 flex h-14 items-end gap-1.5">
        {load.map((h, i) => (
          <div
            key={i}
            style={{ height: `${h}%` }}
            className={`flex-1 rounded-t ${h > 75 ? "bg-amber-400" : "bg-ink/80 dark:bg-white/30"}`}
          />
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">
        <span className="font-semibold text-amber-600 dark:text-amber-400">Heads up:</span> load jumped 78% this week. Ease off
        before the weekend game.
      </p>
    </div>
  );
}
