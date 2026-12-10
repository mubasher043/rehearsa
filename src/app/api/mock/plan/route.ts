import { structured, errorResponse } from "@/lib/ai";
import { QuestionPlan, InterviewTypes } from "@/lib/schemas";
import { z } from "zod";

const Body = z.object({
  resume: z.string().max(40000).default(""),
  jobDescription: z.string().max(40000).default(""),
  types: z.array(z.enum(InterviewTypes)).min(1),
  count: z.number().int().min(1).max(12).default(5),
  seniority: z.string().default("mid-level"),
});

const SYSTEM = `You are a seasoned interviewer at a top company preparing a realistic mock interview.
Write questions that sound natural when spoken aloud: one question per item, no numbering, no markdown.
Ground questions in the candidate's résumé and the job description when they are provided: reference real projects, technologies and gaps.
For coding questions, describe a self-contained problem with an example input and output in plain words.
For system design questions, give a product scenario with scale hints.
Spread questions evenly across the requested interview types and order them from warm-up to hardest.`;

export async function POST(req: Request) {
  try {
    const body = Body.parse(await req.json());
    const plan = await structured({
      system: SYSTEM,
      schema: QuestionPlan,
      effort: "low",
      prompt: `Seniority: ${body.seniority}
Interview types: ${body.types.join(", ")}
Number of questions: ${body.count}

<resume>
${body.resume || "(not provided)"}
</resume>

<job_description>
${body.jobDescription || "(not provided)"}
</job_description>`,
    });
    return Response.json(plan);
  } catch (err) {
    return errorResponse(err);
  }
}
