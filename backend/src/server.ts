import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { router } from "./routes";

import path from "path";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: "*", // Allow all origins for development
}));
app.use(express.json());

// Serve static assets from frontend
// In production (Render), __dirname = /opt/render/project/src/backend/dist
// So we go up two levels to reach the monorepo root, then into frontend/dist
const distPath = path.join(__dirname, "../../frontend/dist");
app.use(express.static(distPath));

// Routes
app.use("/api", router);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date() });
});

// SPA routing fallback
app.get("*", (req, res) => {
  res.sendFile(path.join(distPath, "index.html"), (err) => {
    if (err) {
      res.status(200).send("StartNest Backend is active. Front-end is not yet built.");
    }
  });
});

app.listen(PORT, () => {
  console.log(`[StartNest Backend] Server running on http://localhost:${PORT}`);
});
