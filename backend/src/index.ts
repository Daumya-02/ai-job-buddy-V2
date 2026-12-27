import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { pool } from './db';
import path from "path";

// routes
import authRoutes from "./routes/auth.routes";
import resumeRoutes from "./routes/resume.routes";
import profileRoutes from "./routes/profile.routes";
import jdRoutes from "./routes/jd.routes";

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

app.get('/db-check', async (req, res) => {
    try {
        const result = await pool.query('SELECT NOW()');
        res.json({ connected: true, time: result.rows[0] });
    } catch (err) {
        res.status(500).json({ connected: false, error: (err as Error).message });
    }
});

// Use auth routes
app.use('/auth', authRoutes);

// Use resume routes
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));
app.use('/resumes', resumeRoutes);

// Use profile routes
app.use('/profile', profileRoutes);

// Use JD routes
app.use('/jd', jdRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));