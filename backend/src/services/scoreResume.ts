import { z } from "zod";
import { GoogleGenAI } from "@google/genai";

const resumeScoreSchema = z.object({
    matchScore: z.number().min(0).max(100),
    diff: z.array(z.object({
        type: z.enum(["ADD", "REWRITE", "REMOVE", "MISSING"]),
        section: z.string(),
        suggestion: z.string(),
    })),
});

export type ResumeScore = z.infer<typeof resumeScoreSchema>;

const buildScoringPrompt = (
    jd: { company: string; job_title: string; jd_text: string },
    resumeText: string
) => `
You are an expert technical recruiter comparing one resume against one job description.

JOB
Company: ${jd.company}
Title: ${jd.job_title}
Description:
${jd.jd_text}

RESUME
${resumeText}

TASK
1. matchScore: integer from 0 to 100 for how well this resume fits this job. Base it only on evidence in the resume.
2. diff: concrete changes that would make this resume fit the job better. Each item has one type:
   - ADD: relevant content the resume should include but omits
   - REWRITE: existing relevant content that should be reworded to use the job's terms
   - REMOVE: content that doesn't help for this job and dilutes the resume
   - MISSING: a job requirement with no evidence anywhere in the resume

RULES
- Do not invent experience, skills, tools, or metrics the resume doesn't support.
- Use MISSING only when the resume has no evidence for a requirement. If the resume may already cover it but doesn't say so, use ADD.
- Keep each suggestion specific and no longer than two sentences.
- Return ONLY valid JSON in this shape, with no prose and no markdown fences:
{"matchScore": number, "diff": [{"type": "ADD" | "REWRITE" | "REMOVE" | "MISSING", "section": string, "suggestion": string}]}
`;

const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_GENAI_API_KEY as string });

export const scoreResume = async (
    jd: { company: string; job_title: string; jd_text: string },
    resumeText: string
): Promise<ResumeScore> => {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: buildScoringPrompt(jd, resumeText),
        config: {
            responseMimeType: "application/json",
            responseSchema: z.toJSONSchema(resumeScoreSchema),
        },
    });

    // throws if the output isn't valid JSON or doesn't match the schema
    return resumeScoreSchema.parse(JSON.parse(response.text ?? ""));
};