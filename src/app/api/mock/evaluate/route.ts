import { structured, errorResponse } from "@/lib/ai";
import { EvaluationReport, InterviewTypes } from "@/lib/schemas";
import { z } from "zod";

const Body = z.object({
  jobDescription: z.string().max(40000).default(""),
  seniority: z.string().default("mid-level"),
  answers: z
    .array(
      z.object({
        id: z.string(),
        type: z.enum(InterviewTypes),
        prompt: z.string(),
        whatGoodLooksLike: z.string(),
        answer: z.string().max(20000),
        seconds: z.number().default(0),
      }),
    )
    .min(1),
});

const SYSTEM = `You are a fair, specific interview evaluator. Score transcribed spoken answers.
Answers come from speech-to-text, so ignore filler words and transcription glitches; judge substance, structure and communication.
An empty or off-topic answer scores 1. Be concrete: quote or paraphrase what the candidate said when naming strengths and gaps.
Dimensions to score: Communication, Structure (e.g. STAR for behavioral), Technical depth, Problem solving, Role fit.
Drills must be actionable exercises the candidate can do before their next round, targeting their weakest areas.`;

export async function POST(req: Request) {
  try {
    const body = Body.parse(await req.json());
    const transcript = body.answers
      .map(
        (a, i) => `<question index="${i + 1}" id="${a.id}" type="${a.type}" seconds_spoken="${Math.round(a.seconds)}">
<prompt>${a.prompt}</prompt>
<rubric>${a.whatGoodLooksLike}</rubric>
<candidate_answer>${a.answer || "(no answer)"}</candidate_answer>
</question>`,
      )
      .join("\n");
    const report = await structured({
      system: SYSTEM,
      schema: EvaluationReport,
      effort: "medium",
      prompt: `Seniority being assessed: ${body.seniority}
<job_description>${body.jobDescription || "(not provided)"}</job_description>

${transcript}`,
    });
    return Response.json(report);
  } catch (err) {
    return errorResponse(err);
  }
}
