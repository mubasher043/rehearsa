import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";

/*
 * AI provider selection (set in .env.local):
 *   AI_PROVIDER=openai | anthropic   (optional; auto-detected from whichever key is set, OpenAI first)
 *   OPENAI_API_KEY / OPENAI_MODEL       (default model: gpt-5.5)
 *   ANTHROPIC_API_KEY / ANTHROPIC_MODEL (default model: claude-opus-5-5)
 *   No key at all -> free local model through Ollama (OLLAMA_MODEL, default qwen2.5:7b; OLLAMA_HOST, default http://localhost:11434)
 */
type Provider = "openai" | "anthropic" | "ollama";
type Effort = "low" | "medium" | "high";

export class AIError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

export function getProvider(): Provider {
  const explicit = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (explicit === "openai" || explicit === "anthropic" || explicit === "ollama") return explicit;
  if (process.env.OPENAI_API_KEY) return "openai";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return "ollama";
}

let openai: OpenAI | null = null;
let anthropic: Anthropic | null = null;

async function viaOpenAI<T extends z.ZodType>(o: Opts<T>): Promise<z.infer<T>> {
  if (!process.env.OPENAI_API_KEY) throw new AIError("AI_PROVIDER is openai but OPENAI_API_KEY is not set.", 401);
  openai ??= new OpenAI();
  try {
    const res = await openai.responses.parse({
      model: process.env.OPENAI_MODEL || "gpt-5.5",
      instructions: o.system,
      input: o.prompt,
      max_output_tokens: o.maxTokens ?? 16000,
      reasoning: { effort: o.effort ?? "medium" },
      text: { format: zodTextFormat(o.schema, "result") },
    });
    if (res.status === "incomplete") throw new AIError("The response was cut off. Try a shorter input.", 502);
    const refusal = res.output.flatMap((i) => (i.type === "message" ? i.content : [])).find((c) => c.type === "refusal");
    if (refusal) throw new AIError("The model declined this request.", 422);
    if (!res.output_parsed) throw new AIError("The model returned an unreadable response.", 502);
    return res.output_parsed as z.infer<T>;
  } catch (err) {
    if (err instanceof AIError) throw err;
    if (err instanceof OpenAI.AuthenticationError) throw new AIError("OPENAI_API_KEY is invalid.", 401);
    if (err instanceof OpenAI.RateLimitError) throw new AIError("Rate limited or out of OpenAI credit. Check your OpenAI billing and try again.", 429);
    if (err instanceof OpenAI.APIError) throw new AIError(`OpenAI error: ${err.message}`, 502);
    throw err;
  }
}

async function viaAnthropic<T extends z.ZodType>(o: Opts<T>): Promise<z.infer<T>> {
  if (!process.env.ANTHROPIC_API_KEY) throw new AIError("AI_PROVIDER is anthropic but ANTHROPIC_API_KEY is not set.", 401);
  anthropic ??= new Anthropic();
  try {
    const res = await anthropic.messages.parse({
      model: process.env.ANTHROPIC_MODEL || process.env.REHEARSA_MODEL || "claude-opus-5-5",
      max_tokens: o.maxTokens ?? 16000,
      system: o.system,
      messages: [{ role: "user", content: o.prompt }],
      output_config: { effort: o.effort ?? "medium", format: zodOutputFormat(o.schema) },
    });
    if (res.stop_reason === "refusal") throw new AIError("The model declined this request.", 422);
    if (res.stop_reason === "max_tokens") throw new AIError("The response was cut off. Try a shorter input.", 502);
    if (!res.parsed_output) throw new AIError("The model returned an unreadable response.", 502);
    return res.parsed_output as z.infer<T>;
  } catch (err) {
    if (err instanceof AIError) throw err;
    if (err instanceof Anthropic.AuthenticationError) throw new AIError("ANTHROPIC_API_KEY is invalid.", 401);
    if (err instanceof Anthropic.RateLimitError) throw new AIError("Rate limited by Anthropic. Try again shortly.", 429);
    if (err instanceof Anthropic.APIError) throw new AIError(`Anthropic error: ${err.message}`, 502);
    throw err;
  }
}

/* ---------- Ollama (local, free) ----------
 * Uses Ollama's native /api/chat with `format` set to the JSON schema (constrained decoding),
 * repeats the schema in the prompt (small models follow it better), validates with zod,
 * and retries once with the validation error if the output doesn't fit. */
async function viaOllama<T extends z.ZodType>(o: Opts<T>): Promise<z.infer<T>> {
  const host = (process.env.OLLAMA_HOST || "http://localhost:11434").replace(/\/$/, "");
  const model = process.env.OLLAMA_MODEL || "qwen2.5:7b";
  const schema = z.toJSONSchema(o.schema, { target: "draft-7" });
  const messages: { role: string; content: string }[] = [
    {
      role: "system",
      content: `${o.system}\n\nReply with ONLY a JSON object that matches this JSON schema. Fill every field. Use [] or "" when there is nothing to put.\n${JSON.stringify(schema)}`,
    },
    { role: "user", content: o.prompt },
  ];

  let lastError = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const text = await ollamaChat(host, model, messages, schema);
    const parsed = parseLoose(text, o.schema);
    if (parsed.ok) return parsed.data;
    lastError = parsed.error;
    messages.push({ role: "assistant", content: text });
    messages.push({ role: "user", content: `That JSON did not match the schema: ${parsed.error}. Return the complete corrected JSON object only.` });
  }
  throw new AIError(`The local model returned JSON in the wrong shape (${lastError}). Try again, or use a larger model via OLLAMA_MODEL.`, 502);
}

async function ollamaChat(host: string, model: string, messages: unknown[], format: unknown): Promise<string> {
  let res: Response;
  try {
    // Streamed so slow CPU generation never hits an HTTP header timeout.
    res = await fetch(`${host}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        format,
        stream: true,
        think: false,
        options: { temperature: 0.3, num_ctx: Number(process.env.OLLAMA_NUM_CTX) || 16384, num_predict: 8192 },
      }),
    });
  } catch {
    throw new AIError(`Can't reach Ollama at ${host}. Install it from ollama.com and make sure it is running, or set OPENAI_API_KEY in .env.local.`, 503);
  }
  if (!res.ok || !res.body) {
    const body = await res.text().catch(() => "");
    if (res.status === 404 || /not found/i.test(body)) throw new AIError(`The model "${model}" isn't downloaded yet. In a terminal run:  ollama pull ${model}`, 503);
    throw new AIError(`Ollama error (${res.status}): ${body.slice(0, 300)}`, 502);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let out = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      const chunk = JSON.parse(line) as { message?: { content?: string }; error?: string };
      if (chunk.error) throw new AIError(`Ollama error: ${chunk.error}`, 502);
      out += chunk.message?.content ?? "";
    }
  }
  return out;
}

/** Parse model text as JSON (tolerating code fences or chatter around it) and validate. */
function parseLoose<T extends z.ZodType>(text: string, schema: T): { ok: true; data: z.infer<T> } | { ok: false; error: string } {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return { ok: false, error: "no JSON object found" };
  let json: unknown;
  try {
    json = JSON.parse(text.slice(start, end + 1));
  } catch (e) {
    return { ok: false, error: `invalid JSON: ${(e as Error).message}` };
  }
  const r = schema.safeParse(json);
  if (r.success) return { ok: true, data: r.data };
  const issues = r.error.issues.slice(0, 5).map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`);
  return { ok: false, error: issues.join("; ") };
}

type Opts<T extends z.ZodType> = { system: string; prompt: string; schema: T; effort?: Effort; maxTokens?: number };

/** One structured call to whichever provider is configured; returns data validated against `schema`. */
export async function structured<T extends z.ZodType>(opts: Opts<T>): Promise<z.infer<T>> {
  const p = getProvider();
  return p === "openai" ? viaOpenAI(opts) : p === "anthropic" ? viaAnthropic(opts) : viaOllama(opts);
}

export function errorResponse(err: unknown) {
  if (err instanceof z.ZodError) return Response.json({ error: err.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const status = err instanceof AIError ? err.status : 500;
  const message = err instanceof Error ? err.message : "Unknown error";
  return Response.json({ error: message }, { status });
}
