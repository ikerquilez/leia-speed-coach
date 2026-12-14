import "server-only";
import Anthropic from "@anthropic-ai/sdk";

// Plain-language summaries of PDFs attached to findings (PT evaluations,
// imaging reports...). Runs on the server only; the key never reaches the browser.

export const SUMMARY_MODEL = "claude-opus-5-5";
// The API takes PDFs up to 32 MB per request; base64 adds a third.
export const SUMMARY_MAX_BYTES = 22 * 1024 * 1024;

const SYSTEM = `You summarize medical and physical therapy documents for the parent of a young athlete.
The parent is not a clinician. Write so they can understand the document without opening it.

Write in plain, warm, everyday English. Explain any medical term in a few words the first time you use it.
Use this shape, in Markdown-free plain text:

One or two sentences: what this document is (type, who wrote it, date if shown) and the main takeaway.

Key findings:
- 3 to 6 short bullets, most important first. Include the numbers that matter (range of motion, strength scores, pain levels) with what they mean.

What it means for training:
- 1 to 4 bullets: restrictions, recommended exercises, what to watch for, and any follow-up or re-check date.

Rules:
- Only report what the document says. Do not add diagnoses, advice or reassurance that is not in it.
- If something is unclear or illegible, say so briefly.
- Keep it under 200 words.
- If the document is not medical or training related, describe in one or two sentences what it is instead.`;

export type SummaryResult = { ok: true; text: string } | { ok: false; error: string };

export async function summarizePdf(pdf: ArrayBuffer, fileName: string): Promise<SummaryResult> {
  if (!process.env.ANTHROPIC_API_KEY) return { ok: false, error: "Summaries aren't set up yet (no API key)." };
  const client = new Anthropic();
  try {
    const message = await client.beta.messages
      .stream({
        model: SUMMARY_MODEL,
        max_tokens: 8000,
        // If a safety check declines (rare for medical text), let the API retry on its default fallback model.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "medium" },
        system: SYSTEM,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "document",
                title: fileName,
                source: { type: "base64", media_type: "application/pdf", data: Buffer.from(pdf).toString("base64") },
              },
              { type: "text", text: "Summarize this document for the parent." },
            ],
          },
        ],
      })
      .finalMessage();

    if (message.stop_reason === "refusal") return { ok: false, error: "Claude declined to summarize this file." };
    const text = message.content
      .flatMap((b) => (b.type === "text" ? [b.text] : []))
      .join("")
      .trim();
    if (!text) return { ok: false, error: "The summary came back empty." };
    return { ok: true, text };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) return { ok: false, error: "The Claude API key was rejected." };
    if (err instanceof Anthropic.RateLimitError) return { ok: false, error: "Claude is busy right now. Try again in a minute." };
    if (err instanceof Anthropic.BadRequestError) return { ok: false, error: "Claude couldn't read this PDF (it may be too large or protected)." };
    if (err instanceof Anthropic.APIError) return { ok: false, error: `Claude API error (${err.status ?? "network"}).` };
    return { ok: false, error: "Something went wrong while summarizing." };
  }
}
