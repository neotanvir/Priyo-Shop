import assert from "node:assert";
import {
  canManageProducts,
  canManageUsers,
  isAdmin,
  type AuthUserContext,
} from "./permissions";
import { hashPassword, verifyPassword } from "./passwords";
import { AuthService } from "./AuthService";

/**
 * Auth + permission unit tests (in-memory path — no DATABASE_URL required).
 */
async function runAuthTests() {
  console.log("=== Running Auth & Permission Tests ===");
  AuthService.clearAll();

  // 0. Password hashing & verification
  const password = "SecretPassword123";
  const hash = await hashPassword(password);
  assert(hash !== password, "Password hash is not plaintext");
  assert(await verifyPassword(password, hash), "Password verification succeeds with correct password");
  assert(!(await verifyPassword("WrongPassword", hash)), "Password verification fails with wrong password");
  console.log("✅ PASS: Password hashing & verification");

  const adminCtx: AuthUserContext = { id: "u_admin", role: "ADMIN", status: "ACTIVE" };
  const customerCtx: AuthUserContext = { id: "u_cust", role: "CUSTOMER", status: "ACTIVE" };
  const suspendedAdmin: AuthUserContext = { id: "u_admin2", role: "ADMIN", status: "SUSPENDED" };

  // 1. Role permission matrix
  assert(isAdmin(adminCtx), "Active admin is admin");
  assert(!isAdmin(customerCtx), "Customer is not admin");
  assert(!isAdmin(suspendedAdmin), "Suspended admin is not treated as admin");
  assert(canManageProducts(adminCtx), "Admin can manage products");
  assert(!canManageProducts(customerCtx), "Customer cannot manage products");
  assert(canManageUsers(adminCtx), "Admin can manage users");
  assert(!canManageUsers(customerCtx), "Customer cannot manage users");
  console.log("✅ PASS: Role permission matrix");

  // 2. Customer registration + admin suspension
  const user = await AuthService.registerUser({
    name: "Test Customer",
    phone: "01711111111",
    password: "Password123!",
  });
  assert(user.status === "ACTIVE", "New customer starts ACTIVE");
  await AuthService.suspendUser(user.id, adminCtx.id);
  console.log("✅ PASS: Customer registration and suspension");

  console.log("=== ALL AUTH TESTS PASSED ===");
}

runAuthTests().catch((err) => {
  console.error("❌ AUTH TEST FAILED:", err);
  process.exit(1);
});
