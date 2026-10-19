"use server";

import { OrderService, orderService } from "@/lib/services";
import { AuditLogService } from "@/lib/services/AuditLogService";
import { dispatchOrderTimelineNotification } from "@/lib/services/OrderNotificationService";
import { requireRole } from "@/lib/auth/serverAuth";
import type { OrderStatus } from "@/lib/database";
import type { AdminOrder, AdminOrderStatus } from "@/lib/admin/store";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { formatDate } from "@/lib/admin/format";
import { calculateDeliveryFee } from "@/lib/delivery/calculator";
import { emailError, normalizePhone } from "@/lib/auth/validation";

function mapPrismaOrderToAdminOrder(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  o: any,
): AdminOrder {
  const addressStr = o.shippingAddress
    ? [
        o.shippingAddress.line1,
        o.shippingAddress.line2,
        o.shippingAddress.city,
        o.shippingAddress.district,
        o.shippingAddress.postcode,
      ]
        .filter(Boolean)
        .join(", ")
    : "No address provided";

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const latestTracking = (o.courierTrackings || [])[0] as any;
  const noteLines: string[] = (o.notes || []).map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (n: any) =>
      `[${formatDate(new Date(n.createdAt))}] Admin${n.isPrivate ? " (internal)" : ""}: ${n.note}`,
  );
  if (o.couponId) noteLines.push(`Coupon: ${o.couponId}`);

  return {
    id: o.id,
    orderNumber: o.orderNumber,
    source: "WEBSITE",
    customerId: o.userId || null,
    customerName: o.shippingAddress?.fullName || o.user?.name || "Guest",
    phone: o.shippingAddress?.phone || o.user?.phone || "—",
    email:
      o.contactEmail ||
      (o.user?.email && o.user.email !== "guest@priyo-shop.xyz" ? o.user.email : undefined),
    address: addressStr,
    billingAddress: addressStr,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    items: (o.items || []).map((i: any) => ({
      id: i.id,
      productId: i.productId || null,
      name: i.productName,
      sku: i.sku || i.productId || null,
      quantity: i.quantity,
      price: Number(i.unitPrice),
      discount: 0,
    })),
    shippingCharge: Number(o.shippingTotal || 0),
    courier: latestTracking?.courierName ?? "",
    trackingNumber: latestTracking?.trackingNumber ?? undefined,
    paymentMethod: "COD",
    paymentStatus: o.status === "DELIVERED" ? "PAID" : "PENDING",
    status: (o.status as AdminOrderStatus) || "PENDING",
    notes: noteLines.join("\n"),
    financialStatus: o.financialStatus ?? null,
    createdAt: (o.createdAt || o.placedAt || new Date()).toISOString(),
    updatedAt: (o.updatedAt || new Date()).toISOString(),
  };
}

const ORDER_INCLUDE = {
  items: true,
  user: { select: { id: true, name: true, email: true, phone: true } },
  shippingAddress: true,
  courierTrackings: { orderBy: { createdAt: "desc" as const }, take: 1 },
  notes: { orderBy: { createdAt: "desc" as const } },
};

/**
 * Read-only for the admin branch — accessible by ADMIN, SUPER_ADMIN, and
 * MANAGER (Phase 2C-A: MANAGER's operational read-only slice). This action
 * has no write path; every order mutation lives in separate, still
 * ADMIN/SUPER_ADMIN-only actions below.
 */
export async function getAdminOrdersAction(filter?: {
  customerId?: string;
  status?: string;
  district?: string;
  city?: string;
}): Promise<AdminOrder[]> {
  const requester = await requireRole(["ADMIN", "SUPER_ADMIN", "MANAGER", "CUSTOMER"]);
  const isAdmin =
    requester.roles.includes("ADMIN") ||
    requester.roles.includes("SUPER_ADMIN") ||
    requester.roles.includes("MANAGER");

  const where: Record<string, unknown> = {};
  if (isAdmin) {
    // Only admins may query by an arbitrary customer id.
    if (filter?.customerId) where.userId = filter.customerId;
  } else {
    // Non-admin callers are always scoped to their own data, regardless of
    // what filter values they pass in — this is a server action, callable
    // directly, not just from the admin UI.
    where.userId = requester.id;
  }
  if (filter?.status) where.status = filter.status;

  if (filter?.district || filter?.city) {
    const addressWhere: Record<string, unknown> = {};
    if (filter?.district) {
      addressWhere.district = { equals: filter.district };
    }
    if (filter?.city) {
      addressWhere.city = { equals: filter.city };
    }
    where.shippingAddress = addressWhere;
  }

  const dbOrders = await prisma.order.findMany({
    where,
    include: ORDER_INCLUDE,
    orderBy: { createdAt: "desc" },
  });

  // Internal notes are never exposed to customers calling this action
  // directly; only admin-tier callers see note content.
  const scopedOrders = isAdmin ? dbOrders : dbOrders.map((o) => ({ ...o, notes: [] }));

  return scopedOrders.map((o) => mapPrismaOrderToAdminOrder(o));
}

export async function updateOrderStatusAction(input: {
  orderId: string;
  newStatus: OrderStatus;
}) {
  const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);

  const result = await OrderService.updateOrderStatus(input.orderId, input.newStatus, admin.id);

  await AuditLogService.logAction({
    actorId: admin.id,
    action: "ORDER_STATUS_CHANGED",
    targetType: "Order",
    targetId: input.orderId,
    remarks: `Status changed to ${input.newStatus}`,
  });

  // Notification dispatch (Phase 3B): OrderService.updateOrderStatus already
  // triggers it, keyed to the real OrderTimeline row it just wrote — no
  // longer duplicated here via eventBus.publish (that second, independent
  // trigger for DELIVERED was the root cause of the double-notification bug
  // identified in the Phase 3A audit; CANCELLED never had a subscriber at
  // all, so removing it here has no behavioral effect beyond deleting dead
  // code).

  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  return result.order;
}

export interface CreateAdminOrderInput {
  customerId?: string | null;
  customerName: string;
  phone: string;
  email?: string | null;
  shippingAddress: {
    line1: string;
    line2?: string | null;
    city: string;
    district: string;
    postcode: string;
  };
  items: Array<{
    productId: string;
    productName: string;
    unitPrice: number;
    quantity: number;
  }>;
}

/**
 * Creates an order from the admin panel. Deliberately thin: it only resolves
 * the customer and shipping address, then hands off to the exact same
 * orderService.placeOrder pipeline customer checkout already uses — so
 * atomic inventory deduction applies identically here, with no separate
 * "admin" code path to drift out of sync.
 */
export async function createAdminOrderAction(
  input: CreateAdminOrderInput,
): Promise<{ success: boolean; orderId?: string; orderNumber?: string; error?: string }> {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);

    if (!input.customerName?.trim() || !input.phone?.trim()) {
      return { success: false, error: "Customer name and phone are required." };
    }
    if (
      !input.shippingAddress?.line1?.trim() ||
      !input.shippingAddress?.district?.trim() ||
      !input.shippingAddress?.city?.trim()
    ) {
      return { success: false, error: "Shipping address, district, and city/upazila are required." };
    }
    if (!input.items || input.items.length === 0) {
      return { success: false, error: "At least one item is required." };
    }

    let resolvedUserId: string;
    if (input.customerId) {
      const existing = await prisma.user.findUnique({ where: { id: input.customerId } });
      if (!existing) return { success: false, error: "Selected customer not found." };
      resolvedUserId = existing.id;
    } else {
      // Normalized to the same canonical local form every other write path
      // uses (checkout, self-registration), so this lookup/create catches
      // the same real-world number regardless of +880/880/0 prefix.
      const normalizedPhone = normalizePhone(input.phone.trim());
      const existingByPhone = await prisma.user.findUnique({ where: { phone: normalizedPhone } });
      resolvedUserId = existingByPhone
        ? existingByPhone.id
        : (
            await prisma.user.create({
              data: {
                name: input.customerName.trim(),
                phone: normalizedPhone,
                email: input.email?.trim() || null,
                status: "ACTIVE",
              },
            })
          ).id;
    }

    const address = await prisma.address.create({
      data: {
        userId: resolvedUserId,
        fullName: input.customerName.trim(),
        phone: input.phone.trim(),
        line1: input.shippingAddress.line1.trim(),
        line2: input.shippingAddress.line2?.trim() || null,
        city: input.shippingAddress.city.trim(),
        district: input.shippingAddress.district.trim(),
        postcode: input.shippingAddress.postcode?.trim() || "1000",
        type: "SHIPPING",
      },
    });

    // Same shared calculator storefront checkout uses — an admin-created
    // order must charge the same district-based fee a customer would see.
    const { fee: shippingTotal } = await calculateDeliveryFee(
      input.shippingAddress.district,
      input.shippingAddress.city,
    );

    // Resolve real unitCost from the catalog instead of hardcoding 0 (which
    // would make every admin-created order's profit report as the full
    // selling price).
    const costProductIds = [...new Set(input.items.map((i) => i.productId))];
    const costProducts = await prisma.product.findMany({
      where: { id: { in: costProductIds } },
      select: { id: true, cost: true },
    });
    const costProductMap = new Map(costProducts.map((p) => [p.id, p]));

    const trimmedEmail = input.email?.trim();
    const contactEmail = trimmedEmail && !emailError(trimmedEmail) ? trimmedEmail : null;

    const result = await orderService.placeOrder({
      userId: resolvedUserId,
      contactEmail,
      items: input.items.map((i) => {
        const product = costProductMap.get(i.productId);
        const unitCost = product ? Number(product.cost) : 0;
        return {
          productId: i.productId,
          productName: i.productName,
          unitPrice: i.unitPrice,
          unitCost,
          quantity: i.quantity,
        };
      }),
      shippingAddressId: address.id,
      shippingTotal,
    });

    await AuditLogService.logAction({
      actorId: admin.id,
      action: "ORDER_CREATED_BY_ADMIN",
      targetType: "Order",
      targetId: result.order.id,
      remarks: `Order ${result.order.orderNumber} created by admin for ${input.customerName}`,
    });

    // Notification dispatch — safe to dispatch immediately for admin-created orders.
    if (result.timelineEntryId) {
      dispatchOrderTimelineNotification({
        orderId: result.order.id,
        timelineEntryId: result.timelineEntryId,
      }).catch((error) => {
        console.error("[createAdminOrderAction] Notification dispatch failed:", error);
      });
    }

    revalidatePath("/admin/orders");
    revalidatePath("/admin");

    return { success: true, orderId: result.order.id, orderNumber: result.order.orderNumber };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create order.";
    return { success: false, error: message };
  }
}

export interface UpdateAdminOrderDetailsInput {
  orderId: string;
  status?: OrderStatus;
  courierName?: string | null;
  trackingNumber?: string | null;
  note?: string | null;
  /** When true, the note is visible to the customer instead of staying admin-internal-only. */
  noteVisibleToCustomer?: boolean;
}

/**
 * Updates only what's safe to change after an order exists: status, courier
 * assignment, tracking number, and internal notes. Items, prices, and the
 * customer are immutable once an order is created.
 */
export async function updateAdminOrderDetailsAction(
  input: UpdateAdminOrderDetailsInput,
): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);

    const existing = await prisma.order.findUnique({ where: { id: input.orderId } });
    if (!existing) {
      return { success: false, error: "Order not found." };
    }

    if (input.status && input.status !== existing.status) {
      // Reuses updateOrderStatusAction so the state-machine validation,
      // ledger consume/release, audit log, and notifications all run exactly
      // as they do everywhere else — no separate status-change logic here.
      await updateOrderStatusAction({ orderId: input.orderId, newStatus: input.status });
    }

    const courierName = input.courierName?.trim();
    const trackingNumber = input.trackingNumber?.trim();
    if (courierName || trackingNumber) {
      const latest = await prisma.courierTracking.findFirst({
        where: { orderId: input.orderId },
        orderBy: { createdAt: "desc" },
      });
      if (latest) {
        await prisma.courierTracking.update({
          where: { id: latest.id },
          data: {
            courierName: courierName || latest.courierName,
            trackingNumber: trackingNumber || latest.trackingNumber,
          },
        });
      } else {
        await prisma.courierTracking.create({
          data: {
            orderId: input.orderId,
            courierName: courierName || "Not assigned",
            trackingNumber: trackingNumber || "",
            status: "Assigned",
          },
        });
      }
    }

    const note = input.note?.trim();
    if (note) {
      await prisma.orderNote.create({
        data: {
          orderId: input.orderId,
          note,
          isPrivate: !input.noteVisibleToCustomer,
          authorRole: "ADMIN",
          createdBy: admin.id,
        },
      });
    }

    await AuditLogService.logAction({
      actorId: admin.id,
      action: "ORDER_DETAILS_UPDATED",
      targetType: "Order",
      targetId: input.orderId,
      remarks: "Updated courier/tracking/notes",
    });

    revalidatePath("/admin/orders");
    revalidatePath("/admin");

    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update order.";
    return { success: false, error: message };
  }
}

/**
 * Operationally corrects an order's physical status (e.g. reversing an accidental
 * status misclick) while strictly enforcing financial safety guards.
 *
 * Hard-blocks correction if the order has a finalized financial settlement
 * (`financialStatus === "SETTLED"`).
 *
 * BTR-026: a correction that moves the order INTO CANCELLED or RETURNED
 * restores its inventory in the same transaction as the status write (see
 * OrderService.restoreInventoryForOrder), guarded against double-restoring
 * stock that an earlier CANCELLED/RETURNED transition already returned.
 */
export async function correctOrderStatusAction(input: {
  orderId: string;
  targetStatus: OrderStatus;
  reason: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await requireRole(["ADMIN", "SUPER_ADMIN"]);

    if (!input.reason || input.reason.trim().length < 5) {
      return {
        success: false,
        error: "A valid correction reason (minimum 5 characters) is required.",
      };
    }

    const order = await prisma.order.findUnique({
      where: { id: input.orderId },
    });

    if (!order) {
      return { success: false, error: "Order not found." };
    }

    if (order.financialStatus === "SETTLED") {
      return {
        success: false,
        error:
          "Cannot operationally correct status on an order with finalized financial settlement. Financial reversal required.",
      };
    }

    // BTR-026.1: a correction moving the order INTO CANCELLED or RETURNED
    // restores stock exactly like the normal transition flow in
    // OrderService.updateOrderStatus does. Conversely, a correction REOPENING
    // an order FROM CANCELLED/RETURNED back to an active status re-deducts
    // stock (via OrderService.deductInventoryForOrder) so subsequent returns/
    // cancellations do not double-restore stock.
    const entersRestockableStatus = input.targetStatus === "CANCELLED" || input.targetStatus === "RETURNED";
    const currentlyRestocked = order.status === "CANCELLED" || order.status === "RETURNED";
    const isReopeningFromRestocked = currentlyRestocked && !entersRestockableStatus;

    await prisma.$transaction(async (tx) => {
      // Conditional on the status read above (not just the id) so a status
      // change racing this one — another correction, or a normal
      // updateOrderStatusAction call — loses cleanly instead of both
      // transactions restocking the same order. Same guarded-write pattern
      const claimed = await tx.order.updateMany({
        where: { id: input.orderId, status: order.status },
        data: {
          status: input.targetStatus,
          updatedBy: admin.id,
        },
      });

      if (claimed.count === 0) {
        throw new Error("Order status changed concurrently — please refresh and try again.");
      }

      if (isReopeningFromRestocked) {
        await OrderService.deductInventoryForOrder(tx, input.orderId);
      } else if (entersRestockableStatus && !currentlyRestocked) {
        await OrderService.restoreInventoryForOrder(tx, input.orderId);
      }

      await tx.orderTimeline.create({
        data: {
          orderId: input.orderId,
          status: input.targetStatus,
          financialStatus: order.financialStatus,
          title: "Order status corrected",
          description: `Status manually corrected from ${order.status} to ${input.targetStatus}. Reason: ${input.reason.trim()}`,
          createdBy: admin.id,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: admin.id,
          action: "ORDER_STATUS_CORRECTED",
          entityType: "Order",
          entityId: input.orderId,
          details: {
            fromStatus: order.status,
            toStatus: input.targetStatus,
            reason: input.reason.trim(),
          },
        },
      });
    });

    revalidatePath("/admin/orders");
    revalidatePath("/admin");

    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to correct order status.";
    return { success: false, error: message };
  }
}
