import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware";
import { createJd, getJd, scoreJd } from "../controllers/jd.controller";

const router = Router();

/** 
 * POST /api/jd
 * @summary Create a new job description submission
 * @param {string} company - The name of the company
 */
router.post("/", requireAuth, createJd);

/** 
 * GET /api/jd
 * @summary Get all job description submissions for the authenticated user
 * @returns {array} - List of job description submissions
 */
router.get("/", requireAuth, getJd);

/** 
 * POST /api/jd/:id/score
 * @summary Score a job description submission by ID
 * @param {string} id - The ID of the job description submission to score
 */
router.post("/:id/score", requireAuth, scoreJd);

export default router;