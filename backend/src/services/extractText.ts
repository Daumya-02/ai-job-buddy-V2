import fs from "fs";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

export const extractText = async (filePath: string, mimetype: string): Promise<string> => {
    const buffer = fs.readFileSync(filePath);

    if (mimetype === "application/pdf") {
        const parser = new PDFParse({ data: buffer });
        try {
            const data = await parser.getText();
            return data.text;
        } finally {
            await parser.destroy();
        }
    }

    // DOCX
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
};