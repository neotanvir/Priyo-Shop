import assert from "node:assert";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Source-guard tests for the admin product form feedback. Bug: with an incomplete or zero
 * price/stock the "Create Product" button seemed dead. The summary banner and the server
 * error banner are at the top of a long form while the button is at the bottom, and the
 * client accepted values (0) that the server rejects.
 */
export function runProductFormFeedbackTests() {
  console.log("=== PRODUCT FORM VALIDATION FEEDBACK GUARD TESTS ===");

  const form = readFileSync(resolve(process.cwd(), "src/components/admin/products/ProductForm.tsx"), "utf8");
  const create = readFileSync(resolve(process.cwd(), "src/components/admin/products/NewProductClient.tsx"), "utf8");

  // 1. Client price/stock rules match the server (positive numbers).
  {
    assert.ok(/Number\(current\.sellingPrice\) > 0/.test(form), "client must require a positive price");
    assert.ok(/Number\(current\.stock\) > 0/.test(form), "client must require a stock quantity above zero");
    assert.ok(/Price must be greater than zero/.test(form) && /Stock quantity must be greater than zero/.test(form));
    console.log("  ✅ PASS: 1. client requires price > 0 and stock > 0 like the server");
  }

  // 2. An invalid submit is announced where the admin is looking (toast), naming the fields.
  {
    const start = form.indexOf("async function handleSubmit");
    const end = form.indexOf("async function handleSaveDraft");
    const submit = form.slice(start, end);
    assert.ok(/toast\.error\(message\)/.test(submit), "invalid submit must raise a toast");
    assert.ok(/required fields: \$\{missingKeys\.map/.test(submit), "the message must list the missing fields");
    console.log("  ✅ PASS: 2. invalid submit shows a toast listing the missing fields");
  }

  // 3. Saving state: the button shows progress and cannot be double-submitted; failures are reported.
  {
    assert.ok(/loading=\{submitting\}/.test(form) && /"Saving\.\.\."/.test(form), "submit button must show a saving state");
    assert.ok(/if \(submitting\) return;/.test(form), "double submit must be ignored");
    assert.ok((form.match(/toast\.error\("Could not save/g) || []).length === 2, "thrown errors must be reported for submit and draft");
    console.log("  ✅ PASS: 3. saving state, no double submit, thrown errors reported");
  }

  // 4. Server-reported failures on the create page also raise a toast (and scroll to the banner).
  {
    assert.ok(/function reportFailure[\s\S]*toast\.error\(message\)[\s\S]*scrollTo/.test(create));
    assert.strictEqual((create.match(/reportFailure\(res\.error/g) || []).length, 2, "both create and draft use reportFailure");
    assert.ok(!/setError\(res\.error/.test(create), "no silent banner-only failures remain");
    console.log("  ✅ PASS: 4. create-page failures raise a toast and scroll to the banner");
  }
}
