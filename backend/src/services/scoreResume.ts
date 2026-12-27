import { z } from "zod";
import "dotenv/config";

const resumeScoreSchema = z.object({
    matchScore: z.number().min(0).max(100)
        .describe("How well this resume matches the JD, 0 to 100"),
    diff: z.array(z.object({
        type: z.enum(["ADD", "REWRITE", "REMOVE", "MISSING"])
            .describe("ADD: include this. REWRITE: reword existing content. REMOVE: drop it. MISSING: JD requires it and the resume lacks it"),
        section: z.string()
            .describe("Which resume section this applies to, e.g. Skills, Experience, Projects"),
        suggestion: z.string()
            .describe("The specific change to make"),
    })).describe("Changes to make this resume fit the JD"),
});

export type ResumeScore = z.infer<typeof resumeScoreSchema>;

export const scoreResume = async (resumeText: string, jdText: string): Promise<ResumeScore> => {
    const { GoogleGenAI } = await import("@google/genai");
    const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_GENAI_API_KEY as string });

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Score this resume against this job description. Return a JSON object with the following structure:\n\n${JSON.stringify(resumeScoreSchema.describe(), null, 2)}\n\nRESUME:\n${resumeText}\n\nJOB DESCRIPTION:\n${jdText}`,
        config: {
            responseMimeType: "application/json",
            responseSchema: z.toJSONSchema(resumeScoreSchema),
        },
    });

    // throws if the model's output doesn't match the schema
    return resumeScoreSchema.parse(JSON.parse(response.text ?? ""));
}