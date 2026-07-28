"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getEmbedding = getEmbedding;
exports.cosineSimilarity = cosineSimilarity;
const transformers_1 = require("@xenova/transformers");
let extractor = null;
// Initialize the local feature-extraction pipeline singleton
async function getEmbedding(text) {
    try {
        if (!extractor) {
            console.log("[Embeddings] Initializing Xenova/all-MiniLM-L6-v2 local model...");
            extractor = await (0, transformers_1.pipeline)("feature-extraction", "Xenova/all-MiniLM-L6-v2");
            console.log("[Embeddings] Model loaded successfully.");
        }
        // Clean and truncate text to respect the token context window
        const cleanedText = text.replace(/\s+/g, " ").trim();
        const output = await extractor(cleanedText, {
            pooling: "mean",
            normalize: true
        });
        // Output is a Tensor; convert data property to array
        return Array.from(output.data);
    }
    catch (error) {
        console.error("[Embeddings] Error generating embedding:", error);
        throw error;
    }
}
// Calculate cosine similarity between two vectors
function cosineSimilarity(vecA, vecB) {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    if (vecA.length !== vecB.length) {
        console.warn(`[Embeddings Warning] Vector dimension mismatch: ${vecA.length} vs ${vecB.length}`);
        return 0;
    }
    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0)
        return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}
