import { Response } from "express";
import { pool } from "../db";
import { AuthRequest } from "../middlewares/auth.middleware";
import { scoreResume } from "../services/scoreResume";

export const createJd = async (req: AuthRequest, res: Response) => {
    const { company, job_title, jd_text } = req.body;

    if (!company || !job_title || !jd_text) {
        return res.status(400).json({ error: "company, job_title and jd_text are required" });
    }

    try {
        const result = await pool.query(
            `INSERT INTO jd_submissions (user_id, company, job_title, jd_text)
            VALUES ($1, $2, $3, $4)
            RETURNING id, company, job_title, created_at`,
            [req.userId!, company, job_title, jd_text]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to save JD" });
    }
};

export const getJd = async (req: AuthRequest, res: Response) =>{
    //take user id from req
    const userId = req.userId;

    //if user id is not present, return 401
    if (!userId) {
        return res.status(401).json({ error:"No account found" });
    }

    //get jd from db where user id is equal to req.userId
    try {
        const result = await pool.query(
            `SELECT id, company, job_title, jd_text, created_at FROM jd_submissions WHERE user_id = $1 ORDER BY created_at DESC`,
            [userId]
        );
        return res.status(200).json(result.rows);
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Failed to fetch JD" });
    }
}

export const scoreJd = async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { userId } = req;

    try {
        const result = await pool.query(
            `SELECT id, company, job_title, jd_text, created_at FROM jd_submissions WHERE id = $1 AND user_id = $2`,
            [id, userId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "JD submission not found" });
        }

        const resumes = await pool.query(
            `SELECT id, title, resume_text FROM resumes WHERE user_id = $1 AND resume_text IS NOT NULL`,
            [userId]
        );
        if (resumes.rows.length === 0) {
            return res.status(400).json({ error: "Resume needs to be uploaded" });
        }

        const workExp = await pool.query(
            `SELECT company, role, start_date, end_date, description FROM work_exp WHERE user_id = $1`,
            [userId]
        );
        const projects = await pool.query(
            `SELECT name, description, skills, link FROM project WHERE user_id = $1`,
            [userId]
        );
        const profile = { workExp: workExp.rows, projects: projects.rows };

        const results = await Promise.all(
            resumes.rows.map(async (resume)=>{
                const scoreResult = await scoreResume(result.rows[0], resume.resume_text, profile);
                return{
                    id: resume.id,
                    title: resume.title,
                    matchScore: scoreResult.matchScore,
                    diff: scoreResult.diff
                }
            })
        )

        results.sort((a, b) => b.matchScore - a.matchScore);

        return res.status(200).json({ jd: result.rows[0], resumes: results });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Failed to score JD" });
    }
}