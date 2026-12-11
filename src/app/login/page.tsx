import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

async function LoginContent({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Leia Speed Coach</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Invite only. Enter the email you were invited with and we&apos;ll send a sign-in link.
        </p>
      </div>
      {error ? (
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          That sign-in link didn&apos;t work. It may have expired; request a new one.
        </p>
      ) : null}
      <LoginForm />
    </main>
  );
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-neutral-500">Loading…</p>}>
      <LoginContent {...props} />
    </Suspense>
  );
}
