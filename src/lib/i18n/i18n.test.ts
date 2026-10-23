import assert from "node:assert";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { EN_MESSAGES } from "./messages.en";
import { formatCount, translate } from "./translate";
import { isLocale, parseLocale } from "./locale";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) && !/\.test\./.test(name) ? [full] : [];
  });
}

const placeholders = (text: string) => (text.match(/\{\d+\}/g) ?? []).sort().join(",");

/** English/Bengali site language: lookup, fallbacks, placeholders and dictionary coverage. */
export function runI18nTests() {
  console.log("=== SITE LANGUAGE (BENGALI / ENGLISH) TESTS ===");

  // 1. Locale parsing: Bengali unless English is chosen.
  {
    assert.strictEqual(parseLocale(undefined), "bn");
    assert.strictEqual(parseLocale("fr"), "bn");
    assert.strictEqual(parseLocale("en"), "en");
    assert.ok(isLocale("bn") && isLocale("en") && !isLocale("EN"));
    console.log("  ✅ PASS: 1. locale defaults to Bengali; only bn and en are accepted");
  }

  // 2. Translation: Bengali stays as written, English is looked up, unknown text falls back.
  {
    assert.strictEqual(translate("bn", "কার্ট"), "কার্ট");
    assert.strictEqual(translate("en", "কার্ট"), "Cart");
    assert.strictEqual(translate("en", "এমন একটি লেখা যার অনুবাদ নেই"), "এমন একটি লেখা যার অনুবাদ নেই");
    assert.strictEqual(translate("en", "হ্যালো, {0}", { 0: "Tanvir" }), "Hello, Tanvir");
    assert.strictEqual(translate("bn", "হ্যালো, {0}", { 0: "Tanvir" }), "হ্যালো, Tanvir");
    assert.strictEqual(translate("en", "{0}টি পণ্য", { 0: 3 }), "3 products");
    assert.strictEqual(translate("en", "{0}টি পণ্য"), "{0} products", "an unfilled placeholder is left visible, never crashes");
    assert.strictEqual(formatCount("en", 1234), "1,234");
    assert.notStrictEqual(formatCount("bn", 1234), "1,234", "Bengali uses Bengali digits");
    console.log("  ✅ PASS: 2. lookup, fallback to Bengali, placeholders and digit formatting");
  }

  // 3. Every English entry keeps the same placeholders as its Bengali source.
  {
    const bad = Object.entries(EN_MESSAGES)
      .filter(([bn, en]) => placeholders(bn) !== placeholders(en))
      .map(([bn]) => bn.slice(0, 40));
    assert.deepStrictEqual(bad, [], `placeholder mismatch in: ${bad.join(" | ")}`);
    console.log("  ✅ PASS: 3. every English entry keeps its placeholders");
  }

  // 4. Coverage: every Bengali string passed to tr("...") in the storefront has an English entry.
  {
    const srcRoot = path.join(process.cwd(), "src");
    const missing = new Set<string>();
    let checked = 0;
    for (const file of sourceFiles(srcRoot)) {
      if (/[\\/]admin[\\/]|actions[\\/]admin|lib[\\/]admin/.test(file)) continue;
      // Examples inside comments (e.g. `tr("...")` in documentation) are not real lookups.
      const text = readFileSync(file, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "");
      for (const match of text.matchAll(/\btr\(\s*("(?:[^"\\\n]|\\.)*")/g)) {
        const key = JSON.parse(match[1]) as string;
        if (!/[ঀ-৿]/.test(key)) continue;
        checked += 1;
        if (!(key in EN_MESSAGES)) missing.add(`${path.relative(srcRoot, file)}: ${key.slice(0, 50)}`);
      }
    }
    assert.ok(checked > 200, "expected to find the storefront tr() calls");
    assert.deepStrictEqual([...missing], [], `strings without an English entry:\n${[...missing].join("\n")}`);
    console.log(`  ✅ PASS: 4. all ${checked} tr() strings in the storefront have an English entry`);
  }

  // 5. Wiring: the cookie-based language is read on the server and applied to <html lang>.
  {
    const layout = readFileSync(path.join(process.cwd(), "src", "app", "layout.tsx"), "utf8");
    assert.ok(/<html lang=\{locale\}>/.test(layout), "html lang must follow the visitor's language");
    assert.ok(/<LocaleProvider locale=\{locale\}>/.test(layout), "client components must receive the language");
    const header = readFileSync(path.join(process.cwd(), "src", "components", "layout", "HeaderActions.tsx"), "utf8");
    assert.ok(/<LanguageToggle \/>/.test(header), "the language button must sit in the header beside the account link");
    const frame = readFileSync(path.join(process.cwd(), "src", "components", "layout", "StorefrontFrame.tsx"), "utf8");
    assert.ok(/<LanguagePrompt show=\{showLanguagePrompt\} \/>/.test(frame), "the one-time language prompt must be rendered");
    console.log("  ✅ PASS: 5. layout, header button and one-time prompt are wired");
  }

  // 6. No HTML entities inside tr() strings or English entries — they render literally (QA T-003).
  {
    const srcRoot = path.join(process.cwd(), "src");
    const entityPattern = /&[a-zA-Z]+;/;
    const offenders: string[] = [];
    for (const file of sourceFiles(srcRoot)) {
      if (/[\\/]admin[\\/]|actions[\\/]admin|lib[\\/]admin/.test(file)) continue;
      const text = readFileSync(file, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "");
      for (const match of text.matchAll(/\btr\(\s*("(?:[^"\\\n]|\\.)*")/g)) {
        const key = JSON.parse(match[1]) as string;
        if (entityPattern.test(key)) offenders.push(`${path.relative(srcRoot, file)}: ${key.slice(0, 50)}`);
      }
    }
    for (const [bn, en] of Object.entries(EN_MESSAGES)) {
      if (entityPattern.test(bn) || entityPattern.test(en)) offenders.push(`messages.en.ts: ${bn.slice(0, 50)}`);
    }
    assert.deepStrictEqual(offenders, [], `HTML entities inside tr() strings render literally:\n${offenders.join("\n")}`);
    console.log("  ✅ PASS: 6. no HTML entities inside tr() strings or English entries");
  }

  // 7. Cart counts are localized with formatCount (Bengali digits in Bengali mode — QA T-003).
  {
    const read = (file: string) => readFileSync(path.join(process.cwd(), "src", "components", "cart", file), "utf8");
    assert.match(read("CartSummary.tsx"), /formatCount\(locale, totals\.itemCount\)/, "subtotal item count");
    assert.match(read("CartView.tsx"), /formatCount\(locale, totals\.lineCount\)/, "cart page line count");
    const drawer = read("CartDrawer.tsx");
    assert.match(drawer, /formatCount\(locale, totals\.itemCount\)/, "drawer badge count");
    assert.match(drawer, /tr\("আপনার কার্ট"\)/, "drawer heading must be translated");
    console.log("  ✅ PASS: 7. cart counts use formatCount and the drawer heading is translated");
  }

  // 8. No hard-coded English label literals in src/app pages — e.g. breadcrumb labels (QA T-004/T-005).
  {
    const appRoot = path.join(process.cwd(), "src", "app");
    const offenders: string[] = [];
    let literals = 0;
    for (const file of sourceFiles(appRoot)) {
      if (/[\\/]admin[\\/]/.test(file)) continue; // the admin UI stays English
      const text = readFileSync(file, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "");
      for (const match of text.matchAll(/label:\s*("(?:[^"\\\n]|\\.)*")/g)) {
        const value = JSON.parse(match[1]) as string;
        literals += 1;
        // Bengali (or symbol-only) literals are the tr() source keys; English must go through tr().
        if (/[A-Za-z]{2,}/.test(value)) offenders.push(`${path.relative(appRoot, file)}: ${value}`);
      }
    }
    assert.ok(literals >= 2, "expected to find the storefront label literals (glob broken?)");
    assert.deepStrictEqual(offenders, [], `English label literals in src/app must be Bengali tr() keys:\n${offenders.join("\n")}`);
    console.log(`  ✅ PASS: 8. all ${literals} label literals in src/app pages are Bengali tr() keys (no English "Home"/"Wishlist")`);
  }

  // 9. The header language control is a segmented switch — the active language must be visible (QA T-012).
  {
    const toggle = readFileSync(path.join(process.cwd(), "src", "components", "i18n", "LanguageToggle.tsx"), "utf8");
    assert.ok(toggle.includes('role="group"') && /tr\("ভাষা"\)/.test(toggle), "both options sit in a labelled group");
    assert.ok(/aria-pressed=\{active\}/.test(toggle), "the active option is marked aria-pressed");
    assert.ok(/aria-pressed/.test(toggle), "each option exposes its pressed state");
    assert.ok(/LOCALE_LABELS\.bn\.short/.test(toggle) && /LOCALE_LABELS\.en\.short/.test(toggle), "both languages are rendered side by side (EN stays short)");
    assert.ok(!/ভাষা পরিবর্তন করুন/.test(toggle) && !/LOCALE_LABELS\[target\]/.test(toggle), "the old single 'switch-to' label is gone");
    assert.ok(/after:-top-2 after:-bottom-2/.test(toggle), "tap targets are extended to 44 px without growing the header");
    assert.ok(/h-9/.test(toggle) && /whitespace-nowrap/.test(toggle), "the pill stays compact and never wraps");
    console.log("  ✅ PASS: 9. language control shows both options, marks the active one, keeps a 44 px hit area");
  }
}
