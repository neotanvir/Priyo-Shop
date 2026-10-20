import assert from "node:assert";
import {
  createPhoneEmail,
  isPhoneEmail,
  mapSignUpErrorMessage,
  normalizePhone,
  phoneError,
  requiredError,
  validateRegister,
} from "./validation";
import {
  EMAIL_ALREADY_REGISTERED_MESSAGE,
  PHONE_ALREADY_REGISTERED_MESSAGE,
  SIGN_UP_FAILED_MESSAGE,
} from "./messages";

/**
 * Pure simulation helper mirroring the databaseHooks.user.create.before logic
 * configured in betterAuth.ts.
 */
export function simulateUserCreateBeforeHook(user: {
  name?: string;
  phone?: string;
  email?: string;
}): { ok: true; data: { name: string; phone: string; email?: string } } | { ok: false; error: string } {
  const nameErr = requiredError(user.name || "", "পূর্ণ নাম");
  if (nameErr) {
    return { ok: false, error: nameErr };
  }

  const rawPhone = typeof user.phone === "string" ? user.phone : "";
  const normalizedPhone = normalizePhone(rawPhone);
  const phoneErr = phoneError(normalizedPhone);
  if (phoneErr) {
    return { ok: false, error: phoneErr };
  }

  let email = user.email;
  if (isPhoneEmail(email)) {
    email = createPhoneEmail(normalizedPhone);
  }

  return {
    ok: true,
    data: {
      ...user,
      name: (user.name || "").trim(),
      phone: normalizedPhone,
      email,
    },
  };
}

export function runRegistrationValidationTests() {
  console.log("=== REGISTRATION SERVER-SIDE VALIDATION TESTS (M3) ===");

  // 1. Valid name + valid BD phone -> accepted
  {
    const res = simulateUserCreateBeforeHook({
      name: "Tanvir Ahmed",
      phone: "01712345678",
      email: "tanvir@example.com",
    });
    assert.strictEqual(res.ok, true);
    if (res.ok) {
      assert.strictEqual(res.data.name, "Tanvir Ahmed");
      assert.strictEqual(res.data.phone, "01712345678");
      assert.strictEqual(res.data.email, "tanvir@example.com");
    }
    console.log("  ✅ PASS: 1. valid name + valid BD phone accepted");
  }

  // 2. Phone normalization (+88017... -> 017...)
  {
    const res = simulateUserCreateBeforeHook({
      name: "Rahim Chowdhury",
      phone: "+8801712345678",
      email: "rahim@example.com",
    });
    assert.strictEqual(res.ok, true);
    if (res.ok) {
      assert.strictEqual(res.data.phone, "01712345678", "phone normalized to local leading 0 format");
    }
    console.log("  ✅ PASS: 2. phone normalization converts +88017... to 017...");
  }

  // 3. Blank / whitespace name rejection
  {
    const blankRes = simulateUserCreateBeforeHook({
      name: "   ",
      phone: "01712345678",
    });
    assert.strictEqual(blankRes.ok, false);
    if (!blankRes.ok) {
      assert.strictEqual(blankRes.error, "পূর্ণ নাম লিখুন।");
    }
    console.log("  ✅ PASS: 3. blank/whitespace name is rejected");
  }

  // 4. Invalid phone rejection (non-BD format, letters, short digits)
  {
    const badPhone1 = simulateUserCreateBeforeHook({ name: "User", phone: "12345" });
    assert.strictEqual(badPhone1.ok, false);
    if (!badPhone1.ok) {
      assert.match(badPhone1.error, /সঠিক ফোন নম্বর লিখুন/);
    }

    const badPhone2 = simulateUserCreateBeforeHook({ name: "User", phone: "abcdefghijk" });
    assert.strictEqual(badPhone2.ok, false);

    console.log("  ✅ PASS: 4. invalid phone numbers rejected");
  }

  // 5. Synthetic phone-email synchronization
  {
    const unnormalizedPhone = "+8801812345678";
    const initialSyntheticEmail = `${unnormalizedPhone}@phone.priyo-shop.xyz`;

    const res = simulateUserCreateBeforeHook({
      name: "Phone Customer",
      phone: unnormalizedPhone,
      email: initialSyntheticEmail,
    });

    assert.strictEqual(res.ok, true);
    if (res.ok) {
      assert.strictEqual(res.data.phone, "01812345678");
      assert.strictEqual(
        res.data.email,
        "01812345678@phone.priyo-shop.xyz",
        "synthetic email updated to match normalized phone",
      );
    }
    console.log("  ✅ PASS: 5. synthetic phone-email synchronized with normalized phone");
  }

  // 6. Email is OPTIONAL for customer registration (default mode): a blank
  // email passes client-side validation; the sentinel is derived later.
  {
    const res = validateRegister({
      name: "Phone Only",
      email: "",
      phone: "01712345678",
      password: "Password!123",
      confirmPassword: "Password!123",
      acceptTerms: true,
    });
    assert.strictEqual(res.email, undefined, "blank email must be accepted in optional mode");
    console.log("  ✅ PASS: 6. blank email accepted when email is optional (customer default)");
  }

  // 7. The requireEmail option still enforces a mandatory email when asked.
  {
    const res = validateRegister(
      {
        name: "Email Required",
        email: "   ",
        phone: "01712345678",
        password: "Password!123",
        confirmPassword: "Password!123",
        acceptTerms: true,
      },
      { requireEmail: true },
    );
    assert.strictEqual(res.email, "ইমেইল লিখুন।");
    console.log("  ✅ PASS: 7. requireEmail=true keeps rejecting a blank email");
  }

  // 8. Sign-up error mapping — the historical "Failed to create user" bug.
  // Better Auth collapses a duplicate-phone P2002 into that generic message;
  // the mapper must turn it (and the recognizable duplicate variants) into
  // actionable text, and must never leak the generic message raw.
  {
    const phoneMsg = PHONE_ALREADY_REGISTERED_MESSAGE;
    const emailMsg = EMAIL_ALREADY_REGISTERED_MESSAGE;

    assert.strictEqual(mapSignUpErrorMessage("Unique constraint failed on the fields: (`phone`)", false), phoneMsg);
    assert.strictEqual(mapSignUpErrorMessage("user_phone_key", false), phoneMsg);
    assert.strictEqual(mapSignUpErrorMessage("Invalid email or password", false), emailMsg);
    assert.strictEqual(mapSignUpErrorMessage("User already exists", true), emailMsg);
    assert.strictEqual(mapSignUpErrorMessage("User already exists", false), phoneMsg);

    // The historical generic message (pre-flight conflict check missed it)
    const noEmail = mapSignUpErrorMessage("Failed to create user", false);
    assert.ok(!/failed to create user/i.test(noEmail), "the generic message must not leak to the user");
    assert.match(noEmail, /ফোন নম্বর দিয়ে হয়তো আগেই অ্যাকাউন্ট খোলা হয়েছে/);
    const withEmail = mapSignUpErrorMessage("Failed to create user", true);
    assert.match(withEmail, /ইমেইল দিয়ে হয়তো আগেই অ্যাকাউন্ট খোলা হয়েছে/);

    // Server messages (res.error branch) are localized when known; unknown English text is never shown raw
    assert.strictEqual(
      mapSignUpErrorMessage("Password must be at least 8 characters", false, { passthroughRaw: true }),
      "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।",
    );
    assert.strictEqual(
      mapSignUpErrorMessage("Some unknown server text", false, { passthroughRaw: true }),
      SIGN_UP_FAILED_MESSAGE,
    );
    assert.strictEqual(mapSignUpErrorMessage(undefined, false), SIGN_UP_FAILED_MESSAGE);
    console.log("  ✅ PASS: 8. sign-up error mapper handles all duplicate variants + the generic historical message");
  }

  console.log("  Registration server-side validation: all tests passed.\n");
}
