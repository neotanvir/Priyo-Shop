"use server";

import { AuthService } from "@/lib/auth/AuthService";
import { OrderService } from "@/lib/services";
import { requireRole } from "@/lib/auth/serverAuth";
import type { OrderStatus } from "@/lib/database";

/**
 * Helper to require an active Admin or Super Admin user.
 */
async function getAdminUser() {
  return requireRole(["ADMIN", "SUPER_ADMIN"]);
}

export async function suspendUserAction(userId: string) {
  const admin = await getAdminUser();
  return AuthService.suspendUser(userId, admin.id);
}

export async function updateOrderStatusAction(orderId: string, newStatus: OrderStatus, description?: string) {
  const admin = await getAdminUser();
  return OrderService.updateOrderStatus(orderId, newStatus, admin.id, description);
}
