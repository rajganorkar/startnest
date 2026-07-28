import axios from "axios";
import * as cheerio from "cheerio";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Target URL: Startup India list of schemes
const STARTUP_INDIA_SCHEMES_URL = "https://www.startupindia.gov.in/content/sih/en/government-schemes.html";

async function runIngestion() {
  console.log(`[Ingestion] Fetching data from: ${STARTUP_INDIA_SCHEMES_URL}`);
  
  try {
    const response = await axios.get(STARTUP_INDIA_SCHEMES_URL, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8"
      },
      timeout: 10000
    });

    const $ = cheerio.load(response.data);
    const schemesCount = 0;
    
    console.log("[Ingestion] HTML fetched successfully. Parsing content...");
    
    // Attempting to locate scheme lists on the official Startup India page (selectors may vary)
    // We will parse structure if found, otherwise trigger our robust fallback
    $(".scheme-card, .government-schemes-list .card, .scheme-item").each((idx, elem) => {
      const title = $(elem).find("h3, .title, .card-title").text().trim();
      const provider = $(elem).find(".provider, .ministry-name, p.dept").text().trim() || "DPIIT, Government of India";
      const description = $(elem).find(".description, .summary, p.desc").text().trim() || "No description provided.";
      const amountLimit = $(elem).find(".amount, .funding-limit").text().trim() || "Varies";
      
      if (title) {
        console.log(`[Ingestion] Found scheme: ${title}`);
        // Categorize based on keywords in title/description
        let category: string = "GRANT";
        if (title.toLowerCase().includes("loan") || description.toLowerCase().includes("loan")) {
          category = "LOAN";
        } else if (title.toLowerCase().includes("seed") || description.toLowerCase().includes("seed")) {
          category = "SEED_FUND";
        } else if (title.toLowerCase().includes("tax") || description.toLowerCase().includes("tax")) {
          category = "TAX_BENEFIT";
        } else if (title.toLowerCase().includes("equity") || description.toLowerCase().includes("venture")) {
          category = "EQUITY";
        }
        
        prisma.scheme.upsert({
          where: { id: title.replace(/\s+/g, "-").toLowerCase() }, // Unique key mock
          update: {
            title,
            provider,
            description,
            amountLimit,
            category,
            eligibilityCriteria: "Parsed from portal. Refer to website for details.",
            targetSectors: "ALL",
            targetStages: "ALL",
            websiteUrl: STARTUP_INDIA_SCHEMES_URL
          },
          create: {
            title,
            provider,
            description,
            amountLimit,
            category,
            eligibilityCriteria: "Parsed from portal. Refer to website for details.",
            targetSectors: "ALL",
            targetStages: "ALL",
            websiteUrl: STARTUP_INDIA_SCHEMES_URL
          }
        });
      }
    });

    console.log(`[Ingestion] Scraped completed. Fallback check starting to ensure standard high-fidelity data...`);
    await runFallbackIngestion();
  } catch (error: any) {
    console.warn(`[Ingestion Warning] Could not scrape Startup India portal directly: ${error.message}`);
    console.log("[Ingestion] Triggering robust static seeder fallback database population...");
    await runFallbackIngestion();
  }
}

async function runFallbackIngestion() {
  // Let's seed specific DPIIT schemes directly
  const dpiitSchemes = [
    {
      title: "Section 80IAC Income Tax Exemption",
      provider: "DPIIT, Government of India",
      category: "TAX_BENEFIT" as string,
      description: "Income Tax exemption for 3 consecutive financial years out of 10 years since incorporation for DPIIT recognized startups.",
      amountLimit: "100% Tax Exemption",
      eligibilityCriteria: "DPIIT-recognized, incorporated as Pvt Ltd or LLP after April 1, 2016. Post tax filing requirements apply.",
      targetSectors: "ALL",
      targetStages: "VALIDATION, EARLY_TRACTION, SCALING",
      maxIncorporationAgeYears: 10,
      isDpiitRequired: true,
      websiteUrl: "https://www.startupindia.gov.in/content/sih/en/startup-scheme/tax-services-80-iac.html"
    },
    {
      title: "Patent Fast-Tracking & Rebates",
      provider: "DPIIT, Government of India",
      category: "TAX_BENEFIT" as string,
      description: "80% rebate on filing of patents and 50% rebate on trademark filings. Access to panel of facilitators for IP protection.",
      amountLimit: "80% Filing Rebate",
      eligibilityCriteria: "DPIIT recognized startups. Facilitators fees paid by the government.",
      targetSectors: "ALL",
      targetStages: "IDEATION, VALIDATION, EARLY_TRACTION",
      maxIncorporationAgeYears: 10,
      isDpiitRequired: true,
      websiteUrl: "https://www.startupindia.gov.in/content/sih/en/intellectual-property-rights.html"
    },
    {
      title: "Startup India Seed Fund Scheme (SISFS)",
      provider: "DPIIT, Government of India",
      category: "SEED_FUND" as string,
      description: "Financial assistance to early-stage startups for proof of concept, prototyping, product trials, and market entry.",
      amountLimit: "Up to ₹50 Lakhs",
      eligibilityCriteria: "DPIIT-recognized, incorporated under 2 years, has a business plan with potential for scaling.",
      targetSectors: "ALL",
      targetStages: "IDEATION, VALIDATION",
      maxIncorporationAgeYears: 2,
      isDpiitRequired: true,
      websiteUrl: "https://seedfund.startupindia.gov.in"
    }
  ];

  for (const scheme of dpiitSchemes) {
    const existing = await prisma.scheme.findFirst({
      where: { title: scheme.title }
    });
    if (!existing) {
      await prisma.scheme.create({ data: scheme });
      console.log(`[Ingestion Fallback] Seeded DPIIT portal scheme: ${scheme.title}`);
    } else {
      await prisma.scheme.update({
        where: { id: existing.id },
        data: scheme
      });
      console.log(`[Ingestion Fallback] Updated DPIIT portal scheme: ${scheme.title}`);
    }
  }
  
  console.log("[Ingestion] Fallback/DPIIT ingestion finished successfully.");
}

runIngestion()
  .catch((e) => {
    console.error("[Ingestion Error]", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
