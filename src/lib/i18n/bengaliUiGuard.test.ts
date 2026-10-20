import assert from "node:assert";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/**
 * Guard for the Bengali-first storefront (translation Stages 1-3).
 *
 * The customer-facing cart, product page, checkout, order-confirmation and auth
 * files were translated by hand. This test keeps them that way: it fails when a
 * previously translated English UI phrase comes back, or when a new English-only
 * label, placeholder, aria-label or JSX text line appears in those files.
 *
 * Not covered on purpose: the admin area (stays English), product/category data
 * from the database, district/upazila names, and server-side error text outside
 * these files. Brand names and format hints are allow-listed below.
 */

const ROOT = process.cwd();

const SCOPE_DIRS = [
  "src/components/cart",
  "src/components/checkout",
  "src/components/product-details",
  "src/components/auth",
  "src/app/cart",
  "src/app/checkout",
  "src/app/(auth)",
];

/** Files outside the scope directories that carry customer-facing copy. */
const SCOPE_FILES = [
  "src/components/home/product-card/ProductCardActions.tsx",
  "src/components/ui/QuantitySelector.tsx",
  "src/app/products/[slug]/page.tsx",
];

/** English phrases that were translated and must not return as UI text. */
const BANNED_PHRASES = [
  "Add to Cart",
  "Buy Now",
  "Proceed to Checkout",
  "Place Order",
  "Order Confirmed",
  "Order Summary",
  "Continue Shopping",
  "Browse Products",
  "Your cart is empty",
  "Shopping Cart",
  "Clear cart",
  "Contact Information",
  "Shipping Address",
  "Payment Method",
  "Delivery Method",
  "Stock Availability Changed",
  "Create Account",
  "Forgot password",
  "Remember me",
  "Show password",
  "Hide password",
  "Welcome back",
  "Back to login",
  "Out of Stock",
  "In Stock",
  "Customer Reviews",
  "Write a Review",
  "Recently Viewed",
  "Related Products",
  "Cash on Delivery",
  "Copy link",
];

/** Words/phrases that are legitimately English in UI text (brands, units, format hints). */
const ALLOWED_ENGLISH = [
  /^Priyo Shop$/i,
  /^PRIYO SHOP$/,
  /^WhatsApp$/,
  /^Messenger$/,
  /^Facebook$/,
  /^SSLCommerz$/,
  /^Stripe$/,
  /@/, // email placeholders such as you@example.com
  /^[0-9X +-]+$/, // numeric format hints such as 01XXXXXXXXX
];

/** Attributes whose string values are shown to (or read out to) customers. */
const UI_ATTRIBUTES = ["aria-label", "placeholder", "label", "title", "alt", "description", "subtitle", "submitLabel"];

function collectTsx(dir: string, out: string[]): void {
  const full = join(ROOT, dir);
  if (!existsSync(full)) return;
  for (const name of readdirSync(full)) {
    const path = join(full, name);
    if (statSync(path).isDirectory()) collectTsx(join(dir, name), out);
    else if (name.endsWith(".tsx") && !name.endsWith(".test.tsx")) out.push(path);
  }
}

export function listGuardedFiles(): string[] {
  const files: string[] = [];
  for (const dir of SCOPE_DIRS) collectTsx(dir, files);
  for (const file of SCOPE_FILES) {
    const path = join(ROOT, file);
    if (existsSync(path)) files.push(path);
  }
  return files;
}

/** Removes block and line comments so documentation prose is never scanned. */
export function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\w"'`])\/\/[^\n]*/g, "$1");
}

function hasBengali(text: string): boolean {
  return /[ঀ-৿]/.test(text);
}

function isAllowed(text: string): boolean {
  const trimmed = text.trim();
  return ALLOWED_ENGLISH.some((pattern) => pattern.test(trimmed));
}

/** True when the text contains an English word and no Bengali (after removing ${...} expressions). */
function isEnglishOnly(text: string): boolean {
  const literal = text.replace(/\$\{[^}]*\}/g, "").trim();
  if (!/[A-Za-z]{3,}/.test(literal)) return false;
  if (hasBengali(literal)) return false;
  return !isAllowed(literal);
}

export interface GuardFinding {
  file: string;
  line: number;
  kind: "banned-phrase" | "english-attribute" | "english-text";
  text: string;
}

/** Scans one file's source and returns every English-UI finding. Exported so the test can prove it detects regressions. */
export function scanSource(file: string, source: string): GuardFinding[] {
  const findings: GuardFinding[] = [];
  const lines = stripComments(source).split("\n");
  const attributePattern = new RegExp(
    `(?:${UI_ATTRIBUTES.join("|")})=(?:"([^"]*)"|\\{\`([^\`]*)\`\\}|\\{"([^"]*)"\\})`,
    "g",
  );

  lines.forEach((line, index) => {
    const lineNo = index + 1;

    for (const phrase of BANNED_PHRASES) {
      if (line.includes(phrase)) findings.push({ file, line: lineNo, kind: "banned-phrase", text: phrase });
    }

    let match: RegExpExecArray | null;
    attributePattern.lastIndex = 0;
    while ((match = attributePattern.exec(line)) !== null) {
      const value = match[1] ?? match[2] ?? match[3] ?? "";
      if (isEnglishOnly(value)) findings.push({ file, line: lineNo, kind: "english-attribute", text: value });
    }

    // A JSX text line: starts with a capital letter, only words/spaces/basic punctuation, no code symbols.
    const text = line.trim();
    if (/^[A-Z][A-Za-z]*(?:[ /&'-][A-Za-z]+)*[.!?…:]?$/.test(text) && isEnglishOnly(text)) {
      findings.push({ file, line: lineNo, kind: "english-text", text });
    }
  });

  return findings;
}

export function runBengaliUiGuardTests() {
  console.log("=== BENGALI UI GUARD REGRESSION TESTS ===");

  // 1. The scan scope exists and is non-trivial (guards against a silently empty glob)
  const files = listGuardedFiles();
  {
    assert.ok(files.length >= 40, `expected at least 40 guarded files, found ${files.length}`);
    console.log(`  ✅ PASS: 1. ${files.length} customer-facing files are guarded`);
  }

  // 2. No English UI phrases in the guarded files
  {
    const findings = files.flatMap((path) => scanSource(relative(ROOT, path), readFileSync(path, "utf8")));
    assert.strictEqual(
      findings.length,
      0,
      "English UI text found in translated files:\n" +
        findings.map((f) => `  ${f.file}:${f.line} [${f.kind}] ${f.text}`).join("\n"),
    );
    console.log("  ✅ PASS: 2. no English UI phrases, labels or text in the translated files");
  }

  // 3. The scanner itself detects each kind of regression (so a green run means something)
  {
    const phrase = scanSource("x.tsx", `<Button>Add to Cart</Button>`);
    assert.ok(phrase.some((f) => f.kind === "banned-phrase"), "banned phrase is detected");

    const attribute = scanSource("x.tsx", `<input placeholder="Search products" />`);
    assert.ok(attribute.some((f) => f.kind === "english-attribute"), "English attribute is detected");

    const aria = scanSource("x.tsx", "<button aria-label={`Remove ${name} from cart`} />");
    assert.ok(aria.some((f) => f.kind === "english-attribute"), "English template aria-label is detected");

    const jsx = scanSource("x.tsx", `<p>\n  Something went wrong\n</p>`);
    assert.ok(jsx.some((f) => f.kind === "english-text"), "English JSX text line is detected");

    const ok = scanSource(
      "x.tsx",
      [
        `<input placeholder="you@example.com" />`,
        `<button aria-label={\`\${name} কার্টে যোগ করুন\`} />`,
        `<span>Priyo Shop</span>`,
        `// Add to Cart is only mentioned in a comment`,
        `/* Buy Now */`,
        `<p>আপনার কার্টে কোনো পণ্য নেই</p>`,
      ].join("\n"),
    );
    assert.strictEqual(ok.length, 0, "Bengali text, brand names, email hints and comments are not flagged");
    console.log("  ✅ PASS: 3. scanner detects regressions and ignores allowed text");
  }

  // 4. The removed placeholder social buttons stay removed
  {
    assert.ok(
      !existsSync(join(ROOT, "src/components/auth/SocialLoginButtons.tsx")),
      "SocialLoginButtons.tsx must not come back without a real OAuth integration",
    );
    for (const form of ["src/components/auth/LoginForm.tsx", "src/components/auth/RegisterForm.tsx"]) {
      assert.ok(
        !readFileSync(join(ROOT, form), "utf8").includes("SocialLoginButtons"),
        `${form} must not render social sign-in buttons`,
      );
    }
    console.log("  ✅ PASS: 4. placeholder Google/Facebook buttons stay removed");
  }

  console.log("=== BENGALI UI GUARD TESTS PASSED ===");
}
