import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthRequest extends Request {
    userId?: number;
}

/**  Middleware to require authentication
 * @summary Middleware to require authentication
 * @param {AuthRequest} req - The request object
 * @param {Response} res - The response object
 * @param {NextFunction} next - The next function
 */
export const requireAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({ error: "missing token" });
    }

    const token = header.split(" ")[1];

    if (!token) {
        return res.status(401).json({ error: "missing token" });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET as string) as unknown as { id: number };
        req.userId = payload.id;
        next();
    } catch {
        return res.status(401).json({ error: "invalid or expired token" });
    }
};