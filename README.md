# Rehearsa

AI interview practice: spoken mock interviews with scored reports, and a résumé builder that tailors to a job post and exports Markdown or LaTeX.

> Status: early MVP. Built with Next.js and works with OpenAI, Anthropic Claude, or a free local model (Ollama).

## Features

- **Mock interviews:** paste your résumé and a job description, get a tailored question plan, answer by voice or typing, and receive a scored report with practice drills.
- **Résumé builder:** tailors your résumé to a job post without inventing facts, then exports Markdown or LaTeX.
- **Bring your own AI:** OpenAI, Claude, or a fully local model with no key and no cost.
- **Private by default:** no accounts or database. Your keys stay in your own `.env.local`, which is never committed.

## Run it

1. Install [Node.js 20+](https://nodejs.org).
2. In this folder:

```bash
npm install
cp .env.example .env.local   # on Windows: copy .env.example .env.local
```

3. Open `.env.local` and paste your key, or skip this step to use the free local model (see below):

```env
OPENAI_API_KEY=sk-...
```

4. Start it with `npm run dev` and open http://localhost:3000

### Free option: run the AI on your own PC (no key, no cost)

If `.env.local` has no API key, Rehearsa uses a local model through [Ollama](https://ollama.com). You need about 8 GB of RAM (16 GB is more comfortable) and roughly 5 GB of free disk. Answers are slower and less polished than GPT.

Windows, in PowerShell (the VS Code terminal works):

```powershell
# 1. Install Ollama (or download the installer from https://ollama.com/download)
winget install Ollama.Ollama

# 2. Close and reopen the terminal, then download the default model (~4.7 GB, one time)
ollama pull qwen2.5:7b

# 3. Check it works (type /bye to exit)
ollama run qwen2.5:7b "Say hello"

# 4. In the Rehearsa folder, leave the API keys in .env.local empty and start the app
npm run dev
```

Ollama runs in the background after install (look for the llama icon in the system tray). If the app says it can't reach Ollama, open the Ollama app from the Start menu.

Model tips, set in `.env.local`:

| Your PC | Setting |
|---|---|
| 8 GB RAM, no GPU | `OLLAMA_MODEL=qwen2.5:3b` (faster, simpler answers; run `ollama pull qwen2.5:3b` first) |
| 16 GB RAM | default `qwen2.5:7b` |
| 32 GB RAM or a good GPU | `OLLAMA_MODEL=qwen2.5:14b` (better answers) |

On CPU only, a full interview report or résumé can take a few minutes. If you run out of memory, add `OLLAMA_NUM_CTX=8192`.

### Choosing the AI provider

| Setting in `.env.local` | Effect |
|---|---|
| `OPENAI_API_KEY` only | Uses OpenAI (model `gpt-5.5`) |
| `ANTHROPIC_API_KEY` only | Uses Claude (model `claude-opus-5-5`) |
| No key | Uses the free local model through Ollama (`qwen2.5:7b`) |
| Both keys | OpenAI, unless you add `AI_PROVIDER=anthropic` |
| `AI_PROVIDER=ollama` | Forces the local model even when a key is set |
| `OPENAI_MODEL` / `ANTHROPIC_MODEL` | Override the model, e.g. `OPENAI_MODEL=gpt-5.4-mini` for lower cost |

Restart `npm run dev` after editing `.env.local`. Your OpenAI account needs billing credit, or requests fail with a rate-limit error.

Voice uses the browser's Web Speech API (best in Chrome or Edge). Typing always works.

## What's here (MVP)

| Area | Where |
|---|---|
| Mock interview: question plan from résumé + JD | `src/app/api/mock/plan/route.ts` |
| Mock interview: scoring report + drills | `src/app/api/mock/evaluate/route.ts` |
| Résumé tailoring (never invents facts) | `src/app/api/resume/tailor/route.ts` |
| Markdown / LaTeX export | `src/lib/export.ts` |
| AI provider layer (OpenAI, Claude or local Ollama), structured outputs | `src/lib/ai.ts`, `src/lib/schemas.ts` |
| UI | `src/app/mock/page.tsx`, `src/app/resume/page.tsx` |

## Architecture

- **Web app:** Next.js (App Router) + Tailwind. API routes call the configured AI provider with structured (schema-validated) outputs.
- **AI:** OpenAI (`openai` SDK, Responses API), Anthropic Claude (`@anthropic-ai/sdk`), or a free local model through Ollama, switchable in `.env.local`. Local output is schema-constrained, validated, and retried once if it doesn't fit.
- **Desktop (next):** Tauri shell wrapping the same web UI, adding system-audio capture for practice sessions.
- **Accounts/billing (next):** auth, saved sessions and history in Postgres, Stripe.

## Roadmap

1. Interviewer mode: questions from a candidate's résumé, follow-ups, hire report.
2. Practice copilot: coding solutions with complexity, system design breakdowns, dual-model side by side.
3. Saved history, PDF résumé export, PDF/DOCX résumé upload.
4. Desktop app.

## Contributing

Issues and pull requests are welcome. Please never commit `.env.local` or any API key.

## License

[MIT](LICENSE) © 2026 Mubasher Wajid
