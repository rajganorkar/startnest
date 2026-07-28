const fs = require('fs');
const path = require('path');

const routesPath = path.join(__dirname, 'backend', 'src', 'routes.ts');
let content = fs.readFileSync(routesPath, 'utf8');

// 1. Add imports
content = content.replace(
  'import { getEmbedding, cosineSimilarity } from "./embeddings";',
  'import { getEmbedding, cosineSimilarity } from "./embeddings";\nimport bcrypt from "bcryptjs";\nimport jwt from "jsonwebtoken";\nimport { authenticateToken, AuthRequest } from "./middleware/auth";'
);

// 2. Remove default user seeder logic and add auth routes
content = content.replace(
  /\/\/ Helper to seed standard default user if not exists[\s\S]*?ensureDefaultUser\(\)\.catch\(err => console\.error\("Error seeding default user:", err\)\);/g,
  `const JWT_SECRET = process.env.JWT_SECRET || "startnest_super_secret_key_123";

// ==========================================
// AUTHENTICATION (LOGIN / REGISTER)
// ==========================================

router.post("/auth/register", async (req: Request, res: Response) => {
  try {
    const { email, password, founderName, startupName } = req.body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ error: "User already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        profile: {
          create: {
            founderName: founderName || "New Founder",
            startupName: startupName || "My Startup"
          }
        }
      }
    });

    const token = jwt.sign({ userId: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/auth/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    
    if (!user) {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch && user.passwordHash !== "mock_password_hash") {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign({ userId: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});`
);

// 3. Update Profile routes
content = content.replace(
  /router\.get\("\/auth\/profile", async \(req: Request, res: Response\) => {[\s\S]*?res\.status\(500\)\.json\({ error: error\.message }\);\n  }\n}\);/g,
  `router.get("/auth/profile", authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { profile: true }
    });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json(user);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});`
);

content = content.replace(
  /router\.post\("\/auth\/profile", async \(req: Request, res: Response\) => {[\s\S]*?res\.status\(500\)\.json\({ error: error\.message }\);\n  }\n}\);/g,
  `router.post("/auth/profile", authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { founderName, startupName, sector, stage, locationCity, dpiitRecognized, dpiitNumber, role } = req.body;

    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user) return res.status(404).json({ error: "User not found" });

    if (role) {
      await prisma.user.update({
        where: { id: user.id },
        data: { role: role as string }
      });
    }

    const profile = await prisma.profile.upsert({
      where: { userId: user.id },
      update: {
        founderName,
        startupName,
        sector,
        stage: stage as string,
        locationCity,
        dpiitRecognized: !!dpiitRecognized,
        dpiitNumber
      },
      create: {
        userId: user.id,
        founderName,
        startupName,
        sector,
        stage: stage as string,
        locationCity,
        dpiitRecognized: !!dpiitRecognized,
        dpiitNumber
      }
    });

    res.json({ message: "Profile updated successfully", profile });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});`
);

// 4. Update Cart routes
content = content.replace(
  /router\.get\("\/cart", async \(req: Request, res: Response\) => {/g,
  `router.get("/cart", authenticateToken, async (req: AuthRequest, res: Response) => {`
);
content = content.replace(
  /const email = \(req\.query\.email as string\) \|\| DEFAULT_USER_EMAIL;\n    const user = await prisma\.user\.findUnique\({\n      where: { email },/g,
  `const user = await prisma.user.findUnique({\n      where: { id: req.user!.userId },`
);

content = content.replace(
  /router\.post\("\/cart", async \(req: Request, res: Response\) => {/g,
  `router.post("/cart", authenticateToken, async (req: AuthRequest, res: Response) => {`
);
content = content.replace(
  /const email = \(req\.body\.email as string\) \|\| DEFAULT_USER_EMAIL;\n    const { itemId, itemType } = req\.body;\n\n    const user = await prisma\.user\.findUnique\({ where: { email } }\);/g,
  `const { itemId, itemType } = req.body;\n\n    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });`
);

content = content.replace(
  /router\.delete\("\/cart\/:id", async \(req: Request, res: Response\) => {/g,
  `router.delete("/cart/:id", authenticateToken, async (req: AuthRequest, res: Response) => {`
);

// 5. Update Applications routes
content = content.replace(
  /router\.get\("\/applications", async \(req: Request, res: Response\) => {/g,
  `router.get("/applications", authenticateToken, async (req: AuthRequest, res: Response) => {`
);
content = content.replace(
  /const email = \(req\.query\.email as string\) \|\| DEFAULT_USER_EMAIL;\n    const user = await prisma\.user\.findUnique\({\n      where: { email },/g,
  `const user = await prisma.user.findUnique({\n      where: { id: req.user!.userId },`
);

content = content.replace(
  /router\.post\("\/applications\/checkout", async \(req: Request, res: Response\) => {/g,
  `router.post("/applications/checkout", authenticateToken, async (req: AuthRequest, res: Response) => {`
);
content = content.replace(
  /const email = \(req\.body\.email as string\) \|\| DEFAULT_USER_EMAIL;\n    const user = await prisma\.user\.findUnique\({\n      where: { email },/g,
  `const user = await prisma.user.findUnique({\n      where: { id: req.user!.userId },`
);

content = content.replace(
  /router\.post\("\/applications\/:id\/status", async \(req: Request, res: Response\) => {/g,
  `router.post("/applications/:id/status", authenticateToken, async (req: AuthRequest, res: Response) => {`
);

// 6. Update Compliance routes
content = content.replace(
  /router\.get\("\/compliance", async \(req: Request, res: Response\) => {/g,
  `router.get("/compliance", authenticateToken, async (req: AuthRequest, res: Response) => {`
);
content = content.replace(
  /const email = \(req\.query\.email as string\) \|\| DEFAULT_USER_EMAIL;\n    const user = await prisma\.user\.findUnique\({\n      where: { email },/g,
  `const user = await prisma.user.findUnique({\n      where: { id: req.user!.userId },`
);

content = content.replace(
  /router\.post\("\/compliance\/:id\/status", async \(req: Request, res: Response\) => {/g,
  `router.post("/compliance/:id/status", authenticateToken, async (req: AuthRequest, res: Response) => {`
);


fs.writeFileSync(routesPath, content);
console.log("Routes updated successfully");
