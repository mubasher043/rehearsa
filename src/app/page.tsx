import Link from "next/link";

const features = [
  { href: "/mock", title: "Mock interviews", body: "Spoken questions built from your résumé and the job post. Answer out loud, then get a scored report with drills for your next round.", ready: true },
  { href: "/resume", title: "Résumé builder", body: "Tailor your résumé to a job description without inventing anything. Export to Markdown or LaTeX.", ready: true },
  { href: "#", title: "Interviewer mode", body: "For hiring managers: role-specific questions from a candidate's résumé, follow-ups, and a structured hire report.", ready: false },
  { href: "#", title: "Practice copilot", body: "Coding solutions with complexity, system design breakdowns, and side-by-side answers from two models.", ready: false },
];

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="space-y-3 pt-6">
        <h1 className="text-4xl font-semibold tracking-tight">Walk into the interview already warmed up.</h1>
        <p className="max-w-2xl text-muted">
          Rehearsa runs realistic, spoken practice interviews tailored to the job you want, tells you exactly where you lost points, and rewrites your résumé to match.
        </p>
        <div className="flex gap-3 pt-2">
          <Link href="/mock" className="btn-primary">Start a mock interview</Link>
          <Link href="/resume" className="btn-ghost">Tailor my résumé</Link>
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-2">
        {features.map((f) => (
          <Link key={f.title} href={f.href} className={`card block ${f.ready ? "hover:border-brand" : "pointer-events-none opacity-60"}`}>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{f.title}</h2>
              {!f.ready && <span className="chip">Coming next</span>}
            </div>
            <p className="mt-2 text-sm text-muted">{f.body}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
