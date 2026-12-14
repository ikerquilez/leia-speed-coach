"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "verifying" | "error">("idle");
  const [message, setMessage] = useState("");
  const [codeError, setCodeError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: {
        // Invite only: never create an account from the sign-in form.
        shouldCreateUser: false,
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (!error) {
      setStatus("sent");
    } else if (error.status === 429) {
      setStatus("error");
      setMessage(
        "Too many sign-in emails were sent recently. Wait a few minutes, or use the code from an email you already have.",
      );
    } else {
      setStatus("error");
      setMessage("We couldn't send a link to that address. Use the email Iker invited, or ask Iker for an invite.");
    }
  }

  // The code works on any device, unlike the link, which must open in the browser that asked for it.
  async function onVerify(e: React.FormEvent) {
    e.preventDefault();
    setStatus("verifying");
    setCodeError("");
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: code.replace(/\s/g, ""),
      type: "email",
    });
    if (error) {
      setStatus("sent");
      setCodeError("That code didn't work. Use the code from the newest email; each new email replaces the last.");
      return;
    }
    await supabase.rpc("accept_invites");
    router.replace("/");
    router.refresh();
  }

  if (status === "sent" || status === "verifying") {
    return (
      <form onSubmit={onVerify} className="flex flex-col gap-3">
        <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950/40 dark:text-green-200">
          Check your email. Tap the link on this device, or type the code from the email here.
        </p>
        <label className="text-sm font-medium" htmlFor="code">
          Code from the email
        </label>
        <input
          id="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]{6,12}"
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="field mt-0 text-center font-display text-3xl tracking-[0.3em] tabular-nums"
        />
        <button type="submit" disabled={status === "verifying"} className="btn-primary w-full">
          {status === "verifying" ? "Signing in…" : "Sign in with code"}
        </button>
        {codeError ? <p className="text-sm text-red-600">{codeError}</p> : null}
        <button
          type="button"
          onClick={() => {
            setStatus("idle");
            setCode("");
            setCodeError("");
          }}
          className="text-sm text-muted underline-offset-2 hover:underline"
        >
          Use a different email
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <label className="text-sm font-medium" htmlFor="email">
        Email
      </label>
      <input
        id="email"
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="field mt-0"
      />
      <button type="submit" disabled={status === "sending"} className="btn-primary w-full">
        {status === "sending" ? "Sending…" : "Email me a sign-in link"}
      </button>
      {status === "error" ? <p className="text-sm text-red-600">{message}</p> : null}
      {status === "error" && message.startsWith("Too many") ? (
        <button type="button" onClick={() => setStatus("sent")} className="btn-secondary w-full">
          I have a code
        </button>
      ) : null}
    </form>
  );
}
