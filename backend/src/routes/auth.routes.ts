import { Router } from "express";
import { loginController, signupController , meController } from "../controllers/auth.controller";
import { requireAuth } from "../middlewares/auth.middleware";

const router = Router();

/**  POST /api/auth/signup
 * @summary Sign up a new user
 * @param {string} email - The user's email
 * @param {string} password - The user's password
 * @returns {object} - The created user
 */
router.post("/signup", signupController);

/**  POST /api/auth/login
 * @summary Log in an existing user
 * @param {string} email - The user's email
 * @param {string} password - The user's password
 * @returns {object} - The authenticated user
 */
router.post("/login", loginController);

/**  GET /api/auth/me
 * @summary Get the current authenticated user
 * @returns {object} - The authenticated user
 */
router.get("/me", requireAuth, meController);

export default router;