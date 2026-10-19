import { PrismaClient, ProductStatus, UserStatus } from "@prisma/client";
// Use Better Auth's own scrypt hasher so seeded passwords match what the auth
// API verifies at sign-in time. Any other algorithm produces an incompatible
// hash format and causes "Invalid credentials".
import { hashPassword } from "@better-auth/utils/password";
import { seedRolesAndPermissions } from "./seedRbac";
import { seedEmailTemplates } from "./seedEmailTemplates";

const prisma = new PrismaClient();

/**
 * Priyo Shop seed.
 *
 *   - Roles + permissions (idempotent).
 *   - The two primary shawl categories.
 *   - An initial DEMO catalogue (Product.isDemo = true) so the storefront has
 *     something to render. Demo products use local placeholder artwork under
 *     public/demo/, make no material/origin claims, and are always shown with
 *     a visible "Demo" badge. Remove them (or flip isDemo) from the admin
 *     panel once real products are added.
 *   - An optional admin account, created ONLY when SEED_ADMIN_EMAIL and
 *     SEED_ADMIN_PASSWORD are provided in the environment. No credentials are
 *     committed to the repository.
 *
 * Run: npx prisma db seed   (requires DATABASE_URL pointing at the target DB)
 */

interface DemoVariant {
  colour: string;
  code: string;
  image: string;
  quantity: number;
}

interface DemoProduct {
  slug: string;
  name: string;
  category: "kashmiri-shawls" | "wool-winter-shawls";
  price: number;
  compareAtPrice?: number;
  cost: number;
  /** Days ago the product was "created" — lets the demo data exercise New Arrivals. */
  createdDaysAgo: number;
  variants: DemoVariant[];
}

/** Colour key → Bengali display name (stored as the variant "Colour" attribute), SKU code and placeholder image. */
const COLOURS: Record<string, { bn: string; code: string; image: string }> = {
  Maroon: { bn: "মেরুন", code: "MAR", image: "/demo/shawl-maroon.svg" },
  Navy: { bn: "নেভি ব্লু", code: "NAV", image: "/demo/shawl-navy.svg" },
  Grey: { bn: "ধূসর", code: "GRY", image: "/demo/shawl-grey.svg" },
  Beige: { bn: "বেইজ", code: "BEI", image: "/demo/shawl-beige.svg" },
  Olive: { bn: "জলপাই", code: "OLV", image: "/demo/shawl-olive.svg" },
};

function variants(spec: Array<[string, number]>): DemoVariant[] {
  return spec.map(([key, quantity]) => ({ colour: COLOURS[key].bn, code: COLOURS[key].code, image: COLOURS[key].image, quantity }));
}

const DEMO_PRODUCTS: DemoProduct[] = [
  { slug: "demo-kashmiri-style-01", name: "ডেমো শাল ক১", category: "kashmiri-shawls", price: 450, compareAtPrice: 550, cost: 300, createdDaysAgo: 2, variants: variants([["Maroon", 20], ["Navy", 15]]) },
  { slug: "demo-kashmiri-style-02", name: "ডেমো শাল ক২", category: "kashmiri-shawls", price: 480, cost: 320, createdDaysAgo: 5, variants: variants([["Beige", 12], ["Olive", 0]]) },
  { slug: "demo-kashmiri-style-03", name: "ডেমো শাল ক৩", category: "kashmiri-shawls", price: 520, compareAtPrice: 650, cost: 350, createdDaysAgo: 9, variants: variants([["Maroon", 8], ["Grey", 10]]) },
  { slug: "demo-kashmiri-style-04", name: "ডেমো শাল ক৪", category: "kashmiri-shawls", price: 650, cost: 430, createdDaysAgo: 40, variants: variants([["Navy", 6], ["Beige", 9]]) },
  { slug: "demo-kashmiri-style-05", name: "ডেমো শাল ক৫", category: "kashmiri-shawls", price: 790, compareAtPrice: 950, cost: 520, createdDaysAgo: 60, variants: variants([["Olive", 5], ["Maroon", 7]]) },
  { slug: "demo-winter-01", name: "ডেমো শাল শ১", category: "wool-winter-shawls", price: 320, cost: 200, createdDaysAgo: 1, variants: variants([["Grey", 25], ["Navy", 18]]) },
  { slug: "demo-winter-02", name: "ডেমো শাল শ২", category: "wool-winter-shawls", price: 390, compareAtPrice: 450, cost: 250, createdDaysAgo: 4, variants: variants([["Beige", 14], ["Olive", 11]]) },
  { slug: "demo-winter-03", name: "ডেমো শাল শ৩", category: "wool-winter-shawls", price: 450, cost: 290, createdDaysAgo: 12, variants: variants([["Maroon", 10], ["Grey", 10]]) },
  { slug: "demo-winter-04", name: "ডেমো শাল শ৪", category: "wool-winter-shawls", price: 590, cost: 380, createdDaysAgo: 45, variants: variants([["Navy", 7], ["Olive", 4]]) },
  { slug: "demo-winter-05", name: "ডেমো শাল শ৫", category: "wool-winter-shawls", price: 720, compareAtPrice: 850, cost: 470, createdDaysAgo: 70, variants: variants([["Grey", 6], ["Beige", 6]]) },
];

const DEMO_DESCRIPTION =
  "এটি দোকানের ডিজাইন দেখার জন্য একটি ডেমো নমুনা পণ্য। এটি আসল পণ্য নয়, তাই কাপড়, মাপ বা উৎস সম্পর্কে কোনো তথ্য এখানে দেওয়া হয়নি।";

async function seedAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("   (skipped — set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to create an admin account)");
    return;
  }

  const superAdmin = await prisma.role.findUniqueOrThrow({ where: { name: "SUPER_ADMIN" } });
  const phone = process.env.SEED_ADMIN_PHONE?.trim() || "01700000000";
  const passwordHash = await hashPassword(password);

  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash, status: UserStatus.ACTIVE },
    create: { email, phone, name: "Priyo Shop Admin", passwordHash, status: UserStatus.ACTIVE, emailVerified: true },
  });
  await prisma.account.upsert({
    where: { id: `acc_${user.id}` },
    update: { password: passwordHash, accountId: user.id, providerId: "credential", userId: user.id },
    create: { id: `acc_${user.id}`, accountId: user.id, providerId: "credential", userId: user.id, password: passwordHash },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: user.id, roleId: superAdmin.id } },
    update: {},
    create: { userId: user.id, roleId: superAdmin.id },
  });
  console.log(`   admin account ready: ${email}`);
}

async function main() {
  console.log("🌱 Seeding Priyo Shop...");

  console.log("1. Roles and permissions");
  await seedRolesAndPermissions(prisma);

  console.log("2. Admin account");
  await seedAdmin();

  console.log("3. Email templates");
  await seedEmailTemplates(prisma);

  console.log("4. Categories");
  const kashmiri = await prisma.category.upsert({
    where: { slug: "kashmiri-shawls" },
    update: {},
    create: {
      name: "কাশ্মিরি শাল",
      slug: "kashmiri-shawls",
      description: "মহিলা ও পুরুষ—দুজনের জন্য শালের সংগ্রহ।",
      imageUrl: "/storefront/category-kashmiri.svg",
      position: 1,
    },
  });
  const winter = await prisma.category.upsert({
    where: { slug: "wool-winter-shawls" },
    update: {},
    create: {
      name: "উল ও শীতের শাল",
      slug: "wool-winter-shawls",
      description: "শীতের দিনের জন্য মহিলা ও পুরুষের শাল।",
      imageUrl: "/storefront/category-winter.svg",
      position: 2,
    },
  });
  const categoryIds = { "kashmiri-shawls": kashmiri.id, "wool-winter-shawls": winter.id };

  console.log("5. Demo products (isDemo = true)");
  for (const demo of DEMO_PRODUCTS) {
    const createdAt = new Date(Date.now() - demo.createdDaysAgo * 86_400_000);
    const existing = await prisma.product.findUnique({ where: { slug: demo.slug }, select: { id: true, isDemo: true } });
    if (existing) {
      if (!existing.isDemo) continue; // never touch a real product that happens to share a slug
      // Re-running the seed refreshes the wording of existing DEMO rows only.
      await prisma.product.update({
        where: { slug: demo.slug },
        data: { name: demo.name, description: DEMO_DESCRIPTION },
      });
      continue;
    }

    await prisma.product.create({
      data: {
        name: demo.name,
        slug: demo.slug,
        description: DEMO_DESCRIPTION,
        categoryId: categoryIds[demo.category],
        status: ProductStatus.ACTIVE,
        price: demo.price,
        compareAtPrice: demo.compareAtPrice ?? null,
        cost: demo.cost,
        isDemo: true,
        publishedAt: createdAt,
        createdAt,
        images: {
          create: demo.variants.slice(0, 1).map((variant, index) => ({
            url: variant.image,
            alt: `${demo.name} — ডেমো ছবি`,
            position: index,
          })),
        },
        variants: {
          create: demo.variants.map((variant, index) => ({
            sku: `${demo.slug.toUpperCase()}-${variant.code}`,
            name: variant.colour,
            attributes: { Colour: variant.colour },
            imageUrl: variant.image,
            isDefault: index === 0,
            position: index,
            inventory: { create: { quantity: variant.quantity, reorderLevel: 3 } },
          })),
        },
      },
    });
  }

  console.log("✅ Seed complete.");
}

main()
  .catch((error) => {
    console.error("❌ Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
