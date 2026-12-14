"use client";

import { useState } from "react";

export function ShareButtons({ title, text }: { title: string; text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // Phones open the share sheet (Messages, Mail, WhatsApp); elsewhere the text is copied.
  async function share() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    await copy();
  }

  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <button type="button" className="btn-primary" onClick={share}>
        {copied ? "Copied ✓" : "Share"}
      </button>
      <button type="button" className="btn-secondary" onClick={copy}>
        Copy as text
      </button>
      <button type="button" className="btn-secondary" onClick={() => window.print()}>
        Print / PDF
      </button>
    </div>
  );
}
