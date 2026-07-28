"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.router = void 0;
const express_1 = require("express");
const client_1 = require("@prisma/client");
const embeddings_1 = require("./embeddings");
exports.router = (0, express_1.Router)();
const prisma = new client_1.PrismaClient();
// Helper to seed standard default user if not exists
const DEFAULT_USER_EMAIL = "jayaty@startnest.io";
async function ensureDefaultUser() {
    const existing = await prisma.user.findUnique({
        where: { email: DEFAULT_USER_EMAIL }
    });
    if (!existing) {
        const user = await prisma.user.create({
            data: {
                email: DEFAULT_USER_EMAIL,
                passwordHash: "mock_password_hash",
                role: "ENTREPRENEUR",
                profile: {
                    create: {
                        founderName: "Jayaty",
                        startupName: "Founder in progress",
                        stage: "IDEATION",
                        sector: "IT & Software",
                        locationCity: "Mumbai",
                        dpiitRecognized: false
                    }
                }
            }
        });
        console.log("[Routes] Default user initialized:", user.email);
    }
}
// Ensure default user is seeded
ensureDefaultUser().catch(err => console.error("Error seeding default user:", err));
// ==========================================
// AUTHENTICATION & PROFILE
// ==========================================
// Get user profile
exports.router.get("/auth/profile", async (req, res) => {
    try {
        const email = req.query.email || DEFAULT_USER_EMAIL;
        const user = await prisma.user.findUnique({
            where: { email },
            include: { profile: true }
        });
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }
        res.json(user);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Update profile
exports.router.post("/auth/profile", async (req, res) => {
    try {
        const email = req.body.email || DEFAULT_USER_EMAIL;
        const { founderName, startupName, sector, stage, locationCity, dpiitRecognized, dpiitNumber, role } = req.body;
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user)
            return res.status(404).json({ error: "User not found" });
        // Update role if changed
        if (role) {
            await prisma.user.update({
                where: { email },
                data: { role: role }
            });
        }
        const profile = await prisma.profile.upsert({
            where: { userId: user.id },
            update: {
                founderName,
                startupName,
                sector,
                stage: stage,
                locationCity,
                dpiitRecognized: !!dpiitRecognized,
                dpiitNumber
            },
            create: {
                userId: user.id,
                founderName,
                startupName,
                sector,
                stage: stage,
                locationCity,
                dpiitRecognized: !!dpiitRecognized,
                dpiitNumber
            }
        });
        res.json({ message: "Profile updated successfully", profile });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// ==========================================
// SCHEMES DIRECTORY (SEARCH & FILTERS)
// ==========================================
exports.router.get("/schemes", async (req, res) => {
    try {
        const { search, category, stage, sector, dpiitOnly } = req.query;
        let schemes = await prisma.scheme.findMany();
        let queryVector = null;
        if (search && search.trim()) {
            try {
                console.log(`[Search API] Generating search vector for: "${search}"`);
                queryVector = await (0, embeddings_1.getEmbedding)(search);
            }
            catch (err) {
                console.warn("[Search API Warning] Vector generation failed, falling back to keyword search:", err);
            }
        }
        let schemesWithScore = schemes.map(s => {
            let similarityScore = 0;
            if (queryVector && s.embedding) {
                try {
                    const vector = JSON.parse(s.embedding);
                    similarityScore = (0, embeddings_1.cosineSimilarity)(queryVector, vector);
                }
                catch (e) {
                    console.error(`[Search API Error] Failed to parse vector for scheme: ${s.title}`);
                }
            }
            else if (search) {
                // Fallback text match score
                const q = search.toLowerCase();
                const inTitle = s.title.toLowerCase().includes(q) ? 1.0 : 0;
                const inDesc = s.description.toLowerCase().includes(q) ? 0.5 : 0;
                similarityScore = inTitle + inDesc;
            }
            const { embedding, ...cleanScheme } = s;
            return {
                ...cleanScheme,
                similarityScore
            };
        });
        if (search) {
            schemesWithScore.sort((a, b) => b.similarityScore - a.similarityScore);
            if (queryVector) {
                schemesWithScore = schemesWithScore.filter(s => s.similarityScore > 0.15);
            }
        }
        if (category && category !== "All" && category !== "ALL") {
            schemesWithScore = schemesWithScore.filter(s => s.category.toUpperCase() === category.toUpperCase());
        }
        if (stage) {
            schemesWithScore = schemesWithScore.filter(s => {
                const stages = s.targetStages.split(",").map(x => x.trim().toUpperCase());
                return stages.includes(stage.toUpperCase()) || stages.includes("ALL");
            });
        }
        if (sector) {
            schemesWithScore = schemesWithScore.filter(s => {
                const sectors = s.targetSectors.split(",").map(x => x.trim().toUpperCase());
                return sectors.includes(sector.toUpperCase()) || sectors.includes("ALL");
            });
        }
        if (dpiitOnly === "true") {
            schemesWithScore = schemesWithScore.filter(s => s.isDpiitRequired);
        }
        const finalResult = search ? schemesWithScore.slice(0, 10) : schemesWithScore;
        res.json(finalResult);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get scheme by ID
exports.router.get("/schemes/:id", async (req, res) => {
    try {
        const scheme = await prisma.scheme.findUnique({
            where: { id: req.params.id }
        });
        if (!scheme)
            return res.status(404).json({ error: "Scheme not found" });
        res.json(scheme);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// ==========================================
// INCUBATORS DIRECTORY
// ==========================================
exports.router.get("/incubators", async (req, res) => {
    try {
        const { city, search } = req.query;
        let incubators = await prisma.incubator.findMany();
        let queryVector = null;
        if (search && search.trim()) {
            try {
                console.log(`[Search API] Generating incubator search vector for: "${search}"`);
                queryVector = await (0, embeddings_1.getEmbedding)(search);
            }
            catch (err) {
                console.warn("[Search API Warning] Incubator vector generation failed, falling back to keyword search:", err);
            }
        }
        let incubatorsWithScore = incubators.map(i => {
            let similarityScore = 0;
            if (queryVector && i.embedding) {
                try {
                    const vector = JSON.parse(i.embedding);
                    similarityScore = (0, embeddings_1.cosineSimilarity)(queryVector, vector);
                }
                catch (e) {
                    console.error(`[Search API Error] Failed to parse vector for incubator: ${i.name}`);
                }
            }
            else if (search) {
                const q = search.toLowerCase();
                const inName = i.name.toLowerCase().includes(q) ? 1.0 : 0;
                const inOrg = i.organization.toLowerCase().includes(q) ? 0.5 : 0;
                similarityScore = inName + inOrg;
            }
            const { embedding, ...cleanIncubator } = i;
            return {
                ...cleanIncubator,
                similarityScore
            };
        });
        if (search) {
            incubatorsWithScore.sort((a, b) => b.similarityScore - a.similarityScore);
            if (queryVector) {
                incubatorsWithScore = incubatorsWithScore.filter(i => i.similarityScore > 0.15);
            }
        }
        if (city) {
            incubatorsWithScore = incubatorsWithScore.filter(i => i.locationCity.toLowerCase() === city.toLowerCase());
        }
        res.json(incubatorsWithScore);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// ==========================================
// STARTUP CART
// ==========================================
// Get user cart items
exports.router.get("/cart", async (req, res) => {
    try {
        const email = req.query.email || DEFAULT_USER_EMAIL;
        const user = await prisma.user.findUnique({
            where: { email },
            include: { cartItems: true }
        });
        if (!user)
            return res.status(404).json({ error: "User not found" });
        // Populate actual details for schemes and incubators
        const populatedItems = await Promise.all(user.cartItems.map(async (item) => {
            let details = null;
            if (item.itemType === "SCHEME") {
                details = await prisma.scheme.findUnique({ where: { id: item.itemId } });
            }
            else {
                details = await prisma.incubator.findUnique({ where: { id: item.itemId } });
            }
            return {
                ...item,
                details
            };
        }));
        res.json(populatedItems.filter(item => item.details !== null));
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Add item to cart
exports.router.post("/cart", async (req, res) => {
    try {
        const email = req.body.email || DEFAULT_USER_EMAIL;
        const { itemId, itemType } = req.body;
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user)
            return res.status(404).json({ error: "User not found" });
        // Avoid duplicate item in cart
        const existing = await prisma.cartItem.findFirst({
            where: { userId: user.id, itemId, itemType: itemType }
        });
        if (existing) {
            return res.status(400).json({ error: "Item already in cart" });
        }
        const cartItem = await prisma.cartItem.create({
            data: {
                userId: user.id,
                itemId,
                itemType: itemType
            }
        });
        res.json(cartItem);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Delete item from cart
exports.router.delete("/cart/:id", async (req, res) => {
    try {
        await prisma.cartItem.delete({
            where: { id: req.params.id }
        });
        res.json({ message: "Cart item deleted" });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// ==========================================
// APPLICATIONS & DEADLINES & COMPLIANCE
// ==========================================
// Get user applications
exports.router.get("/applications", async (req, res) => {
    try {
        const email = req.query.email || DEFAULT_USER_EMAIL;
        const user = await prisma.user.findUnique({
            where: { email },
            include: { applications: true }
        });
        if (!user)
            return res.status(404).json({ error: "User not found" });
        // Populate actual details for applications
        const populated = await Promise.all(user.applications.map(async (app) => {
            let details = null;
            if (app.entityType === "SCHEME") {
                details = await prisma.scheme.findUnique({ where: { id: app.entityId } });
            }
            else {
                details = await prisma.incubator.findUnique({ where: { id: app.entityId } });
            }
            return {
                ...app,
                details
            };
        }));
        res.json(populated.filter(x => x.details !== null));
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Create application tracks from Cart
exports.router.post("/applications/checkout", async (req, res) => {
    try {
        const email = req.body.email || DEFAULT_USER_EMAIL;
        const user = await prisma.user.findUnique({
            where: { email },
            include: { cartItems: true }
        });
        if (!user)
            return res.status(404).json({ error: "User not found" });
        const createdApps = [];
        for (const item of user.cartItems) {
            // Avoid duplicate application
            const existing = await prisma.application.findFirst({
                where: { userId: user.id, entityId: item.itemId, entityType: item.itemType }
            });
            if (!existing) {
                // Create draft application
                const app = await prisma.application.create({
                    data: {
                        userId: user.id,
                        entityType: item.itemType,
                        entityId: item.itemId,
                        status: "DRAFT"
                    }
                });
                createdApps.push(app);
                // Schedule mock compliance obligation if it's a seed fund scheme or tax exemption
                if (item.itemType === "SCHEME") {
                    const scheme = await prisma.scheme.findUnique({ where: { id: item.itemId } });
                    if (scheme) {
                        // E.g., Section 80IAC tax exemption or Mudra Loan
                        if (scheme.category === "TAX_BENEFIT") {
                            await prisma.complianceObligation.create({
                                data: {
                                    userId: user.id,
                                    applicationId: app.id,
                                    title: `Submit Section 80IAC annual progress report`,
                                    description: "Annual verification of DPIIT-recognized startup tax exemption. Upload compliance audit form.",
                                    dueDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year from now
                                }
                            });
                        }
                        else if (scheme.category === "SEED_FUND" || scheme.category === "LOAN") {
                            await prisma.complianceObligation.create({
                                data: {
                                    userId: user.id,
                                    applicationId: app.id,
                                    title: `Submit fund utilization certificate`,
                                    description: `Detailed report detailing expenditure under ${scheme.title}.`,
                                    dueDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000) // 6 months from now
                                }
                            });
                        }
                    }
                }
            }
        }
        // Clear cart items
        await prisma.cartItem.deleteMany({
            where: { userId: user.id }
        });
        res.json({ message: "Applications successfully checked out", applications: createdApps });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Update application status
exports.router.post("/applications/:id/status", async (req, res) => {
    try {
        const { status } = req.body; // DRAFT | APPLIED | APPROVED | REJECTED
        const updated = await prisma.application.update({
            where: { id: req.params.id },
            data: {
                status: status,
                appliedDate: status === "APPLIED" ? new Date() : undefined
            }
        });
        res.json(updated);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get Deadlines list
exports.router.get("/deadlines", async (req, res) => {
    try {
        const deadlines = await prisma.deadline.findMany({
            orderBy: { date: "asc" }
        });
        res.json(deadlines);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get Post-Funding Compliance Obligations
exports.router.get("/compliance", async (req, res) => {
    try {
        const email = req.query.email || DEFAULT_USER_EMAIL;
        const user = await prisma.user.findUnique({
            where: { email },
            include: { complianceObligations: { include: { application: true } } }
        });
        if (!user)
            return res.status(404).json({ error: "User not found" });
        // Populate entity details
        const populated = await Promise.all(user.complianceObligations.map(async (item) => {
            let details = null;
            if (item.application.entityType === "SCHEME") {
                details = await prisma.scheme.findUnique({ where: { id: item.application.entityId } });
            }
            else {
                details = await prisma.incubator.findUnique({ where: { id: item.application.entityId } });
            }
            return {
                ...item,
                entityDetails: details
            };
        }));
        res.json(populated);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Update compliance status
exports.router.post("/compliance/:id/status", async (req, res) => {
    try {
        const { status, documentUrl } = req.body; // PENDING | SUBMITTED | VERIFIED
        const updated = await prisma.complianceObligation.update({
            where: { id: req.params.id },
            data: {
                status: status,
                documentUrl
            }
        });
        res.json(updated);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
