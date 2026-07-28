const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();

app.use(cors({ origin: "*" }));
app.use(express.json());

// Set DATABASE_URL for Prisma to use the bundled SQLite file
const dbPath = path.join(__dirname, "../backend/prisma/dev.db");
process.env.DATABASE_URL = `file:${dbPath}`;

// Import compiled backend routes
try {
  const { router } = require("../backend/dist/routes");
  app.use("/", router);
} catch (err) {
  console.error("[API] Failed to load routes:", err.message);
  app.use("/", (req, res) => {
    res.status(500).json({ error: "Backend routes failed to load", details: err.message });
  });
}

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "healthy", platform: "vercel", timestamp: new Date() });
});

module.exports = app;
