import { z } from "zod";

export const InterviewTypes = ["behavioral", "technical", "system_design", "coding"] as const;
export type InterviewType = (typeof InterviewTypes)[number];

export const QuestionPlan = z.object({
  title: z.string().describe("Short name for this interview session"),
  questions: z.array(
    z.object({
      id: z.string(),
      type: z.enum(InterviewTypes),
      prompt: z.string().describe("The question exactly as the interviewer would say it aloud"),
      whatGoodLooksLike: z.string().describe("Hidden rubric: what a strong answer covers"),
    }),
  ),
});
export type QuestionPlan = z.infer<typeof QuestionPlan>;

export const EvaluationReport = z.object({
  overallScore: z.number().describe("0-100"),
  hireSignal: z.enum(["strong_no", "lean_no", "lean_yes", "strong_yes"]),
  summary: z.string(),
  dimensions: z.array(z.object({ name: z.string(), score: z.number().describe("1-5"), comment: z.string() })),
  perQuestion: z.array(
    z.object({
      id: z.string(),
      score: z.number().describe("1-5"),
      strengths: z.array(z.string()),
      gaps: z.array(z.string()),
      improvedAnswer: z.string().describe("A concise model answer the candidate could give"),
    }),
  ),
  drills: z.array(z.object({ title: z.string(), why: z.string(), exercise: z.string() })).describe("Practice drills for the next round"),
});
export type EvaluationReport = z.infer<typeof EvaluationReport>;

export const TailoredResume = z.object({
  name: z.string(),
  headline: z.string(),
  contact: z.array(z.string()).describe("Email, phone, location, links"),
  summary: z.string(),
  skills: z.array(z.object({ group: z.string(), items: z.array(z.string()) })),
  experience: z.array(
    z.object({ role: z.string(), company: z.string(), location: z.string(), dates: z.string(), bullets: z.array(z.string()) }),
  ),
  projects: z.array(z.object({ name: z.string(), description: z.string(), bullets: z.array(z.string()) })),
  education: z.array(z.object({ degree: z.string(), school: z.string(), dates: z.string(), details: z.string() })),
  certifications: z.array(z.string()),
  matchReport: z.object({
    matchScore: z.number().describe("0-100 fit against the job description"),
    matchedKeywords: z.array(z.string()),
    missingKeywords: z.array(z.string()).describe("Keywords from the JD the candidate has no evidence for"),
    changes: z.array(z.string()).describe("What was changed and why"),
  }),
});
export type TailoredResume = z.infer<typeof TailoredResume>;
