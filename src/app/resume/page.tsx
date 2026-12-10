"use client";
import { useState } from "react";
import { useStored, postJSON } from "@/components/profile";
import type { TailoredResume } from "@/lib/schemas";
import { toMarkdown, toLatex, download } from "@/lib/export";

export default function ResumePage() {
  const [resume, setResume] = useStored("resume");
  const [jd, setJd] = useStored("jd");
  const [tone, setTone] = useState<"concise" | "balanced" | "detailed">("balanced");
  const [out, setOut] = useState<TailoredResume | null>(null);
  const [view, setView] = useState<"preview" | "md" | "tex">("preview");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function tailor() {
    setError("");
    setLoading(true);
    try {
      setOut(await postJSON<TailoredResume>("/api/resume/tailor", { resume, jobDescription: jd, tone }));
      setView("preview");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const slug = (out?.name || "resume").toLowerCase().replace(/[^a-z0-9]+/g, "-");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Résumé builder</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="label">Your current résumé</label>
          <textarea className="input h-64" value={resume} onChange={(e) => setResume(e.target.value)} placeholder="Paste the text of your résumé." />
        </div>
        <div>
          <label className="label">Target job description</label>
          <textarea className="input h-64" value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste the job post. Leave empty for a general polish." />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <select className="input w-40" value={tone} onChange={(e) => setTone(e.target.value as typeof tone)}>
          <option value="concise">Concise</option>
          <option value="balanced">Balanced</option>
          <option value="detailed">Detailed</option>
        </select>
        <button className="btn-primary" onClick={tailor} disabled={loading}>{loading ? "Tailoring…" : "Tailor résumé"}</button>
        {error && <span className="text-sm text-red-500">{error}</span>}
      </div>

      {out && (
        <>
          <div className="card space-y-3">
            <div className="flex items-center gap-4">
              <div className="text-3xl font-semibold text-brand">{Math.round(out.matchReport.matchScore)}%</div>
              <div className="text-sm text-muted">match with the job description</div>
            </div>
            <div className="flex flex-wrap gap-1">
              {out.matchReport.matchedKeywords.map((k) => <span key={k} className="chip border-green-500 text-green-600">{k}</span>)}
              {out.matchReport.missingKeywords.map((k) => <span key={k} className="chip border-amber-500 text-amber-600">missing: {k}</span>)}
            </div>
            <ul className="list-disc pl-5 text-sm text-muted">{out.matchReport.changes.map((c, i) => <li key={i}>{c}</li>)}</ul>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["preview", "md", "tex"] as const).map((v) => (
              <button key={v} className={`chip ${view === v ? "border-brand bg-brand text-white" : ""}`} onClick={() => setView(v)}>
                {v === "preview" ? "Preview" : v === "md" ? "Markdown" : "LaTeX"}
              </button>
            ))}
            <span className="flex-1" />
            <button className="btn-ghost" onClick={() => download(`${slug}.md`, toMarkdown(out), "text/markdown")}>Download .md</button>
            <button className="btn-ghost" onClick={() => download(`${slug}.tex`, toLatex(out), "application/x-tex")}>Download .tex</button>
          </div>

          {view === "preview" ? (
            <article className="card space-y-4 bg-white text-neutral-900">
              <header className="text-center">
                <h2 className="text-2xl font-bold">{out.name}</h2>
                <div>{out.headline}</div>
                <div className="text-xs text-neutral-500">{out.contact.join(" · ")}</div>
              </header>
              {out.summary && <Section title="Summary"><p className="text-sm">{out.summary}</p></Section>}
              {out.skills.length > 0 && (
                <Section title="Skills">
                  {out.skills.map((s) => <p key={s.group} className="text-sm"><b>{s.group}:</b> {s.items.join(", ")}</p>)}
                </Section>
              )}
              {out.experience.length > 0 && (
                <Section title="Experience">
                  {out.experience.map((e, i) => (
                    <div key={i} className="text-sm">
                      <div className="flex justify-between"><b>{e.role}, {e.company}</b><span>{e.dates}</span></div>
                      <div className="text-xs italic text-neutral-500">{e.location}</div>
                      <ul className="list-disc pl-5">{e.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>
                    </div>
                  ))}
                </Section>
              )}
              {out.projects.length > 0 && (
                <Section title="Projects">
                  {out.projects.map((p, i) => (
                    <div key={i} className="text-sm">
                      <b>{p.name}</b>: {p.description}
                      <ul className="list-disc pl-5">{p.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>
                    </div>
                  ))}
                </Section>
              )}
              {out.education.length > 0 && (
                <Section title="Education">
                  {out.education.map((e, i) => <p key={i} className="text-sm"><b>{e.degree}</b>, {e.school} ({e.dates}) {e.details}</p>)}
                </Section>
              )}
              {out.certifications.length > 0 && (
                <Section title="Certifications"><ul className="list-disc pl-5 text-sm">{out.certifications.map((c) => <li key={c}>{c}</li>)}</ul></Section>
              )}
            </article>
          ) : (
            <pre className="card overflow-x-auto whitespace-pre-wrap text-xs">{view === "md" ? toMarkdown(out) : toLatex(out)}</pre>
          )}
        </>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-1 border-b border-neutral-300 text-sm font-bold uppercase tracking-wide">{title}</h3>
      <div className="space-y-2">{children}</div>
    </section>
  );
}
