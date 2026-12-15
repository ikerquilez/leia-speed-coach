import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BoltIcon } from "@/components/icons";
import { COACHES } from "@/lib/coaches";
import { LANDING_CTA, LANDING_FAQ } from "@/lib/landing";
import { BulkUpload, ClipLibrary, ClipReviewPhone, PtNote, SpeedProgress } from "./mockups";

export const metadata: Metadata = {
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
  title: { absolute: "Speed training with Olympian Alvin Harrison" },
  description:
    "Running mechanics, injury prevention and speed for young athletes, coached by 3× Olympic medalist Alvin Harrison, with every rep reviewed in one private app.",
  robots: { index: true, follow: true },
  openGraph: {
    title: "Run better. Stay healthy. Get faster.",
    description: "Speed training with 3× Olympic medalist Alvin Harrison, with every rep reviewed in a private app.",
    images: ["/coaches/alvin-harrison-running.jpg"],
  },
};

const alvin = COACHES.find((c) => c.slug === "alvin-harrison")!;

function Cta({ className = "" }: { className?: string }) {
  return (
    <a href={LANDING_CTA.href} className={`btn-primary min-h-12 px-6 text-base shadow-lg shadow-accent/30 ${className}`}>
      {LANDING_CTA.label}
      <span aria-hidden="true">→</span>
    </a>
  );
}

function Feature({
  eyebrow,
  title,
  body,
  points,
  visual,
  flip = false,
}: {
  eyebrow: string;
  title: string;
  body: string;
  points: string[];
  visual: React.ReactNode;
  flip?: boolean;
}) {
  return (
    <div className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
      <div className={flip ? "md:order-2" : ""}>
        <p className="eyebrow">{eyebrow}</p>
        <h3 className="mt-2 font-display text-3xl leading-tight font-bold uppercase sm:text-4xl">{title}</h3>
        <p className="mt-3 text-muted">{body}</p>
        <ul className="mt-5 space-y-2.5">
          {points.map((p) => (
            <li key={p} className="flex gap-2.5 text-sm">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent text-[11px] font-bold text-white">
                ✓
              </span>
              {p}
            </li>
          ))}
        </ul>
      </div>
      <div className={`relative ${flip ? "md:order-1" : ""}`}>
        {visual}
        <span className="absolute -top-2.5 right-3 rounded-full bg-ink px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-white/80 uppercase">
          Sample data
        </span>
      </div>
    </div>
  );
}

export default function WelcomePage() {
  return (
    <main className="flex-1 overflow-x-clip">
      {/* ---------- Hero ---------- */}
      <section className="relative bg-ink text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_85%_20%,rgba(255,90,31,0.28),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06] [background:repeating-linear-gradient(180deg,transparent_0_46px,#fff_46px_48px)]"
        />
        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-8">
          <span className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-accent/15 text-accent">
              <BoltIcon className="size-6" />
            </span>
            <span className="font-display text-xl font-bold tracking-wide uppercase">
              Speed <span className="text-accent">Coach</span>
            </span>
          </span>
          <Link href="/login" className="text-sm font-medium text-white/70 hover:text-white">
            Family sign in
          </Link>
        </header>

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pt-12 pb-20 sm:px-8 md:grid-cols-[1.15fr_1fr] md:pt-20 md:pb-28">
          <div>
            <p className="eyebrow">Running mechanics · Injury prevention · Speed</p>
            <h1 className="mt-3 font-display text-[2.75rem] leading-[0.95] font-bold tracking-tight uppercase sm:text-6xl lg:text-7xl">
              Faster on the field.
              <br />
              <span className="text-accent">Healthy all season.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-white/75">
              Three-time Olympic medalist <strong className="text-white">Alvin Harrison</strong> teaches young athletes to run
              the right way: mechanics that help prevent injuries, help them come back strong after one, and make them faster.
              So they can enjoy their sport for life.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Cta />
              <a href="#how" className="btn min-h-12 border border-white/20 px-5 text-base text-white hover:bg-white/10">
                See how it works
              </a>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6">
              {[
                ["3×", "Olympic medalist"],
                ["44.09", "400 m best (s)"],
                ["100%", "Private & invite-only"],
              ].map(([n, l]) => (
                <div key={l}>
                  <dt className="font-display text-3xl font-bold text-accent">{n}</dt>
                  <dd className="text-xs text-white/60">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative">
            <ClipReviewPhone />
            <div className="absolute top-[52%] -left-2 hidden rotate-[-4deg] rounded-xl bg-white px-3 py-2 text-xs font-semibold text-ink shadow-xl sm:block md:-left-6">
              💬 Coach commented at 0:01.40
            </div>
            <div className="absolute right-0 bottom-20 hidden rotate-[3deg] rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-white shadow-xl sm:block md:-right-4">
              10 m: −0.20 s ⚡
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Pillars ---------- */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="max-w-2xl">
          <p className="eyebrow">More than speed training</p>
          <h2 className="mt-2 font-display text-4xl leading-tight font-bold uppercase sm:text-5xl">
            How they run decides how long they play.
          </h2>
        </div>
        <p className="mt-4 max-w-2xl text-lg text-muted">
          Poor running mechanics put extra stress on growing knees, hips, shins and backs, season after season. Fixing how a
          young athlete moves is the foundation. Speed comes with it.
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: "🛡️",
              t: "Prevent injuries",
              b: "Clean running mechanics, posture and strength work take stress off joints and muscles before it turns into pain.",
            },
            {
              icon: "🩹",
              t: "Recover the right way",
              b: "Coming back from an injury? Alvin works with your physical therapist and follows their limits, so training never fights recovery.",
            },
            {
              icon: "⚡",
              t: "Get faster",
              b: "Acceleration and top-speed work from someone who ran with the best in the world. Efficient movement is fast movement.",
            },
            {
              icon: "♾️",
              t: "Sport for life",
              b: "Good habits that carry through growth spurts and every season after, so they keep playing the game they love.",
            },
          ].map((p) => (
            <div key={p.t} className="card p-6">
              <span className="grid size-11 place-items-center rounded-xl bg-accent-soft text-xl">{p.icon}</span>
              <h3 className="mt-4 font-display text-2xl font-bold uppercase">{p.t}</h3>
              <p className="mt-2 text-sm text-muted">{p.b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Coach ---------- */}
      <section className="bg-surface">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 sm:px-8 md:grid-cols-[1fr_1.3fr]">
          <div className="relative mx-auto w-full max-w-sm">
            {alvin.actionPhoto ? (
              <Image
                src={alvin.actionPhoto}
                alt="Alvin Harrison sprinting"
                width={437}
                height={395}
                className="w-full rounded-3xl object-cover shadow-2xl"
              />
            ) : null}
            {alvin.photo ? (
              <Image
                src={alvin.photo}
                alt="Alvin Harrison"
                width={96}
                height={96}
                className="absolute -bottom-6 -left-4 size-24 rounded-full border-4 border-surface object-cover shadow-lg"
              />
            ) : null}
          </div>
          <div>
            <p className="eyebrow">Your coach</p>
            <h2 className="mt-2 font-display text-4xl font-bold uppercase sm:text-5xl">{alvin.name}</h2>
            <p className="mt-1 font-medium text-muted">{alvin.organization}</p>
            <p className="mt-5 leading-relaxed">{alvin.bio?.split("\n\n")[0]}</p>
            <p className="mt-3 leading-relaxed text-muted">{alvin.bio?.split("\n\n")[1]}</p>
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {alvin.credentials.map((c) => (
                <li key={c} className="flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2 text-sm font-medium">
                  <span aria-hidden="true">{c.startsWith("Olympic gold") ? "🥇" : c.startsWith("Olympic silver") ? "🥈" : "⏱️"}</span>
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- Real sessions ---------- */}
      <section className="bg-surface pb-20">
        <div className="mx-auto grid max-w-6xl gap-4 px-5 sm:px-8 md:grid-cols-[1.6fr_1fr]">
          <figure className="relative overflow-hidden rounded-3xl">
            <Image
              src="/landing/wall-drill.jpg"
              alt="Alvin coaching an athlete through a wall drill between mini hurdles"
              width={1182}
              height={665}
              className="h-full w-full object-cover"
            />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 p-5 pt-12 text-white">
              <p className="eyebrow">In session</p>
              <p className="mt-1 font-display text-2xl font-bold uppercase">Wall drills: building the acceleration angle</p>
            </figcaption>
          </figure>
          <figure className="relative overflow-hidden rounded-3xl">
            <Image
              src="/landing/box-work.jpg"
              alt="Alvin working one-on-one with an athlete at the plyo boxes"
              width={720}
              height={900}
              className="h-full max-h-[420px] w-full object-cover md:max-h-none"
            />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 p-5 pt-12 text-white">
              <p className="eyebrow">In session</p>
              <p className="mt-1 font-display text-2xl font-bold uppercase">One-on-one, every rep</p>
            </figcaption>
          </figure>
          <figure className="relative overflow-hidden rounded-3xl bg-black md:col-span-2">
            <video
              className="block aspect-video w-full object-cover md:aspect-[21/9]"
              src="/landing/strength.mp4"
              poster="/landing/strength-poster.jpg"
              autoPlay
              muted
              loop
              playsInline
              aria-label="An athlete doing strength work on a bench while Alvin watches"
            />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 p-5 pt-12 text-white">
              <p className="eyebrow">In session</p>
              <p className="mt-1 font-display text-2xl font-bold uppercase">Strength that protects them at top speed</p>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ---------- Long game ---------- */}
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <p className="eyebrow">The long game</p>
          <h2 className="mt-2 max-w-3xl font-display text-4xl leading-tight font-bold uppercase sm:text-5xl">
            Before an injury, after an injury, and for years to come
          </h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              {
                k: "Before",
                t: "Prevention",
                pts: [
                  "Video check of how they run, start and change direction",
                  "Corrective and posture work for weak links",
                  "Strength for hips, hamstrings and core",
                  "Training load tracked so it never ramps up too fast",
                ],
              },
              {
                k: "After",
                t: "Return to play",
                pts: [
                  "Coach and physical therapist on the same page",
                  "PT restrictions shown to the coach right away",
                  "Speed rebuilt step by step, not all at once",
                  "Daily check-ins flag soreness early",
                ],
              },
              {
                k: "For life",
                t: "Mechanics that last",
                pts: [
                  "Running form that holds up as they grow",
                  "Habits they take into every sport",
                  "Progress you can see on video, month after month",
                  "Confidence to play hard without fear of getting hurt",
                ],
              },
            ].map((c) => (
              <div key={c.k} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                <p className="font-display text-sm font-bold tracking-[0.14em] text-accent uppercase">{c.k}</p>
                <h3 className="mt-1 font-display text-3xl font-bold uppercase">{c.t}</h3>
                <ul className="mt-4 space-y-2.5 text-sm text-white/75">
                  {c.pts.map((p) => (
                    <li key={p} className="flex gap-2.5">
                      <span className="text-accent">●</span>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section id="features" className="mx-auto max-w-6xl space-y-24 px-5 py-24 sm:px-8">
        <div className="max-w-2xl">
          <p className="eyebrow">Inside the app</p>
          <h2 className="mt-2 font-display text-4xl leading-tight font-bold uppercase sm:text-5xl">
            Their mechanics, recovery and progress, in your pocket
          </h2>
        </div>
        <Feature
          eyebrow="Clip logging"
          title="Every rep, organized"
          body="Film drills, PT exercises and games on your phone. Each clip is tagged so you can find any session in seconds and see how a movement changes over the weeks."
          points={[
            "Categories for drills, physical therapy, corrective work, training and games",
            "Slow motion and frame-by-frame playback",
            "Compare two clips side by side to see the change",
          ]}
          visual={<ClipLibrary />}
        />
        <Feature
          flip
          eyebrow="Coach review"
          title="Feedback pinned to the exact moment"
          body="Alvin watches the clips you share and drops comments right on the frame that matters. Tap a comment and the video jumps to it."
          points={[
            "You choose which clips the coach sees",
            "Comments tied to timestamps, not vague notes",
            "Works for parents, athletes and coaches alike",
          ]}
          visual={
            <div className="card space-y-3 p-5">
              {[
                ["0:00.80", "Stay low out of the start. Let the angle do the work."],
                ["0:01.40", "Great shin angle on the first two steps. Keep the push long."],
                ["0:03.20", "Arms crossing the midline. Drive them straight back."],
              ].map(([t, c]) => (
                <div key={t} className="flex gap-3 rounded-xl border border-line p-3">
                  <span className="h-fit shrink-0 rounded-md whitespace-nowrap bg-accent-soft px-2 py-1 font-mono text-xs font-bold text-accent-strong">▶ {t}</span>
                  <div className="text-sm">
                    <p className="font-semibold">Coach Alvin</p>
                    <p className="mt-0.5 text-muted">{c}</p>
                  </div>
                </div>
              ))}
            </div>
          }
        />
        <Feature
          eyebrow="Bulk upload"
          title="Dump the camera roll. Sort later."
          body="Pick a whole batch of videos and photos after practice. They upload in the background and wait in a To sort queue until you have a minute."
          points={["Upload many clips and photos at once", "Big phone videos handled for you", "Sort and name them whenever it suits you"]}
          visual={<BulkUpload />}
        />
        <Feature
          flip
          eyebrow="Physical therapy"
          title="Recovery and training, finally on the same page"
          body="Invite your athlete's physical therapist. Their notes and reports live next to the training, and any restriction they set shows up for the coach right away, so a comeback stays on track and old injuries don't flare up again."
          points={[
            "Upload PT reports as PDFs",
            "AI turns medical jargon into plain English for parents",
            "Restrictions shared with the coach; private notes stay private",
          ]}
          visual={<PtNote />}
        />
        <Feature
          eyebrow="Progress"
          title="Proof they're getting faster"
          body="Log 10 m and 20 m sprint tests and quick daily check-ins. Watch times drop, and get a heads up when training load spikes, which is when injuries tend to happen."
          points={["Sprint test history and personal bests", "Daily check-ins for soreness, sleep and fatigue", "Weekly load alerts before it's too much"]}
          visual={<SpeedProgress />}
        />
      </section>

      {/* ---------- How it works ---------- */}
      <section id="how" className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-2 font-display text-4xl font-bold uppercase sm:text-5xl">Three steps to a healthier, faster athlete</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              ["Meet Alvin", "Start with an assessment. Alvin looks at how your athlete runs and moves, hears about any past injuries, and sets the plan."],
              ["Train & film", "Work the plan in sessions and at home. Film the key reps on your phone."],
              ["Review & track", "Get coach feedback on the clips, keep the PT in the loop and watch the times drop."],
            ].map(([t, b], i) => (
              <li key={t} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                <span className="font-display text-5xl font-bold text-accent">0{i + 1}</span>
                <h3 className="mt-3 font-display text-2xl font-bold uppercase">{t}</h3>
                <p className="mt-2 text-sm text-white/70">{b}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Roles + privacy ---------- */}
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 md:grid-cols-2">
        <div>
          <p className="eyebrow">One team</p>
          <h2 className="mt-2 font-display text-4xl font-bold uppercase">Everyone sees what they need</h2>
          <div className="mt-6 space-y-3">
            {[
              ["Parents", "See everything, upload clips, invite the team and decide what gets shared."],
              ["Coach", "Reviews shared clips, leaves timestamped feedback and follows any PT restriction."],
              ["Physical therapist", "Adds findings, goals and reports, and flags what to hold back on."],
            ].map(([r, d]) => (
              <div key={r} className="card flex gap-4">
                <span className="w-28 shrink-0 font-display text-lg leading-tight font-bold text-accent uppercase">{r}</span>
                <p className="text-sm text-muted">{d}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-3xl bg-ink p-8 text-white">
          <span className="text-3xl" aria-hidden="true">🔒</span>
          <h2 className="mt-3 font-display text-3xl font-bold uppercase">Private by design</h2>
          <p className="mt-2 text-white/70">These are kids. We built it that way.</p>
          <ul className="mt-6 space-y-3 text-sm">
            {[
              "Invite-only. No public profiles, no feeds, no strangers.",
              "Videos are stored privately and only open for signed-in team members.",
              "Parents control which clips the coach can see.",
              "Private PT notes are never shown to the coach.",
            ].map((t) => (
              <li key={t} className="flex gap-2.5">
                <span className="text-accent">●</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="mx-auto max-w-3xl px-5 pb-20 sm:px-8">
        <h2 className="font-display text-4xl font-bold uppercase">Questions parents ask</h2>
        <div className="mt-6 divide-y divide-line rounded-2xl border border-line bg-surface">
          {LANDING_FAQ.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                {f.q}
                <span className="text-xl text-accent transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ---------- Final CTA ---------- */}
      <section className="relative overflow-hidden bg-accent text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-10 [background:repeating-linear-gradient(115deg,transparent_0_38px,#fff_38px_42px)]"
        />
        <div className="relative mx-auto max-w-4xl px-5 py-20 text-center sm:px-8">
          <h2 className="font-display text-5xl leading-none font-bold uppercase sm:text-6xl">Ready to run better?</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-white/90">{LANDING_CTA.note}</p>
          <a
            href={LANDING_CTA.href}
            className="btn mt-8 min-h-12 bg-white px-8 text-base text-accent-strong shadow-xl hover:bg-white/90"
          >
            {LANDING_CTA.label} <span aria-hidden="true">→</span>
          </a>
        </div>
      </section>

      <footer className="bg-ink px-5 py-8 text-center text-xs text-white/50">
        <p>
          Speed Coach · Training with Alvin Harrison, {alvin.organization?.replace("Head coach, ", "")}
        </p>
        <p className="mt-1">Photos and videos shared with the athlete&apos;s family&apos;s permission. Other app data shown is sample data.</p>
        <p className="mt-1">Coaching is not medical care. Check with your doctor or physical therapist before returning from an injury.</p>
      </footer>
    </main>
  );
}
