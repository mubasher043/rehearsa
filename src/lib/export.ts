import type { TailoredResume } from "./schemas";

export function toMarkdown(r: TailoredResume): string {
  const out: string[] = [`# ${r.name}`, `**${r.headline}**`, r.contact.join(" · "), ""];
  if (r.summary) out.push("## Summary", r.summary, "");
  if (r.skills.length) {
    out.push("## Skills");
    r.skills.forEach((s) => out.push(`- **${s.group}:** ${s.items.join(", ")}`));
    out.push("");
  }
  if (r.experience.length) {
    out.push("## Experience");
    r.experience.forEach((e) => {
      out.push(`### ${e.role}, ${e.company}`, `*${[e.location, e.dates].filter(Boolean).join(" · ")}*`);
      e.bullets.forEach((b) => out.push(`- ${b}`));
      out.push("");
    });
  }
  if (r.projects.length) {
    out.push("## Projects");
    r.projects.forEach((p) => {
      out.push(`### ${p.name}`, p.description);
      p.bullets.forEach((b) => out.push(`- ${b}`));
      out.push("");
    });
  }
  if (r.education.length) {
    out.push("## Education");
    r.education.forEach((e) => out.push(`- **${e.degree}**, ${e.school} (${e.dates})${e.details ? ` · ${e.details}` : ""}`));
    out.push("");
  }
  if (r.certifications.length) {
    out.push("## Certifications");
    r.certifications.forEach((c) => out.push(`- ${c}`));
  }
  return out.join("\n").trim() + "\n";
}

const TEX: Record<string, string> = {
  "\\": "\\textbackslash{}", "&": "\\&", "%": "\\%", $: "\\$", "#": "\\#", _: "\\_",
  "{": "\\{", "}": "\\}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}",
};
const tex = (s: string) => s.replace(/[\\&%$#_{}~^]/g, (c) => TEX[c]);

export function toLatex(r: TailoredResume): string {
  const L: string[] = [
    "\\documentclass[11pt,letterpaper]{article}",
    "\\usepackage[T1]{fontenc}",
    "\\usepackage[margin=0.7in]{geometry}",
    "\\usepackage[hidelinks]{hyperref}",
    "\\usepackage{enumitem}",
    "\\usepackage{titlesec}",
    "\\setlist[itemize]{leftmargin=*,itemsep=1pt,topsep=2pt}",
    "\\titleformat{\\section}{\\large\\bfseries}{}{0em}{}[\\titlerule]",
    "\\titlespacing{\\section}{0pt}{10pt}{4pt}",
    "\\pagestyle{empty}",
    "\\begin{document}",
    "\\begin{center}",
    `{\\LARGE\\bfseries ${tex(r.name)}}\\\\[2pt]`,
    `${tex(r.headline)}\\\\[2pt]`,
    `\\small ${r.contact.map(tex).join(" \\textbullet{} ")}`,
    "\\end{center}",
  ];
  const items = (bs: string[]) => (bs.length ? ["\\begin{itemize}", ...bs.map((b) => `  \\item ${tex(b)}`), "\\end{itemize}"] : []);
  if (r.summary) L.push("\\section*{Summary}", tex(r.summary));
  if (r.skills.length) L.push("\\section*{Skills}", ...items(r.skills.map((s) => `${s.group}: ${s.items.join(", ")}`)));
  if (r.experience.length) {
    L.push("\\section*{Experience}");
    r.experience.forEach((e) =>
      L.push(`\\textbf{${tex(e.role)}}, ${tex(e.company)} \\hfill ${tex(e.dates)}\\\\`, `\\textit{${tex(e.location)}}`, ...items(e.bullets)),
    );
  }
  if (r.projects.length) {
    L.push("\\section*{Projects}");
    r.projects.forEach((p) => L.push(`\\textbf{${tex(p.name)}}: ${tex(p.description)}`, ...items(p.bullets)));
  }
  if (r.education.length) {
    L.push("\\section*{Education}");
    r.education.forEach((e) => L.push(`\\textbf{${tex(e.degree)}}, ${tex(e.school)} \\hfill ${tex(e.dates)}${e.details ? `\\\\ ${tex(e.details)}` : ""}\\par`));
  }
  if (r.certifications.length) L.push("\\section*{Certifications}", ...items(r.certifications));
  L.push("\\end{document}");
  return L.join("\n") + "\n";
}

export function download(filename: string, text: string, mime = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}
