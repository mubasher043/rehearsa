"use client";
import { useEffect, useRef, useState } from "react";
import { useSpeech } from "@/components/useSpeech";
import { useStored, postJSON } from "@/components/profile";
import { InterviewTypes, type InterviewType, type QuestionPlan, type EvaluationReport } from "@/lib/schemas";

type Q = QuestionPlan["questions"][number];
type Answer = Q & { answer: string; seconds: number };
type Stage = "setup" | "interview" | "scoring" | "report";

const typeLabel: Record<InterviewType, string> = { behavioral: "Behavioral", technical: "Technical", system_design: "System design", coding: "Coding" };
const signalLabel = { strong_no: "Strong no", lean_no: "Lean no", lean_yes: "Lean yes", strong_yes: "Strong yes" };

export default function MockPage() {
  const [resume, setResume] = useStored("resume");
  const [jd, setJd] = useStored("jd");
  const [types, setTypes] = useState<InterviewType[]>(["behavioral", "technical"]);
  const [count, setCount] = useState(5);
  const [seniority, setSeniority] = useState("mid-level");
  const [stage, setStage] = useState<Stage>("setup");
  const [plan, setPlan] = useState<QuestionPlan | null>(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [report, setReport] = useState<EvaluationReport | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const startedAt = useRef(0);
  const speech = useSpeech();

  const q = plan?.questions[idx];

  useEffect(() => {
    if (stage === "interview" && q) {
      speech.reset();
      startedAt.current = Date.now();
      if (voiceOn) speech.speak(q.prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, idx, plan]);

  async function begin() {
    setError("");
    setLoading(true);
    try {
      const p = await postJSON<QuestionPlan>("/api/mock/plan", { resume, jobDescription: jd, types, count, seniority });
      setPlan(p);
      setIdx(0);
      setAnswers([]);
      setStage("interview");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function next() {
    if (!q || !plan) return;
    speech.stop();
    speech.stopSpeaking();
    const a: Answer = { ...q, answer: speech.finalText.trim(), seconds: (Date.now() - startedAt.current) / 1000 };
    const all = [...answers, a];
    setAnswers(all);
    if (idx + 1 < plan.questions.length) return setIdx(idx + 1);
    setStage("scoring");
    try {
      setReport(await postJSON<EvaluationReport>("/api/mock/evaluate", { jobDescription: jd, seniority, answers: all }));
      setStage("report");
    } catch (e) {
      setError((e as Error).message);
      setStage("interview");
    }
  }

  if (stage === "setup")
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">Mock interview</h1>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label">Your résumé (paste text)</label>
            <textarea className="input h-56" value={resume} onChange={(e) => setResume(e.target.value)} placeholder="Optional, but questions get much sharper with it." />
          </div>
          <div>
            <label className="label">Job description</label>
            <textarea className="input h-56" value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste the job post you're preparing for." />
          </div>
        </div>
        <div className="card space-y-4">
          <div>
            <span className="label">Interview formats</span>
            <div className="flex flex-wrap gap-2">
              {InterviewTypes.map((t) => (
                <button
                  key={t}
                  onClick={() => setTypes((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]))}
                  className={`chip ${types.includes(t) ? "border-brand bg-brand text-white" : ""}`}
                >
                  {typeLabel[t]}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-6">
            <label className="text-sm">
              Questions{" "}
              <input type="number" min={1} max={12} value={count} onChange={(e) => setCount(Number(e.target.value))} className="input ml-2 inline w-20" />
            </label>
            <label className="text-sm">
              Level{" "}
              <select value={seniority} onChange={(e) => setSeniority(e.target.value)} className="input ml-2 inline w-40">
                {["intern", "junior", "mid-level", "senior", "staff", "manager"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={voiceOn} onChange={(e) => setVoiceOn(e.target.checked)} /> Read questions aloud
            </label>
          </div>
          {!speech.supported.stt && <p className="text-sm text-amber-600">This browser has no speech recognition, so you will type your answers. Chrome or Edge enables voice.</p>}
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button className="btn-primary" disabled={loading || types.length === 0} onClick={begin}>
            {loading ? "Preparing your interview…" : "Start interview"}
          </button>
        </div>
      </div>
    );

  if (stage === "interview" && q && plan)
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between text-sm text-muted">
          <span>{plan.title}</span>
          <span>Question {idx + 1} of {plan.questions.length}</span>
        </div>
        <div className="h-1 w-full rounded bg-line">
          <div className="h-1 rounded bg-brand transition-all" style={{ width: `${(idx / plan.questions.length) * 100}%` }} />
        </div>
        <div className="card space-y-3">
          <span className="chip">{typeLabel[q.type]}</span>
          <p className="text-lg leading-relaxed">{q.prompt}</p>
          <button className="text-sm text-brand" onClick={() => speech.speak(q.prompt)}>Repeat question</button>
        </div>
        <div className="card space-y-3">
          <div className="flex items-center gap-3">
            {speech.supported.stt &&
              (speech.listening ? (
                <button className="btn-ghost border-red-500 text-red-500" onClick={speech.stop}>■ Stop recording</button>
              ) : (
                <button className="btn-primary" onClick={() => { speech.stopSpeaking(); speech.start(); }}>● Answer out loud</button>
              ))}
            {speech.listening && <span className="animate-pulse text-sm text-red-500">Listening…</span>}
          </div>
          <textarea
            className="input h-48"
            value={speech.finalText + (speech.interim ? " " + speech.interim : "")}
            onChange={(e) => speech.setFinalText(e.target.value)}
            placeholder={speech.supported.stt ? "Your spoken answer appears here. You can also type or edit." : "Type your answer."}
          />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <div className="flex justify-end">
            <button className="btn-primary" onClick={next}>{idx + 1 < plan.questions.length ? "Next question" : "Finish and score"}</button>
          </div>
        </div>
      </div>
    );

  if (stage === "scoring") return <p className="py-20 text-center text-muted">Scoring your interview…</p>;

  if (stage === "report" && report)
    return (
      <div className="space-y-6">
        <div className="card flex flex-wrap items-center gap-6">
          <div className="text-5xl font-semibold text-brand">{Math.round(report.overallScore)}</div>
          <div className="flex-1 space-y-1">
            <div className="font-semibold">Hire signal: {signalLabel[report.hireSignal]}</div>
            <p className="text-sm text-muted">{report.summary}</p>
          </div>
          <button className="btn-ghost" onClick={() => setStage("setup")}>New interview</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-5">
          {report.dimensions.map((d) => (
            <div key={d.name} className="card p-4">
              <div className="text-xs text-muted">{d.name}</div>
              <div className="text-2xl font-semibold">{d.score}/5</div>
              <p className="mt-1 text-xs text-muted">{d.comment}</p>
            </div>
          ))}
        </div>
        <h2 className="text-lg font-semibold">Question by question</h2>
        {report.perQuestion.map((pq) => {
          const a = answers.find((x) => x.id === pq.id);
          return (
            <details key={pq.id} className="card">
              <summary className="cursor-pointer font-medium">
                {pq.score}/5 · {a?.prompt ?? pq.id}
              </summary>
              <div className="mt-3 space-y-3 text-sm">
                <p className="text-muted"><b>You said:</b> {a?.answer || "(no answer)"}</p>
                <div className="grid gap-3 md:grid-cols-2">
                  <ul className="list-disc pl-5">{pq.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
                  <ul className="list-disc pl-5 text-amber-600">{pq.gaps.map((s, i) => <li key={i}>{s}</li>)}</ul>
                </div>
                <p><b>A stronger answer:</b> {pq.improvedAnswer}</p>
              </div>
            </details>
          );
        })}
        <h2 className="text-lg font-semibold">Drills for your next round</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {report.drills.map((d, i) => (
            <div key={i} className="card text-sm">
              <div className="font-semibold">{d.title}</div>
              <p className="mt-1 text-muted">{d.why}</p>
              <p className="mt-2">{d.exercise}</p>
            </div>
          ))}
        </div>
      </div>
    );

  return null;
}
