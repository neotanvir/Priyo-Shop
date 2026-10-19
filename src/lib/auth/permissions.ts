export type UserRole = "CUSTOMER" | "ADMIN" | "STAFF";
export type UserStatus = "ACTIVE" | "PENDING_VERIFICATION" | "INACTIVE" | "SUSPENDED";

export interface AuthUserContext {
  id: string;
  role: UserRole;
  status: UserStatus;
}

/**
 * Checks if user is an active Administrator.
 */
export function isAdmin(user: AuthUserContext | null | undefined): boolean {
  return Boolean(user && user.role === "ADMIN" && user.status === "ACTIVE");
}

/** Permission evaluator: Managing catalog products, categories, brands */
export function canManageProducts(user: AuthUserContext | null | undefined): boolean {
  return isAdmin(user);
}

/** Permission evaluator: Managing users and roles */
export function canManageUsers(user: AuthUserContext | null | undefined): boolean {
  return isAdmin(user);
}
