import { Response } from "express";
import { pool } from "../db";
import { AuthRequest } from "../middlewares/auth.middleware";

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