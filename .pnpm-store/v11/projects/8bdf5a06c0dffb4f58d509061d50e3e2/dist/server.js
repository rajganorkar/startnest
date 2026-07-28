"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const routes_1 = require("./routes");
const path_1 = __importDefault(require("path"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
app.use((0, cors_1.default)({
    origin: "*", // Allow all origins for development
}));
app.use(express_1.default.json());
// Serve static assets from frontend
const distPath = path_1.default.join(__dirname, "../../frontend/dist");
app.use(express_1.default.static(distPath));
// Routes
app.use("/api", routes_1.router);
// Health check
app.get("/health", (req, res) => {
    res.json({ status: "healthy", timestamp: new Date() });
});
// SPA routing fallback
app.get("*", (req, res) => {
    res.sendFile(path_1.default.join(distPath, "index.html"), (err) => {
        if (err) {
            res.status(200).send("StartNest Backend is active. Front-end is not yet built.");
        }
    });
});
app.listen(PORT, () => {
    console.log(`[StartNest Backend] Server running on http://localhost:${PORT}`);
});
