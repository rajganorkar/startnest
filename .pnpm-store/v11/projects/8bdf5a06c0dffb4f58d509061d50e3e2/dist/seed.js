"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    console.log("Starting DB seeding...");
    // Clear existing data
    await prisma.scheme.deleteMany({});
    await prisma.incubator.deleteMany({});
    await prisma.deadline.deleteMany({});
    console.log("Cleared old database records.");
    // 1. Seed Schemes (Matching mockup cards)
    const schemes = [
        {
            title: "Women Entrepreneurship Scheme (WES)",
            provider: "Government of India",
            category: "GRANT",
            description: "Financial assistance and grants designed specifically to promote, mentor, and fund business ideas started by female entrepreneurs.",
            amountLimit: "Up to ₹25 Lakhs",
            interestRate: null,
            eligibilityCriteria: "Min 51% shareholding by women, business age under 5 years, applicable for early stage.",
            targetSectors: "ALL",
            targetStages: "IDEATION, VALIDATION, EARLY_TRACTION",
            maxIncorporationAgeYears: 5,
            isDpiitRequired: false,
            websiteUrl: "https://www.startupindia.gov.in"
        },
        {
            title: "Mudra Loan",
            provider: "Ministry of Finance",
            category: "LOAN",
            description: "Collateral-free business loans under Pradhan Mantri Mudra Yojana (PMMY) categorized as Shishu, Kishor, and Tarun depending on the funding scale.",
            amountLimit: "Up to ₹10 Lakhs",
            interestRate: 8.50,
            eligibilityCriteria: "Micro, small, and medium businesses in non-farm sector, service providers, or traders.",
            targetSectors: "ALL",
            targetStages: "VALIDATION, EARLY_TRACTION, SCALING",
            maxIncorporationAgeYears: 10,
            isDpiitRequired: false,
            websiteUrl: "https://www.mudra.org.in"
        },
        {
            title: "Startup India Recognition (DPIIT)",
            provider: "DPIIT, Government of India",
            category: "TAX_BENEFIT",
            description: "Official DPIIT recognition certificate unlocking income tax exemption (Section 80-IAC) for 3 consecutive years, patent fast-tracking, self-compliance benefits, and access to public procurement lists.",
            amountLimit: "Tax Benefits & More",
            interestRate: null,
            eligibilityCriteria: "Incorporated as private limited company, partnership firm, or LLP. Incorporation age under 10 years, annual turnover under ₹100 Crores.",
            targetSectors: "ALL",
            targetStages: "VALIDATION, EARLY_TRACTION, SCALING",
            maxIncorporationAgeYears: 10,
            isDpiitRequired: true,
            websiteUrl: "https://www.startupindia.gov.in"
        },
        {
            title: "Stand-Up India Loan",
            provider: "SIDBI",
            category: "LOAN",
            description: "Credit facilities for establishing greenfield enterprises specifically for Scheduled Caste (SC), Scheduled Tribe (ST), and women entrepreneurs.",
            amountLimit: "Up to ₹1 Crore",
            interestRate: 7.50,
            eligibilityCriteria: "Must be a greenfield enterprise. For non-individual enterprises, at least 51% of shareholding must be held by SC/ST or woman entrepreneur.",
            targetSectors: "ALL",
            targetStages: "EARLY_TRACTION, SCALING",
            maxIncorporationAgeYears: 10,
            isDpiitRequired: false,
            websiteUrl: "https://www.standupmitra.in"
        },
        {
            title: "CGTMSE Loan",
            provider: "Government of India",
            category: "LOAN",
            description: "Credit Guarantee Fund Trust for Micro and Small Enterprises provides collateral-free credit facilities to promote self-employment.",
            amountLimit: "Up to ₹2 Crore",
            interestRate: null,
            eligibilityCriteria: "New and existing MSMEs in manufacturing or service activity, excluding retail trade, educational institutions, and agriculture.",
            targetSectors: "Manufacturing, IT, Services",
            targetStages: "EARLY_TRACTION, SCALING",
            maxIncorporationAgeYears: 10,
            isDpiitRequired: false,
            websiteUrl: "https://www.cgtmse.in"
        },
        {
            title: "Women Entrepreneur Loan",
            provider: "Various Banks",
            category: "LOAN",
            description: "Concessional interest rate business loans specifically created for women-led startups to encourage self-sustainability.",
            amountLimit: "Up to ₹25 Lakhs",
            interestRate: 8.00,
            eligibilityCriteria: "Proprietary concern, partnership or private limited company in which female promoter holds 51% or higher equity.",
            targetSectors: "ALL",
            targetStages: "VALIDATION, EARLY_TRACTION",
            maxIncorporationAgeYears: 7,
            isDpiitRequired: false,
            websiteUrl: "https://www.startupindia.gov.in"
        },
        {
            title: "Startup India Seed Fund Scheme (SISFS)",
            provider: "DPIIT, Government of India",
            category: "SEED_FUND",
            description: "Seed funding for proof of concept, prototype development, product trials, market entry, and commercialization through approved incubators across India.",
            amountLimit: "Up to ₹50 Lakhs",
            interestRate: null,
            eligibilityCriteria: "DPIIT-recognized startup, incorporated not more than 2 years ago, must have a business idea with a viable market opportunity or technology integration.",
            targetSectors: "ALL",
            targetStages: "IDEATION, VALIDATION",
            maxIncorporationAgeYears: 2,
            isDpiitRequired: true,
            websiteUrl: "https://seedfund.startupindia.gov.in"
        }
    ];
    for (const s of schemes) {
        await prisma.scheme.create({ data: s });
    }
    console.log(`Seeded ${schemes.length} schemes.`);
    // 2. Seed Incubators (Matching mockup "Explore Incubators Near You")
    const incubators = [
        {
            name: "Welingkar Incubation Centre",
            organization: "Welingkar Institute of Management, Mumbai",
            locationCity: "Mumbai",
            latitude: 19.0234,
            longitude: 72.8564,
            rating: 4.5,
            reviewsCount: 120,
            services: "Incubation Support, Mentorship, Networking, Seed Funding",
            websiteUrl: "https://www.welingkar.org"
        },
        {
            name: "SINE IIT Bombay",
            organization: "IIT Bombay",
            locationCity: "Mumbai",
            latitude: 19.1334,
            longitude: 72.9133,
            rating: 4.8,
            reviewsCount: 310,
            services: "Incubation Support, High-tech Lab Access, Deep Tech Mentorship, IP Filing",
            websiteUrl: "https://sineiitb.org"
        },
        {
            name: "NSRCEL IIM Bangalore",
            organization: "IIM Bangalore",
            locationCity: "Bangalore",
            latitude: 12.8950,
            longitude: 77.5996,
            rating: 4.7,
            reviewsCount: 450,
            services: "Mentorship, Venture Incubation, Corporate Collaborations, Scale-Up Guidance",
            websiteUrl: "https://www.nsrcel.org"
        },
        {
            name: "WeHub",
            organization: "Telangana Government, BKC Mumbai Outreach",
            locationCity: "Mumbai",
            latitude: 19.0607,
            longitude: 72.8634,
            rating: 4.6,
            reviewsCount: 95,
            services: "Incubation Support, Women Empowerment Networks, Seed Capital Access",
            websiteUrl: "https://wehub.telangana.gov.in"
        }
    ];
    for (const inc of incubators) {
        await prisma.incubator.create({ data: inc });
    }
    console.log(`Seeded ${incubators.length} incubators.`);
    // 3. Seed Deadlines (Matching mockup "Upcoming Deadlines")
    const deadlines = [
        {
            title: "Startup India Seed Fund",
            description: "DPIIT Seed Fund Application deadline for approved incubators batch of Q3.",
            date: new Date("2026-10-15T23:59:59"),
            entityType: "SCHEME"
        },
        {
            title: "National Startup Awards",
            description: "Annual Awards by Government of India celebrating innovative high-impact startups.",
            date: new Date("2026-10-30T23:59:59"),
            entityType: "GENERAL"
        },
        {
            title: "Smart India Hackathon Registration",
            description: "Platform for student entrepreneurs solving public sector problem statements.",
            date: new Date("2026-11-10T23:59:59"),
            entityType: "GENERAL"
        }
    ];
    for (const d of deadlines) {
        await prisma.deadline.create({ data: d });
    }
    console.log(`Seeded ${deadlines.length} deadlines.`);
    console.log("Seeding complete successfully!");
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
