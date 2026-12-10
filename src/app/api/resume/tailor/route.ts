import { structured, errorResponse } from "@/lib/ai";
import { TailoredResume } from "@/lib/schemas";
import { z } from "zod";

const Body = z.object({
  resume: z.string().min(50, "Paste your résumé first.").max(60000),
  jobDescription: z.string().max(40000).default(""),
  tone: z.enum(["concise", "balanced", "detailed"]).default("balanced"),
});

const SYSTEM = `You are an expert résumé writer and ATS specialist.
Rewrite the candidate's résumé to target the job description.
Rules:
- Never invent employers, titles, dates, degrees, metrics or skills. Only reorder, reword, and emphasise what the résumé supports.
- Lead bullets with strong verbs, show impact, keep each bullet to one or two lines.
- Mirror the job description's terminology where the candidate genuinely has the experience.
- List keywords the candidate lacks evidence for under missingKeywords instead of adding them.
- Use empty arrays or empty strings for sections the résumé does not have.`;

export async function POST(req: Request) {
  try {
    const body = Body.parse(await req.json());
    const resume = await structured({
      system: SYSTEM,
      schema: TailoredResume,
      effort: "medium",
      prompt: `Tone: ${body.tone}

<resume>
${body.resume}
</resume>

<job_description>
${body.jobDescription || "(none: polish the résumé for general use)"}
</job_description>`,
    });
    return Response.json(resume);
  } catch (err) {
    if (err instanceof z.ZodError) return Response.json({ error: err.issues[0]?.message }, { status: 400 });
    return errorResponse(err);
  }
}
