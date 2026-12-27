import { z } from "zod";

const parsedResumeSchema = z.object({
    workExperience: z.array(z.object({
        company: z.string(),
        role: z.string(),
        startDate: z.string().describe("YYYY-MM-DD"),
        endDate: z.string().nullable().describe("YYYY-MM-DD, or null if still working there"),
        description: z.string().nullable(),
    })),
    projects: z.array(z.object({
        name: z.string(),
        description: z.string().nullable(),
        skills: z.array(z.string()),
        link: z.string().nullable(),
    })),
    skills: z.array(z.string()),
});

export type ParsedResume = z.infer<typeof parsedResumeSchema>;

export const parseResume = async (text: string): Promise<ParsedResume> => {
    const { GoogleGenAI } = await import("@google/genai");
    const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_GENAI_API_KEY as string });
    
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Extract the work experience, projects and skills from this resume. Use null for unknown values.\n\nRESUME:\n${text}`,
        config: {
            responseMimeType: "application/json",
            responseSchema: z.toJSONSchema(parsedResumeSchema),
        },
    });

    // throws if the model's output doesn't match the schema
    return parsedResumeSchema.parse(JSON.parse(response.text ?? ""));
};