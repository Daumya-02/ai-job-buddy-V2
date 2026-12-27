import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware";
import { uploadResume } from "../middlewares/uploads.middleware";
import { addResumeController, deleteResumeController, getResumesController, updateResumeController } from "../controllers/resume.controller";

const router = Router();

/**  POST /api/resumes
 * @summary Add a new resume
 * @param {string} title - The title of the resume
 * @param {file} file - The resume file
 * @returns {object} - The created resume
 */
router.post("/", requireAuth, uploadResume, addResumeController);

/**  GET /api/resumes
 * @summary Get all resumes for the authenticated user
 * @returns {array} - List of resumes
 */
router.get("/", requireAuth, getResumesController);

/**  PATCH /api/resumes/:id
 * @summary Update a resume's title by ID
 * @param {string} id - The ID of the resume to update
 * @param {string} title - The new title of the resume
 * @returns {object} - The updated resume
 */
router.patch("/:id", requireAuth, updateResumeController);

/**  DELETE /api/resumes/:id
 * @summary Delete a resume by ID
 * @param {string} id - The ID of the resume to delete
 * @returns {object} - A message indicating the result
 */
router.delete("/:id", requireAuth, deleteResumeController);

export default router;