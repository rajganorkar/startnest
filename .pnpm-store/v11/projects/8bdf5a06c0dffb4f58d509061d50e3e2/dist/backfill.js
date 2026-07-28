"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const embeddings_1 = require("./embeddings");
const prisma = new client_1.PrismaClient();
async function backfill() {
    console.log("[Backfill] Starting database vector backfill process...");
    // 1. Backfill Schemes
    const schemes = await prisma.scheme.findMany();
    console.log(`[Backfill] Found ${schemes.length} schemes to process.`);
    for (const s of schemes) {
        // Construct rich text block for embedding representation
        const textToEmbed = `
      Title: ${s.title}
      Provider: ${s.provider}
      Category: ${s.category}
      Description: ${s.description}
      Eligibility: ${s.eligibilityCriteria}
      Sectors: ${s.targetSectors}
      Stages: ${s.targetStages}
    `.trim();
        console.log(`[Backfill] Generating embedding for Scheme: "${s.title}"...`);
        try {
            const vector = await (0, embeddings_1.getEmbedding)(textToEmbed);
            await prisma.scheme.update({
                where: { id: s.id },
                data: {
                    embedding: JSON.stringify(vector)
                }
            });
            console.log(`[Backfill] Scheme "${s.title}" successfully embedded.`);
        }
        catch (err) {
            console.error(`[Backfill Error] Failed to process Scheme "${s.title}":`, err.message);
        }
    }
    // 2. Backfill Incubators
    const incubators = await prisma.incubator.findMany();
    console.log(`[Backfill] Found ${incubators.length} incubators to process.`);
    for (const inc of incubators) {
        const textToEmbed = `
      Name: ${inc.name}
      Organization: ${inc.organization}
      City: ${inc.locationCity}
      Services: ${inc.services}
    `.trim();
        console.log(`[Backfill] Generating embedding for Incubator: "${inc.name}"...`);
        try {
            const vector = await (0, embeddings_1.getEmbedding)(textToEmbed);
            await prisma.incubator.update({
                where: { id: inc.id },
                data: {
                    embedding: JSON.stringify(vector)
                }
            });
            console.log(`[Backfill] Incubator "${inc.name}" successfully embedded.`);
        }
        catch (err) {
            console.error(`[Backfill Error] Failed to process Incubator "${inc.name}":`, err.message);
        }
    }
    console.log("[Backfill] Database vector backfill process completed successfully!");
}
backfill()
    .catch((e) => {
    console.error("[Backfill Error] Script failed:", e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
