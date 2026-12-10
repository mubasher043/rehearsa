# Changelog

## 1.0.0 (2026-12-10)

The first public release of Rehearsa, an open-source AI interview practice app. Rehearse real interviews out loud, get honest scored feedback, and tailor your résumé to every job you apply for.

### Highlights

#### 🎤 Mock interviews
- Paste your résumé and a job description, and Rehearsa builds a question plan tailored to that role.
- Answer by voice (Web Speech API, best in Chrome or Edge) or by typing.
- Get a scored report on every answer, with strengths, gaps, and targeted practice drills.

#### 📄 Résumé builder
- Tailors your résumé to a specific job post while keeping it truthful: it never invents experience, skills, or numbers.
- Export to **Markdown** or **LaTeX**.

#### 🤖 Bring your own AI
- **OpenAI** (default model `gpt-5.5`) or **Anthropic Claude** (`claude-opus-5-5`) with your own API key.
- **Free local mode:** no key, no cost. Runs on your own PC through Ollama (`qwen2.5:7b` by default, with lighter and stronger options).
- Switch providers and models from `.env.local`. All AI output is schema-validated, and local results are retried once if they don't fit.

#### 🔒 Private by default
- No accounts, no database, no tracking.
- Your API keys stay in your own `.env.local`, which is never committed.

### Getting started

```bash
git clone https://github.com/mubasher043/rehearsa.git
cd rehearsa
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev
```

Open http://localhost:3000. See the [README](https://github.com/mubasher043/rehearsa#readme) for API keys and the free local setup.

**Requirements:** Node.js 20+. For local AI, about 8 GB RAM (16 GB recommended) and ~5 GB of disk.

### Known limitations
- Voice input depends on browser support; typing always works.
- Sessions are not saved yet. Refreshing the page clears your interview.
- Local models are slower than cloud models, and a full report can take a few minutes on CPU only.
- Résumé upload (PDF/DOCX) and PDF export are not available yet.

### What's next
- Interviewer mode: generate questions from a candidate's résumé, with follow-ups and a hiring report.
- Practice copilot for coding and system design questions.
- Saved history, PDF résumé export, and PDF/DOCX upload.
- Desktop app.

### License
MIT. Contributions and issues are welcome.
