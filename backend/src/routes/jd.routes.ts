import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware";
import { createJd, getJd } from "../controllers/jd.controller";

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

export default router;