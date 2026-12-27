import { Request, Response } from "express";
import bcrypt from "bcrypt";
import { pool } from "../db";
import jwt from "jsonwebtoken";
import { AuthRequest } from "../middlewares/auth.middleware";

/**  POST /api/auth/signup
 * @summary Sign up a new user
 * @param {string} name - The user's name
 * @param {string} email - The user's email
 * @param {string} password - The user's password
 * @returns {object} - The created user
 */
export const signupController = async (req: Request, res: Response) => {
    const { name, email, password } = req.body;
    const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}$/;

    if (!name || !email || !password) {
        return res.status(400).json({ error: "name, email and password are required" });
    }
    if (!PASSWORD_RULE.test(password)) {
        return res.status(400).json({
            error: "password must be at least 8 characters with one uppercase, one lowercase and one special character",
        });
    }
    try {
        const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
        if (existing.rows.length > 0) {
            return res.status(409).json({ error: "email already registered" });
        }

        const hash = await bcrypt.hash(password, 10);
        const result = await pool.query(
            "INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email, created_at",
            [name, email, hash]
        );

        const user = result.rows[0];
        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET as string, {
            expiresIn: "1d",
        });

        res.status(201).json({ token, user });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server error" });
    }
};

/**  POST /api/auth/login
 * @summary Log in an existing user
 * @param {string} email - The user's email
 * @param {string} password - The user's password
 * @returns {object} - The authenticated user
 */
export const loginController = async (req: Request, res: Response) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: "email and password are required" });
    }

    try {
        const result = await pool.query(
            "SELECT id, name, email, password FROM users WHERE email = $1",
            [email]
        );
        const user = result.rows[0];

        // same error whether the email or password is wrong
        const valid = user && (await bcrypt.compare(password, user.password));
        if (!valid) {
            return res.status(401).json({ error: "invalid email or password" });
        }

        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET as string, {
            expiresIn: "1d",
        });

        res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server error" });
    }
};

/**  GET /api/auth/me
 * @summary Get the current authenticated user
 * @returns {object} - The authenticated user
 */
export const meController = async (req: AuthRequest, res: Response) => {
    try {
        const result = await pool.query(
            "SELECT id, name, email, created_at FROM users WHERE id = $1",
            [req.userId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "user not found" });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server error" });
    }
};