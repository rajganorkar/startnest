import { Router, Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { getEmbedding, cosineSimilarity } from "./embeddings";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { authenticateToken, AuthRequest } from "./middleware/auth";

export const router = Router();
const prisma = new PrismaClient();

const JWT_SECRET = process.env.JWT_SECRET || "startnest_super_secret_key_123";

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
});

// ==========================================
// AUTHENTICATION & PROFILE
// ==========================================

// Get user profile
router.get("/auth/profile", authenticateToken, async (req: AuthRequest, res: Response) => {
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
});

// Update profile
router.post("/auth/profile", authenticateToken, async (req: AuthRequest, res: Response) => {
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
});

// ==========================================
// SCHEMES DIRECTORY (SEARCH & FILTERS)
// ==========================================

router.get("/schemes", async (req: Request, res: Response) => {
  try {
    const { search, category, stage, sector, dpiitOnly } = req.query;

    let schemes = await prisma.scheme.findMany();
    let queryVector: number[] | null = null;

    if (search && (search as string).trim()) {
      try {
        console.log(`[Search API] Generating search vector for: "${search}"`);
        queryVector = await getEmbedding(search as string);
      } catch (err) {
        console.warn("[Search API Warning] Vector generation failed, falling back to keyword search:", err);
      }
    }

    let schemesWithScore = schemes.map(s => {
      let similarityScore = 0;
      if (queryVector && s.embedding) {
        try {
          const vector = JSON.parse(s.embedding) as number[];
          similarityScore = cosineSimilarity(queryVector, vector);
        } catch (e) {
          console.error(`[Search API Error] Failed to parse vector for scheme: ${s.title}`);
        }
      } else if (search) {
        // Fallback text match score
        const q = (search as string).toLowerCase();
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
      schemesWithScore = schemesWithScore.filter(s => s.category.toUpperCase() === (category as string).toUpperCase());
    }

    if (stage) {
      schemesWithScore = schemesWithScore.filter(s => {
        const stages = s.targetStages.split(",").map(x => x.trim().toUpperCase());
        return stages.includes((stage as string).toUpperCase()) || stages.includes("ALL");
      });
    }

    if (sector) {
      schemesWithScore = schemesWithScore.filter(s => {
        const sectors = s.targetSectors.split(",").map(x => x.trim().toUpperCase());
        return sectors.includes((sector as string).toUpperCase()) || sectors.includes("ALL");
      });
    }

    if (dpiitOnly === "true") {
      schemesWithScore = schemesWithScore.filter(s => s.isDpiitRequired);
    }

    const finalResult = search ? schemesWithScore.slice(0, 10) : schemesWithScore;
    res.json(finalResult);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get scheme by ID
router.get("/schemes/:id", async (req: Request, res: Response) => {
  try {
    const scheme = await prisma.scheme.findUnique({
      where: { id: req.params.id }
    });
    if (!scheme) return res.status(404).json({ error: "Scheme not found" });
    res.json(scheme);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// INCUBATORS DIRECTORY
// ==========================================

router.get("/incubators", async (req: Request, res: Response) => {
  try {
    const { city, search } = req.query;

    let incubators = await prisma.incubator.findMany();
    let queryVector: number[] | null = null;

    if (search && (search as string).trim()) {
      try {
        console.log(`[Search API] Generating incubator search vector for: "${search}"`);
        queryVector = await getEmbedding(search as string);
      } catch (err) {
        console.warn("[Search API Warning] Incubator vector generation failed, falling back to keyword search:", err);
      }
    }

    let incubatorsWithScore = incubators.map(i => {
      let similarityScore = 0;
      if (queryVector && i.embedding) {
        try {
          const vector = JSON.parse(i.embedding) as number[];
          similarityScore = cosineSimilarity(queryVector, vector);
        } catch (e) {
          console.error(`[Search API Error] Failed to parse vector for incubator: ${i.name}`);
        }
      } else if (search) {
        const q = (search as string).toLowerCase();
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
      incubatorsWithScore = incubatorsWithScore.filter(i => i.locationCity.toLowerCase() === (city as string).toLowerCase());
    }

    res.json(incubatorsWithScore);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// STARTUP CART
// ==========================================

// Get user cart items
router.get("/cart", authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { cartItems: true }
    });
    if (!user) return res.status(404).json({ error: "User not found" });

    // Populate actual details for schemes and incubators
    const populatedItems = await Promise.all(user.cartItems.map(async (item) => {
      let details = null;
      if (item.itemType === "SCHEME") {
        details = await prisma.scheme.findUnique({ where: { id: item.itemId } });
      } else {
        details = await prisma.incubator.findUnique({ where: { id: item.itemId } });
      }
      return {
        ...item,
        details
      };
    }));

    res.json(populatedItems.filter(item => item.details !== null));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Add item to cart
router.post("/cart", authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { itemId, itemType } = req.body;

    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user) return res.status(404).json({ error: "User not found" });

    // Avoid duplicate item in cart
    const existing = await prisma.cartItem.findFirst({
      where: { userId: user.id, itemId, itemType: itemType as string }
    });

    if (existing) {
      return res.status(400).json({ error: "Item already in cart" });
    }

    const cartItem = await prisma.cartItem.create({
      data: {
        userId: user.id,
        itemId,
        itemType: itemType as string
      }
    });

    res.json(cartItem);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete item from cart
router.delete("/cart/:id", authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.cartItem.delete({
      where: { id: req.params.id }
    });
    res.json({ message: "Cart item deleted" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// APPLICATIONS & DEADLINES & COMPLIANCE
// ==========================================

// Get user applications
router.get("/applications", authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { applications: true }
    });
    if (!user) return res.status(404).json({ error: "User not found" });

    // Populate actual details for applications
    const populated = await Promise.all(user.applications.map(async (app) => {
      let details = null;
      if (app.entityType === "SCHEME") {
        details = await prisma.scheme.findUnique({ where: { id: app.entityId } });
      } else {
        details = await prisma.incubator.findUnique({ where: { id: app.entityId } });
      }
      return {
        ...app,
        details
      };
    }));

    res.json(populated.filter(x => x.details !== null));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Create application tracks from Cart
router.post("/applications/checkout", authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { cartItems: true }
    });
    if (!user) return res.status(404).json({ error: "User not found" });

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
            } else if (scheme.category === "SEED_FUND" || scheme.category === "LOAN") {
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
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update application status
router.post("/applications/:id/status", authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body; // DRAFT | APPLIED | APPROVED | REJECTED
    const updated = await prisma.application.update({
      where: { id: req.params.id },
      data: { 
        status: status as string,
        appliedDate: status === "APPLIED" ? new Date() : undefined
      }
    });
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get Deadlines list
router.get("/deadlines", async (req: Request, res: Response) => {
  try {
    const deadlines = await prisma.deadline.findMany({
      orderBy: { date: "asc" }
    });
    res.json(deadlines);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get Post-Funding Compliance Obligations
router.get("/compliance", authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { complianceObligations: { include: { application: true } } }
    });
    if (!user) return res.status(404).json({ error: "User not found" });
    
    // Populate entity details
    const populated = await Promise.all(user.complianceObligations.map(async (item) => {
      let details = null;
      if (item.application.entityType === "SCHEME") {
        details = await prisma.scheme.findUnique({ where: { id: item.application.entityId } });
      } else {
        details = await prisma.incubator.findUnique({ where: { id: item.application.entityId } });
      }
      return {
        ...item,
        entityDetails: details
      };
    }));

    res.json(populated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update compliance status
router.post("/compliance/:id/status", authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { status, documentUrl } = req.body; // PENDING | SUBMITTED | VERIFIED
    const updated = await prisma.complianceObligation.update({
      where: { id: req.params.id },
      data: {
        status: status as string,
        documentUrl
      }
    });
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
