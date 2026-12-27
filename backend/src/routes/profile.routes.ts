import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware";
import { getWorkExpController, getProjectsController, deleteProjectController, updateProjectController, deleteWorkExpController, updateWorkExpController } from "../controllers/profile.controller";

const router = Router();

// work experience routes
router.get("/work-exp", requireAuth, getWorkExpController);
router.patch("/work-exp/:id", requireAuth, updateWorkExpController);
router.delete("/work-exp/:id", requireAuth, deleteWorkExpController);

// project routes
router.get("/projects", requireAuth, getProjectsController);
router.patch("/projects/:id", requireAuth, updateProjectController);
router.delete("/projects/:id", requireAuth, deleteProjectController);

export default router;