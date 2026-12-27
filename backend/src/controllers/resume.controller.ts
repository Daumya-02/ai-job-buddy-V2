import { Response } from "express";
import { pool } from "../db";
import { AuthRequest } from "../middlewares/auth.middleware";
import fs from "fs";
import path from "path";
import { extractText } from "../services/extractText";
import { parseResume } from "../services/parseResume";

/**  POST /api/resumes
 * @summary Add a new resume
 * @param {string} title - The title of the resume
 * @param {file} file - The resume file
 * @returns {object} - The created resume
 */
export const addResumeController = async (req: AuthRequest, res: Response) => {
    const { title } = req.body;

    if (!title) {
        return res.status(400).json({ error: "title is required" });
    }
    if (!req.file) {
        return res.status(400).json({ error: "file is required" });
    }

    const fileUrl = `/uploads/${req.file.filename}`;

    try {
        const result = await pool.query(
            `INSERT INTO resumes (user_id, title, file_url)
       VALUES ($1, $2, $3)
       RETURNING id, user_id, title, file_url, created_at, updated_at`,
            [req.userId, title, fileUrl]
        );
        const resume = result.rows[0];

        // parsing
        try {
            const text = await extractText(req.file.path, req.file.mimetype);
            
            await pool.query("UPDATE resumes SET resume_text = $1 WHERE id = $2", [
                text,
                resume.id,
            ]);

            const parsed = await parseResume(text);

            await pool.query("UPDATE resumes SET parsed_resume = $1 WHERE id = $2", [
                JSON.stringify(parsed),
                resume.id,
            ]);

            for (const job of parsed.workExperience) {
                const updated = await pool.query(
                    `UPDATE work_exp
                    SET end_date = $5::date, description = $6::text
                    WHERE user_id = $1 AND company = $2 AND role = $3 AND start_date = $4::date`,
                    [req.userId, job.company, job.role, job.startDate, job.endDate, job.description]
                );

                if (updated.rowCount === 0) {
                    await pool.query(
                        `INSERT INTO work_exp (user_id, company, role, start_date, end_date, description)
                        VALUES ($1, $2, $3, $4::date, $5::date, $6)`,
                        [req.userId, job.company, job.role, job.startDate, job.endDate, job.description]
                    );
                }
            }

            for (const project of parsed.projects) {
                const updated = await pool.query(
                    `UPDATE project
                    SET description = $3, skills = $4::text[], link = $5
                    WHERE user_id = $1 AND name = $2`,
                    [req.userId, project.name, project.description, project.skills, project.link]
                );

                if (updated.rowCount === 0) {
                    await pool.query(
                        `INSERT INTO project (user_id, name, description, skills, link)
                        VALUES ($1, $2, $3, $4::text[], $5)`,
                        [req.userId, project.name, project.description, project.skills, project.link]
                    );
                }
            }
        } catch (parseErr) {
            console.error("resume parsing failed:", parseErr);
        }

        res.status(201).json(resume);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server error" });
    }
};

/**  GET /api/resumes
 * @summary Get all resumes for the authenticated user
 * @returns {array} - List of resumes
 */
export const getResumesController = async (req: AuthRequest, res: Response) => {
    try {
        const result = await pool.query(
            `SELECT id, title, file_url, created_at, updated_at
       FROM resumes
       WHERE user_id = $1
       ORDER BY created_at DESC`,
            [req.userId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server error" });
    }
};

/**  DELETE /api/resumes/:id
 * @summary Delete a resume by ID
 * @param {string} id - The ID of the resume to delete
 * @returns {object} - A message indicating the result
 */
export const deleteResumeController = async (req: AuthRequest, res: Response) => {
    const { id } = req.params;

    try {
        const result = await pool.query(
            "DELETE FROM resumes WHERE id = $1 AND user_id = $2 RETURNING file_url",
            [id, req.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "resume not found" });
        }

        const filePath = path.join(process.cwd(), result.rows[0].file_url);
        fs.unlink(filePath, () => { }); // ignore error if file is already gone

        res.json({ message: "resume deleted" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server error" });
    }
};

/**  PATCH /api/resumes/:id
 * @summary Update a resume's title by ID
 * @param {string} id - The ID of the resume to update
 * @param {string} title - The new title of the resume
 * @returns {object} - The updated resume
 */
export const updateResumeController = async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { title } = req.body;

    if (!title) {
        return res.status(400).json({ error: "title is required" });
    }

    try {
        const result = await pool.query(
            `UPDATE resumes
       SET title = $1
       WHERE id = $2 AND user_id = $3
       RETURNING id, title, file_url, created_at, updated_at`,
            [title, id, req.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "resume not found" });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server error" });
    }
};