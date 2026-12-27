import { z } from "zod";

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
    resumeText: string,
    profile: { workExp: any[]; projects: any[] }
) => `
You are a supportive but honest career mentor helping a candidate tailor one resume to one job description.

JOB
Company: ${jd.company}
Title: ${jd.job_title}
Description:
${jd.jd_text}

RESUME
${resumeText}

CANDIDATE PROFILE (the candidate's saved work experience and projects, may include items not on this resume)
${JSON.stringify(profile)}

TASK
1. matchScore: integer from 0 to 100 for how well this resume fits this job. Base it only on evidence in the RESUME, not the profile.
2. diff: concrete changes that would make this resume fit the job better. Each item has one type:
   - ADD: relevant content the resume omits, especially items found in the profile
   - REWRITE: existing content that should be reworded to use the job's terms
   - REMOVE: content that doesn't help for this job and dilutes the resume
   - MISSING: a job requirement with no evidence in the resume or the profile

RULES
- Do not invent experience, skills, tools, or metrics that neither the resume nor the profile supports.
- Name the specific project, role or resume line each suggestion refers to.
- Speak directly to the candidate as "you". Say what to change and why it matters for this job.
- For MISSING items, suggest a realistic way to build that skill.
- Keep each suggestion to three sentences at most.
- Return ONLY valid JSON in this shape, with no prose and no markdown fences:
{"matchScore": number, "diff": [{"type": "ADD" | "REWRITE" | "REMOVE" | "MISSING", "section": string, "suggestion": string}]}
`;

export const scoreResume = async (
    jd: { company: string; job_title: string; jd_text: string },
    resumeText: string,
    profile: { workExp: any[]; projects: any[] }
): Promise<ResumeScore> => {
    const { GoogleGenAI } = await import("@google/genai");
    const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_GENAI_API_KEY as string });
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: buildScoringPrompt(jd, resumeText, profile),
        config: {
            responseMimeType: "application/json",
            responseSchema: z.toJSONSchema(resumeScoreSchema),
        },
    });

    // throws if the output isn't valid JSON or doesn't match the schema
    return resumeScoreSchema.parse(JSON.parse(response.text ?? ""));
};