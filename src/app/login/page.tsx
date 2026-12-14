import { Suspense } from "react";
import { LoginForm } from "./login-form";
import { BoltIcon } from "@/components/icons";

export const metadata = { title: "Sign in" };

async function LoginContent({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  return (
    <main className="flex flex-1 flex-col bg-ink text-white">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 p-6 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <div>
        <span className="grid size-14 place-items-center rounded-2xl bg-accent/15 text-accent">
          <BoltIcon className="size-9" />
        </span>
        <h1 className="mt-5 font-display text-4xl leading-none font-bold tracking-tight uppercase">
          Leia <span className="text-accent">Speed</span> Coach
        </h1>
        <p className="mt-3 text-sm text-white/70">
          Invite only. Enter the email you were invited with and we&apos;ll send a sign-in link.
        </p>
      </div>
      {error ? (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">
          That sign-in link didn&apos;t work. Links only work once, only the newest email&apos;s link works, and it has to open in the same browser where you asked for it. Request a new one below and type the code from the email instead.
        </p>
      ) : null}
      <div className="rounded-2xl bg-surface p-5 text-foreground">
        <LoginForm />
      </div>
      </div>
    </main>
  );
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <LoginContent {...props} />
    </Suspense>
  );
}
