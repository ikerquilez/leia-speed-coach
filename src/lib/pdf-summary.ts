import "server-only";
import Anthropic from "@anthropic-ai/sdk";

// Plain-language summaries of PT and medical material: PDFs attached to
// findings, and the PT's written notes. Runs on the server only; the API key
// never reaches the browser.

export const SUMMARY_MODEL = "claude-opus-5-5";
// The API takes PDFs up to 32 MB per request; base64 adds a third.
export const SUMMARY_MAX_BYTES = 22 * 1024 * 1024;

const AUDIENCE = `You translate physical therapy and medical writing about a young soccer player into plain language.
Your readers are her parent and her personal trainer / speed coach. They are smart but not clinicians:
they do not know anatomy terms, PT abbreviations or test names, and they need to know what to do with the information.

How to write:
- Plain, warm, everyday English. Short sentences. No Markdown symbols other than "- " for bullets.
- Never leave jargon unexplained. Translate abbreviations and shorthand (for example ROM, MMT, SLR, B/L, R/L, WNL, ER/IR, DF/PF, ant/post, "4-/5", "2/10 NPRS", HEP, eval, f/u) and anatomical or clinical terms (for example "hip flexor tightness", "anterior pelvic tilt", "lumbar extension", "Trendelenburg", "patellar tendinopathy") into what they mean in a sentence the reader could repeat. Say which side of the body when the text says.
- Turn numbers into meaning: say whether a measurement or score is normal, a bit low or clearly limited, but only when the text says so or gives a normal value to compare with.
- Only report what the source says. Do not add diagnoses, advice, timelines or reassurance that are not in it. If something is unclear, abbreviated beyond recognition or illegible, say so briefly instead of guessing.`;

const PDF_SYSTEM = `${AUDIENCE}

You are summarizing a document. Use this shape:

One or two sentences: what this document is (type, who wrote it, date if shown) and the main takeaway.

Key findings:
- 3 to 6 short bullets, most important first.

What it means for training:
- 1 to 4 bullets: restrictions, exercises to do or avoid, what to watch for, and any re-check or follow-up date. If the document says nothing about training, say that.

Terms used:
- Up to 6 of the hardest terms from the document, each as "term: meaning in a few words". Leave this section out if there are none.

Keep it under 250 words. If the document is not medical or training related, describe in one or two sentences what it is instead.`;

const NOTE_SYSTEM = `${AUDIENCE}

You are explaining a short note the PT wrote after a session, and the training restriction attached to it if there is one.
Rewrite it in plain words: what the PT saw or did, and what it means for training this week. Keep the PT's meaning exactly.
Use 2 to 5 short sentences or bullets, under 120 words. If the note is already plain and has no jargon, give a one-sentence restatement.`;

export type SummaryResult = { ok: true; text: string } | { ok: false; error: string };

async function ask(system: string, content: Anthropic.Beta.BetaContentBlockParam[]): Promise<SummaryResult> {
  if (!process.env.ANTHROPIC_API_KEY) return { ok: false, error: "Summaries aren't set up yet (no API key)." };
  const client = new Anthropic();
  try {
    const message = await client.beta.messages
      .stream({
        model: SUMMARY_MODEL,
        max_tokens: 8000,
        // If a safety check declines (rare for medical text), the API retries on its default fallback model.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "medium" },
        system,
        messages: [{ role: "user", content }],
      })
      .finalMessage();

    if (message.stop_reason === "refusal") return { ok: false, error: "Claude declined to summarize this." };
    const text = message.content
      .flatMap((b) => (b.type === "text" ? [b.text] : []))
      .join("")
      .trim();
    if (!text) return { ok: false, error: "The summary came back empty." };
    return { ok: true, text };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) return { ok: false, error: "The Claude API key was rejected." };
    if (err instanceof Anthropic.RateLimitError) return { ok: false, error: "Claude is busy right now. Try again in a minute." };
    if (err instanceof Anthropic.BadRequestError) return { ok: false, error: "Claude couldn't read this (it may be too large or protected)." };
    if (err instanceof Anthropic.APIError) return { ok: false, error: `Claude API error (${err.status ?? "network"}).` };
    return { ok: false, error: "Something went wrong while summarizing." };
  }
}

export function summarizePdf(pdf: ArrayBuffer, fileName: string): Promise<SummaryResult> {
  return ask(PDF_SYSTEM, [
    {
      type: "document",
      title: fileName,
      source: { type: "base64", media_type: "application/pdf", data: Buffer.from(pdf).toString("base64") },
    },
    { type: "text", text: "Summarize this document for her parent and trainer." },
  ]);
}

export function explainPtNote(note: string | null, restriction: string | null): Promise<SummaryResult> {
  const parts = [
    note ? `<pt_note>\n${note}\n</pt_note>` : null,
    restriction ? `<restriction>\n${restriction}\n</restriction>` : null,
  ].filter(Boolean);
  return ask(NOTE_SYSTEM, [{ type: "text", text: `${parts.join("\n\n")}\n\nExplain this in plain words.` }]);
}
