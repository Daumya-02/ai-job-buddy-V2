import { Response } from "express";
import { pool } from "../db";
import { AuthRequest } from "../middlewares/auth.middleware";

/** GET /api/work-experience
 * @summary Get all work experience entries for the authenticated user
 * @returns {array} - An array of work experience entries
 */
export const getWorkExpController = async (req: AuthRequest, res: Response) => {
    try {
        const result = await pool.query(
            `SELECT id, company, role, start_date, end_date, description
            FROM work_exp
            WHERE user_id = $1
            ORDER BY start_date DESC`,
            [req.userId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server error" });
    }
};

/** GET /api/projects
 * @summary Get all projects for the authenticated user
 * @returns {array} - An array of project entries
 */
export const getProjectsController = async (req: AuthRequest, res: Response) => {
    try {
        const result = await pool.query(
            `SELECT id, name, description, skills, link
            FROM project
            WHERE user_id = $1
            ORDER BY name`,
            [req.userId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server error" });
    }
};

/** PATCH /api/work-experience/:id
 * @summary Update a work experience entry for the authenticated user
 * @param {string} id - The ID of the work experience entry to update
 * @returns {object} - The updated work experience entry
 */
export const updateWorkExpController = async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { company, role, start_date, end_date, description } = req.body;

    try {
        const result = await pool.query(
            `UPDATE work_exp
       SET company = COALESCE($1, company),
           role = COALESCE($2, role),
           start_date = COALESCE($3::date, start_date),
           end_date = COALESCE($4::date, end_date),
           description = COALESCE($5, description)
       WHERE id = $6 AND user_id = $7
       RETURNING id, company, role, start_date, end_date, description`,
            [company, role, start_date, end_date, description, id, req.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "work experience not found" });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server error" });
    }
};

/** DELETE /api/work-experience/:id
 * @summary Delete a work experience entry for the authenticated user
 * @param {string} id - The ID of the work experience entry to delete
 * @returns {object} - A message indicating successful deletion
 */
export const deleteWorkExpController = async (req: AuthRequest, res: Response) => {
    const { id } = req.params;

    try {
        const result = await pool.query(
            "DELETE FROM work_exp WHERE id = $1 AND user_id = $2 RETURNING id",
            [id, req.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "work experience not found" });
        }
        res.json({ message: "work experience deleted" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server error" });
    }
};

/** PATCH /api/projects/:id
 * @summary Update a project entry for the authenticated user
 * @param {string} id - The ID of the project entry to update
 * @returns {object} - The updated project entry
 */
export const updateProjectController = async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { name, description, skills, link } = req.body;

    try {
        const result = await pool.query(
            `UPDATE project
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           skills = COALESCE($3::text[], skills),
           link = COALESCE($4, link)
       WHERE id = $5 AND user_id = $6
       RETURNING id, name, description, skills, link`,
            [name, description, skills, link, id, req.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "project not found" });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server error" });
    }
};

/** DELETE /api/projects/:id
 * @summary Delete a project entry for the authenticated user
 * @param {string} id - The ID of the project entry to delete
 * @returns {object} - A message indicating successful deletion
 */
export const deleteProjectController = async (req: AuthRequest, res: Response) => {
    const { id } = req.params;

    try {
        const result = await pool.query(
            "DELETE FROM project WHERE id = $1 AND user_id = $2 RETURNING id",
            [id, req.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "project not found" });
        }
        res.json({ message: "project deleted" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server error" });
    }
};