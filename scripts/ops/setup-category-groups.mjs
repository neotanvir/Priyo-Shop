#!/usr/bin/env node
// Sets up broad category groups and assigns child categories.
// Safe and idempotent. Run with --dry-run (or omit --apply) to print the plan without modifying data.
//
// Usage:
//   node scripts/ops/setup-category-groups.mjs [--dry-run]
//   node scripts/ops/setup-category-groups.mjs --apply
//   node scripts/ops/setup-category-groups.mjs --live --apply
import { PrismaClient } from "@prisma/client";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

if (!process.env.DATABASE_URL) {
  console.error("❌ Refusing: DATABASE_URL is not set.");
  process.exit(1);
}

const url = new URL(process.env.DATABASE_URL);
const isLocal = ["127.0.0.1", "localhost", "::1"].includes(url.hostname);
const dbName = url.pathname.replace(/^\//, "");
const isLive = process.argv.includes("--live");
const isApply = process.argv.includes("--apply");
const isDryRun = process.argv.includes("--dry-run") || !isApply;

if (!isLocal && !isLive) {
  console.error(`❌ Refusing: DATABASE_URL host "${url.hostname}" is not local. Pass --live to allow.`);
  process.exit(2);
}

if (!isLocal && isLive) {
  console.warn("⚠️  =======================================================");
  console.warn(`⚠️  WARNING: Running against REMOTE database: "${dbName}" (${url.hostname})`);
  console.warn("⚠️  =======================================================\n");
}

if (isDryRun) {
  console.log(`ℹ️  Running in DRY-RUN mode against database "${dbName}" (${url.hostname}). No changes will be applied.\n`);
} else {
  console.log(`🚀 Applying category setup against database "${dbName}" (${url.hostname})...\n`);
}

const BROAD_CATEGORIES = [
  {
    slug: "winter-shawls",
    name: "শীতের শাল",
    description: "কাশ্মিরি, পশমিনা এবং শীতের আরামদায়ক শাল",
    position: 1,
    children: ["kashmirishawl", "kashmiri-shawls", "pashmina-shawl", "wool-shawl", "wool-winter-shawls"],
  },
  {
    slug: "cotton-lightweight-shawls",
    name: "সুতি ও হালকা শাল",
    description: "দৈনন্দিন ব্যবহারের সুতি ও হালকা ওজনের শাল",
    position: 2,
    children: ["cotton-shawl", "viscose-shawl"],
  },
  {
    slug: "designer-party-shawls",
    name: "ডিজাইনার ও পার্টি শাল",
    description: "উৎসব ও অনুষ্ঠানের জন্য সিল্ক ও ভেলভেট শাল",
    position: 3,
    children: ["silk-shawl", "velvet-shawl"],
  },
  {
    slug: "handmade-traditional-shawls",
    name: "হ্যান্ডমেড ও ঐতিহ্যবাহী শাল",
    description: "খাদি, কুশিকাটা ও ঐতিহ্যবাহী জামদানি ডিজাইনের শাল",
    position: 4,
    children: ["khadi-shawl", "kushikata-shawl", "kushikatashawl", "jamdani-style-shawl"],
  },
];

const prisma = new PrismaClient();

async function main() {
  try {
    const existingCategories = await prisma.category.findMany({
      where: { deletedAt: null },
      select: { id: true, slug: true, name: true, parentId: true, position: true },
    });
    const bySlug = new Map(existingCategories.map((c) => [c.slug, c]));

    let broadCreated = 0;
    let broadExisting = 0;
    let childrenLinked = 0;
    let childrenAlreadyLinked = 0;
    let childrenSkipped = 0;

    for (const broadDef of BROAD_CATEGORIES) {
      console.log(`\n📁 Broad category: "${broadDef.name}" (${broadDef.slug})`);
      let broadRow = bySlug.get(broadDef.slug);

      if (!broadRow) {
        if (isDryRun) {
          console.log(`  [PLAN] Create broad category: "${broadDef.name}" (${broadDef.slug})`);
          broadRow = { id: `mock-${broadDef.slug}`, slug: broadDef.slug, name: broadDef.name, parentId: null };
        } else {
          broadRow = await prisma.category.create({
            data: {
              slug: broadDef.slug,
              name: broadDef.name,
              description: broadDef.description,
              position: broadDef.position,
              parentId: null,
            },
          });
          console.log(`  ✅ Created broad category: "${broadDef.name}" (${broadDef.slug})`);
        }
        broadCreated += 1;
      } else {
        console.log(`  [OK] Broad category already exists (id: ${broadRow.id})`);
        broadExisting += 1;
      }

      for (const childSlug of broadDef.children) {
        const childRow = bySlug.get(childSlug);
        if (!childRow) {
          console.log(`  [SKIP] Child slug not found in database: "${childSlug}"`);
          childrenSkipped += 1;
          continue;
        }

        if (childRow.parentId === broadRow.id) {
          console.log(`  [OK] "${childRow.name}" (${childSlug}) already linked to "${broadDef.name}"`);
          childrenAlreadyLinked += 1;
        } else {
          if (isDryRun) {
            console.log(`  [PLAN] Link "${childRow.name}" (${childSlug}) -> parent "${broadDef.name}" (${broadDef.slug})`);
          } else {
            await prisma.category.update({
              where: { id: childRow.id },
              data: { parentId: broadRow.id },
            });
            console.log(`  ✅ Linked "${childRow.name}" (${childSlug}) -> parent "${broadDef.name}"`);
          }
          childrenLinked += 1;
        }
      }
    }

    console.log("\n=======================================================");
    console.log("  CATEGORY SETUP SUMMARY");
    console.log("=======================================================");
    console.log(`Broad categories:  ${broadCreated} to create, ${broadExisting} existing`);
    console.log(`Child categories:  ${childrenLinked} to link, ${childrenAlreadyLinked} already linked, ${childrenSkipped} skipped (not in DB)`);
    console.log("=======================================================\n");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("❌ Error running setup-category-groups:", err);
  process.exit(1);
});
