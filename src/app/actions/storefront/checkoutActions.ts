"use server";

import { Prisma } from "@prisma/client";
import { after } from "next/server";
import { orderService, type PlaceOrderInput } from "@/lib/services";
import { dispatchOrderTimelineNotification } from "@/lib/services/OrderNotificationService";
import type { PaymentMethod } from "@/lib/database";
import { prisma } from "@/lib/prisma";
import type { PlacedOrder } from "@/lib/checkout";
import { calculateDeliveryFee } from "@/lib/delivery/calculator";
import { resolveCoupon } from "@/lib/checkout/couponServer";
import { PrismaOrderRepository } from "@/lib/orders/PrismaOrderRepository";
import { getMediaUrl } from "@/lib/media";
import { tryGetAuthenticatedUser } from "@/lib/auth/serverAuth";
import { createHash, randomBytes } from "crypto";
import { hashPassword } from "@better-auth/utils/password";
import { createPhoneEmail, normalizePhone, optionalEmailError } from "@/lib/auth/validation";
import { validateStorefrontShipping, isValidPaymentMethod } from "@/lib/checkout/validationServer";
import { sanitizeCheckoutError } from "@/lib/checkout/errorSanitizer";
import { ORDER_FAILED_MESSAGE } from "@/lib/checkout/messages";

const orderRepository = new PrismaOrderRepository();

/** Looks up the order already created for this idempotency key, if any. */
async function findOrderByIdempotencyKey(idempotencyKey: string) {
  const existing = await prisma.order.findUnique({
    where: { idempotencyKey },
    select: { id: true },
  });
  if (!existing) return null;
  return orderRepository.findById(existing.id);
}

function isIdempotencyKeyConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002" &&
    (() => {
      // PostgreSQL reports the violated columns as an array; MySQL reports the index name.
      const target = (error.meta as { target?: unknown } | undefined)?.target;
      return Array.isArray(target)
        ? target.includes("idempotencyKey")
        : typeof target === "string" && target.includes("idempotencyKey");
    })()
  );
}

export interface StorefrontCheckoutInput {
  idempotencyKey?: string | null;
  /** When true, creates a new CUSTOMER account for guest checkouts if phone/email does not exist yet. */
  createAccount?: boolean;
  /**
   * The client names only what it wants to buy. Identity is resolved from
   * the authenticated session and price/cost are resolved from the database
   * — never accepted from the client — so a tampered request can neither
   * impersonate another user nor buy at an arbitrary price.
   */
  items: Array<{
    productId: string;
    variantId?: string | null;
    quantity: number;
  }>;
  shippingAddress: {
    fullName: string;
    phone: string;
    line1: string;
    line2?: string | null;
    city: string;
    district: string;
    postcode: string;
  };
  /**
   * Optional customer-entered email — independent of `User.email`, since a
   * guest checkout shares one system account with no real email of its own.
   * Empty/invalid is fine; the order continues normally either way (see
   * `Order.contactEmail`).
   */
  contactEmail?: string | null;
  couponCode?: string | null;
  paymentMethod: PaymentMethod;
}

import { revalidatePath } from "next/cache";

export async function submitStorefrontOrderAction(input: StorefrontCheckoutInput) {
  let createdNewUserId: string | null = null;

  try {
    // Idempotent replay: if this exact submission already created an order
    // (double-click, client retry after a dropped response, etc.), return
    // that order instead of creating a second one or erroring.
    if (input.idempotencyKey) {
      const existing = await findOrderByIdempotencyKey(input.idempotencyKey);
      if (existing) {
        return { success: true as const, order: existing, orderNumber: existing.orderNumber };
      }
    }

    if (!input.items || input.items.length === 0) {
      return { success: false as const, error: "আপনার কার্টে কোনো পণ্য নেই।" };
    }

    if (!isValidPaymentMethod(input.paymentMethod)) {
      return { success: false as const, error: "অনুগ্রহ করে একটি সঠিক পেমেন্ট পদ্ধতি বেছে নিন।" };
    }

    // Server-side guard (H1): this action is a public callable endpoint, so
    // the shipping/contact fields are validated here — mirroring the client
    // form's rules — BEFORE any database read or write. A tampered request can
    // no longer write empty names / non-BD phones / unbounded strings into
    // Address or User, or crash on a missing shippingAddress object.
    const shippingValidationError = validateStorefrontShipping({
      fullName: input.shippingAddress?.fullName,
      phone: input.shippingAddress?.phone,
      line1: input.shippingAddress?.line1,
      line2: input.shippingAddress?.line2,
      city: input.shippingAddress?.city,
      district: input.shippingAddress?.district,
      postcode: input.shippingAddress?.postcode,
      contactEmail: input.contactEmail,
    });
    if (shippingValidationError) {
      return { success: false as const, error: shippingValidationError.error };
    }

    // Resolve a real, persisted User.id for this checkout. Order.userId and
    // Address.userId are both FK-constrained to User.id, so every checkout path
    // (guest or logged-in customer) must end up with an actual
    // database user — never a temporary placeholder like `guest_<timestamp>`.
    // Identity always comes from the verified session, never a client-supplied
    // id — that would let one account place (or view) orders as another.
    const identity = await tryGetAuthenticatedUser();
    let resolvedUserId: string;

    const rawContactEmail = input.contactEmail?.trim();
    const contactEmail =
      rawContactEmail && !optionalEmailError(rawContactEmail) ? rawContactEmail : null;
    const normalizedPhone = normalizePhone(input.shippingAddress.phone);

    let accountCreated = false;
    let isExistingUser = false;
    // True only when the customer explicitly asked to create an account
    // *and* that phone/email already belongs to someone (any role) — the
    // signal the client uses to show "an account already exists, please log
    // in" instead of silently doing nothing.
    let accountExists = false;

    if (identity) {
      resolvedUserId = identity.id;
    } else {
      // Guest checkout: check if user already exists by phone or contactEmail
      const existingUser = normalizedPhone
        ? await prisma.user.findFirst({
            where: {
              OR: [
                { phone: normalizedPhone },
                ...(contactEmail ? [{ email: contactEmail }] : []),
              ],
            },
            select: { id: true },
          })
        : null;

      if (existingUser) {
        // Link order to existing user without modifying their account/role.
        // Never create a second account for a phone/email that already
        // exists under ANY role — CUSTOMER, ADMIN, MANAGER, or
        // SUPER_ADMIN all share the same User table.
        resolvedUserId = existingUser.id;
        isExistingUser = true;
        if (input.createAccount) {
          accountExists = true;
        }
      } else if (input.createAccount) {
        // Create new customer account safely
        const customerRole = await prisma.role.findUnique({ where: { name: "CUSTOMER" } });
        const randomPassword = randomBytes(24).toString("hex");
        const passwordHash = await hashPassword(randomPassword);

        const newUser = await prisma.$transaction(async (tx) => {
          const u = await tx.user.create({
            data: {
              name: input.shippingAddress.fullName.trim() || "Customer",
              phone: normalizedPhone,
              email: contactEmail || createPhoneEmail(normalizedPhone),
              passwordHash,
              status: "ACTIVE",
            },
          });

          await tx.account.create({
            data: {
              id: `acc_${u.id}`,
              accountId: u.id,
              providerId: "credential",
              userId: u.id,
              password: passwordHash,
            },
          });

          if (customerRole) {
            await tx.userRole.create({
              data: { userId: u.id, roleId: customerRole.id },
            });
          }

          return u;
        });

        resolvedUserId = newUser.id;
        createdNewUserId = newUser.id;
        void createdNewUserId;
        accountCreated = true;
      } else {
        // Default system guest checkout
        const guestUser = await prisma.user.findFirst({ where: { email: "guest@priyo-shop.xyz" } });
        resolvedUserId = guestUser?.id ?? (await prisma.user.create({
          data: {
            name: "Guest",
            email: "guest@priyo-shop.xyz",
            phone: "+8800000000000",
            status: "ACTIVE",
          },
        })).id;
      }
    }

    const productIds = [...new Set(input.items.map((i) => i.productId))];
    const dbProducts = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        status: "ACTIVE",
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        cost: true,
        variants: {
          orderBy: { position: "asc" },
          select: { id: true, sku: true, price: true, cost: true },
        },
      },
    });
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    async function rollbackCreatedUser() {
      if (createdNewUserId) {
        try {
          await prisma.verification.deleteMany({
            where: { identifier: { startsWith: `checkout_setup:${createdNewUserId}:` } },
          });
          await prisma.order.deleteMany({ where: { userId: createdNewUserId } });
          await prisma.address.deleteMany({ where: { userId: createdNewUserId } });
          await prisma.account.deleteMany({ where: { userId: createdNewUserId } });
          await prisma.userRole.deleteMany({ where: { userId: createdNewUserId } });
          await prisma.user.delete({ where: { id: createdNewUserId } });
        } catch (rollbackErr) {
          console.error("[submitStorefrontOrderAction] Failed to rollback account creation:", rollbackErr);
        }
      }
    }

    const resolvedItems: PlaceOrderInput["items"] = [];
    for (const item of input.items) {
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity <= 0) {
        await rollbackCreatedUser();
        return { success: false as const, error: "পণ্যের পরিমাণ সঠিক নয়।" };
      }

      const product = productMap.get(item.productId);
      if (!product) {
        await rollbackCreatedUser();
        return {
          success: false as const,
          error: "আপনার কার্টের এক বা একাধিক পণ্য আর পাওয়া যাচ্ছে না।",
        };
      }

      const variant = item.variantId
        ? product.variants.find((v) => v.id === item.variantId)
        : undefined;
      if (item.variantId && !variant) {
        await rollbackCreatedUser();
        return {
          success: false as const,
          error: `${product.name} পণ্যের নির্বাচিত অপশনটি আর পাওয়া যাচ্ছে না।`,
        };
      }

      // Standard retail pricing: the database selling price is authoritative.
      const finalUnitPrice = Number(variant?.price ?? product.price);
      const finalUnitCost = Number(variant?.cost ?? product.cost);

      resolvedItems.push({
        productId: product.id,
        variantId: variant?.id ?? null,
        productName: product.name,
        sku: variant?.sku ?? product.slug,
        unitPrice: finalUnitPrice,
        unitCost: finalUnitCost,
        quantity,
      });
    }

    // Resolve the coupon against the real Coupon table *before* creating any
    // records. `couponCode` is a human-readable code (e.g. "WELCOME100"), not
    // the row id — Order.couponId is FK-constrained to Coupon.id, so the code
    // must never be written there directly (that FK violation is what
    // previously crashed checkout whenever a coupon was applied). Doing this
    // first also avoids leaving an orphaned Address record behind when the
    // coupon turns out to be invalid.
    let couponId: string | undefined;
    let discountTotal = 0;

    if (input.couponCode) {
      const subtotal = resolvedItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
      // Per-user limit only applies to session-authenticated buyers; guests
      // (existingUser-linked, newly created, or shared-guest) pass undefined so
      // their checkout behavior is unchanged (see resolveCoupon).
      const resolution = await resolveCoupon(
        input.couponCode,
        subtotal,
        identity ? resolvedUserId : undefined,
      );
      if (!resolution.ok) {
        await rollbackCreatedUser();
        return { success: false as const, error: resolution.error };
      }
      couponId = resolution.coupon.couponId;
      discountTotal = resolution.coupon.discount;
    }

    // Authoritative delivery fee: resolved via the shared calculator from
    // the submitted address (the same values persisted below), never from a
    // client-submitted number. Any fee shown during checkout is only an
    // estimate — this is the value that actually gets charged. Kept outside
    // the transaction below so it stays short.
    const { fee: shippingTotal } = await calculateDeliveryFee(
      input.shippingAddress.district,
      input.shippingAddress.city,
    );

    // BTR-024 unified checkout transaction: address creation, order
    // creation (order number, coupon usage, inventory deduction, order +
    // items + timeline) commits atomically — one failed operation rolls back
    // all of them (Address, Order, OrderItems, inventory). Reads
    // (identity, products, coupon resolution) stay outside the transaction.
    const result = await prisma.$transaction(async (tx) => {
      const addressRecord = await tx.address.create({
        data: {
          userId: resolvedUserId,
          fullName: input.shippingAddress.fullName,
          phone: input.shippingAddress.phone,
          line1: input.shippingAddress.line1,
          line2: input.shippingAddress.line2 ?? null,
          city: input.shippingAddress.city,
          district: input.shippingAddress.district,
          postcode: input.shippingAddress.postcode,
          type: "SHIPPING",
        },
      });

      const orderInput: PlaceOrderInput = {
        userId: resolvedUserId,
        idempotencyKey: input.idempotencyKey ?? undefined,
        items: resolvedItems,
        shippingAddressId: addressRecord.id,
        contactEmail,
        couponId,
        discountTotal,
        shippingTotal,
        paymentMethod: input.paymentMethod,
      };

      const placed = await orderService.placeOrder(orderInput, tx);

      return placed;
    });

    // Notification dispatch (Phase 3B) — scheduled via `after()` so it runs once the
    // response has already been sent back to the customer (SMTP/SMS latency
    // no longer sits in the checkout critical path), while still being
    // guaranteed to run before the function instance is torn down — unlike a
    // bare un-awaited call, which can be cut off mid-flight. Order creation,
    // inventory deduction, and timeline creation above are all unaffected —
    // this only defers the notification side effect. A notification failure
    // must never affect a successful checkout, so it's still just logged.
    if (result.timelineEntryId) {
      const orderId = result.order.id;
      const timelineEntryId = result.timelineEntryId;
      after(() =>
        dispatchOrderTimelineNotification({ orderId, timelineEntryId }).catch((error) => {
          console.error("[submitStorefrontOrderAction] Notification dispatch failed:", error);
        }),
      );
    }

    let rawSetupToken: string | undefined;
    if (accountCreated && createdNewUserId) {
      rawSetupToken = randomBytes(32).toString("hex");
      const setupTokenHash = createHash("sha256").update(rawSetupToken).digest("hex");
      await prisma.verification.create({
        data: {
          identifier: `checkout_setup:${createdNewUserId}:${result.order.id}`,
          value: setupTokenHash,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes expiration
        },
      });
    }

    try {
      revalidatePath("/", "layout");
      revalidatePath("/admin/orders");
      revalidatePath("/admin");
    } catch {
      // Best effort revalidation — ignore errors outside Next.js request context
    }

    return {
      success: true as const,
      order: result.order,
      orderNumber: result.order.orderNumber,
      accountCreated,
      isExistingUser,
      accountExists,
      userPhone: normalizedPhone,
      setupToken: rawSetupToken,
    };
  } catch (error: unknown) {
    // Rollback atomic account creation and setup tokens if order placement failed
    if (createdNewUserId) {
      try {
        await prisma.verification.deleteMany({
          where: { identifier: { startsWith: `checkout_setup:${createdNewUserId}:` } },
        });
        await prisma.order.deleteMany({ where: { userId: createdNewUserId } });
        await prisma.address.deleteMany({ where: { userId: createdNewUserId } });
        await prisma.account.deleteMany({ where: { userId: createdNewUserId } });
        await prisma.userRole.deleteMany({ where: { userId: createdNewUserId } });
        await prisma.user.delete({ where: { id: createdNewUserId } });
      } catch (rollbackErr) {
        console.error("[submitStorefrontOrderAction] Failed to rollback account creation:", rollbackErr);
      }
    }

    // A concurrent duplicate submission (e.g. a double-click that raced past
    // the pre-check above) hits the DB's unique constraint on idempotencyKey
    // instead of erroring twice — recover by returning the order the other
    // request already created.
    if (input.idempotencyKey && isIdempotencyKeyConflict(error)) {
      const existing = await findOrderByIdempotencyKey(input.idempotencyKey);
      if (existing) {
        return { success: true as const, order: existing, orderNumber: existing.orderNumber };
      }
    }

    // A raw Prisma unique-constraint error (e.g. two near-simultaneous
    // checkouts entering the same phone) would otherwise surface a technical
    // message like "Unique constraint failed on the fields: (`phone`)"
    // straight to the customer.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const target = (error.meta as { target?: unknown })?.target;
      const targetStr = Array.isArray(target) ? target.join(",") : String(target || "");
      if (targetStr.includes("phone") || targetStr.includes("email")) {
        console.error("[submitStorefrontOrderAction] Error:", error.message);
        return {
          success: false as const,
          error: "এই ফোন নম্বর দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট আছে। চালিয়ে যেতে অনুগ্রহ করে লগ ইন করুন।",
        };
      }
    }

    const sanitizedMsg = sanitizeCheckoutError(error, ORDER_FAILED_MESSAGE);
    return {
      success: false as const,
      error: sanitizedMsg,
    };
  }
}

export interface SetCheckoutAccountPasswordInput {
  orderNumber: string;
  phone: string;
  password: string;
  confirmPassword: string;
  setupToken: string;
}

export async function setCheckoutAccountPasswordAction(
  input: SetCheckoutAccountPasswordInput,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { orderNumber, phone, password, confirmPassword, setupToken } = input;

    if (!setupToken || typeof setupToken !== "string" || !setupToken.trim()) {
      return { success: false, error: "সঠিক সেটআপ টোকেন প্রয়োজন।" };
    }
    if (!password || password.length < 8) {
      return { success: false, error: "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।" };
    }
    if (password !== confirmPassword) {
      return { success: false, error: "পাসওয়ার্ড দুটি মেলেনি।" };
    }

    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) {
      return { success: false, error: "ফোন নম্বর সঠিক নয়।" };
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { user: true },
    });

    if (!order || !order.user || normalizePhone(order.user.phone) !== normalizedPhone) {
      return { success: false, error: "এই ফোন নম্বরের কোনো অর্ডার বা অ্যাকাউন্ট পাওয়া যায়নি।" };
    }

    // Compute token hash to match server-side sha256 storage
    const setupTokenHash = createHash("sha256").update(setupToken.trim()).digest("hex");
    const identifier = `checkout_setup:${order.user.id}:${order.id}`;

    // Verify token exists, matches, and is unexpired
    const verificationRecord = await prisma.verification.findFirst({
      where: {
        identifier,
        value: setupTokenHash,
        expiresAt: { gt: new Date() },
      },
    });

    if (!verificationRecord) {
      return {
        success: false,
        error: "পাসওয়ার্ড সেটআপের লিংকটি সঠিক নয় বা মেয়াদ শেষ হয়েছে। অনুগ্রহ করে লগ ইন করুন অথবা পাসওয়ার্ড রিসেট করুন।",
      };
    }

    const passwordHash = await hashPassword(password);

    // Atomically set password AND delete token (making token strictly single-use)
    await prisma.$transaction([
      prisma.user.update({
        where: { id: order.user.id },
        data: { passwordHash },
      }),
      prisma.account.updateMany({
        where: { userId: order.user.id, providerId: "credential" },
        data: { password: passwordHash },
      }),
      prisma.verification.delete({
        where: { id: verificationRecord.id },
      }),
    ]);

    return { success: true };
  } catch (error) {
    console.error("[setCheckoutAccountPasswordAction] Error setting password:", error);
    return { success: false, error: "পাসওয়ার্ড সেট করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।" };
  }
}

/** Validates a coupon against the real Coupon table for the current cart subtotal. */
export async function validateCouponAction(code: string, subtotal: number) {
  // Resolve the session so the per-user redemption limit is enforced at apply
  // time too — an authenticated customer who exhausted their quota sees the
  // rejection in the coupon box instead of at Place Order.
  const identity = await tryGetAuthenticatedUser();
  return resolveCoupon(code, subtotal, identity?.id);
}

export async function getLatestCustomerOrderAction(): Promise<PlacedOrder | null> {
  try {
    // Requires a real session and is scoped to that user's own orders only —
    // guests fall through to the sessionStorage copy the checkout page already
    // saves locally (see OrderSuccess.tsx), so this never has to widen access
    // to satisfy the guest flow.
    const identity = await tryGetAuthenticatedUser();
    if (!identity) return null;

    const dbOrder = await prisma.order.findFirst({
      where: { userId: identity.id },
      orderBy: { createdAt: "desc" },
      include: {
        items: true,
        shippingAddress: true,
        user: true,
      },
    });
    if (!dbOrder) return null;

    // OrderItem has no direct Product relation (only a denormalized productId +
    // productName snapshot), so the real slug/image have to be looked up
    // separately. "/products/default.svg" (the previous fallback) does not
    // exist anywhere under public/ and rendered a broken image on every order.
    const productIds = [...new Set(dbOrder.items.map((i) => i.productId))];
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        slug: true,
        images: {
          orderBy: { position: "asc" },
          take: 1,
          select: { url: true, mediaAsset: { select: { publicUrl: true } } },
        },
      },
    });
    const productById = new Map(products.map((p) => [p.id, p]));

    const placedOrder: PlacedOrder = {
      orderNumber: dbOrder.orderNumber,
      placedAt: dbOrder.createdAt.toISOString(),
      items: dbOrder.items.map((i) => {
        const product = productById.get(i.productId);
        const slug = product?.slug ?? i.productName.toLowerCase().replace(/\s+/g, "-");
        return {
          product: {
            id: i.productId,
            slug,
            name: i.productName,
            brand: "Priyo Shop",
            price: Number(i.unitPrice),
            originalPrice: Number(i.unitPrice),
            image: (product?.images[0] ? getMediaUrl(product.images[0]) : "") || `/products/${slug}-1.svg`,
            tone: "amber",
            inStock: true,
          },
          quantity: i.quantity,
        };
      }),
      contact: {
        fullName: dbOrder.shippingAddress?.fullName || dbOrder.user?.name || "Customer",
        phone: dbOrder.shippingAddress?.phone || dbOrder.user?.phone || "",
        email: dbOrder.user?.email || "",
      },
      address: {
        line1: dbOrder.shippingAddress?.line1 || dbOrder.shippingAddressId || "",
        line2: dbOrder.shippingAddress?.line2 || "",
        city: dbOrder.shippingAddress?.city || "Dhaka",
        district: dbOrder.shippingAddress?.district || "Dhaka",
        postcode: dbOrder.shippingAddress?.postcode || "1000",
      },
      deliveryMethod: {
        id: "standard",
        label: "ডেলিভারি",
        description: "ঠিকানায় ডেলিভারি",
        fee: Number(dbOrder.shippingTotal || 0),
        etaDays: "",
      },
      paymentMethod: {
        id: "cod",
        label: "ক্যাশ অন ডেলিভারি",
        description: "পণ্য হাতে পেয়ে টাকা দিন",
        enabled: true,
      },
      coupon: null,
      totals: {
        subtotal: Number(dbOrder.subtotal || 0),
        deliveryFee: Number(dbOrder.shippingTotal || 0),
        discount: Number(dbOrder.discountTotal || 0),
        total: Number(dbOrder.grandTotal || 0),
      },
    };

    return placedOrder;
  } catch (error) {
    console.error("getLatestCustomerOrderAction error:", error);
    return null;
  }
}

export interface CartInventoryValidationItemInput {
  productId: string;
  variantId?: string | null;
  quantity: number;
}

export interface CartInventoryIssue {
  productId: string;
  variantId?: string | null;
  productName: string;
  requestedQuantity: number;
  availableQuantity: number;
  isOutOfStock: boolean;
  isInsufficient: boolean;
  reason: "NOT_FOUND" | "INACTIVE" | "VARIANT_NOT_FOUND" | "OUT_OF_STOCK" | "INSUFFICIENT_STOCK";
  message: string;
}

export interface CartInventoryValidationResult {
  success: boolean;
  valid: boolean;
  issues: CartInventoryIssue[];
}

/**
 * Lightweight, non-mutating server action to revalidate client cart items
 * against live PostgreSQL database inventory before checkout.
 * Detects: deleted/missing products, inactive products, missing variants,
 * zero stock, and requested quantity exceeding available stock.
 */
export async function validateCartInventoryAction(
  items: CartInventoryValidationItemInput[]
): Promise<CartInventoryValidationResult> {
  try {
    if (!Array.isArray(items) || items.length === 0) {
      return { success: true, valid: true, issues: [] };
    }

    const productIds = [...new Set(items.map((i) => i.productId).filter(Boolean))];
    if (productIds.length === 0) {
      return { success: true, valid: true, issues: [] };
    }

    const dbProducts = await prisma.product.findMany({
      where: { id: { in: productIds }, deletedAt: null },
      select: {
        id: true,
        name: true,
        status: true,
        variants: {
          orderBy: { position: "asc" },
          select: {
            id: true,
            name: true,
            sku: true,
            inventory: {
              select: {
                quantity: true,
                reserved: true,
              },
            },
          },
        },
      },
    });

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));
    const issues: CartInventoryIssue[] = [];

    for (const item of items) {
      const requestedQuantity = Math.max(1, Number(item.quantity) || 1);
      const product = productMap.get(item.productId);

      if (!product) {
        issues.push({
          productId: item.productId,
          variantId: item.variantId,
          productName: "Selected Product",
          requestedQuantity,
          availableQuantity: 0,
          isOutOfStock: true,
          isInsufficient: false,
          reason: "NOT_FOUND",
          message: "এই পণ্যটি আর পাওয়া যাচ্ছে না।",
        });
        continue;
      }

      if (product.status !== "ACTIVE") {
        issues.push({
          productId: product.id,
          variantId: item.variantId,
          productName: product.name,
          requestedQuantity,
          availableQuantity: 0,
          isOutOfStock: true,
          isInsufficient: false,
          reason: "INACTIVE",
          message: `"${product.name}" বর্তমানে কেনার জন্য পাওয়া যাচ্ছে না।`,
        });
        continue;
      }

      // Resolve variant
      const variant = item.variantId
        ? product.variants.find((v) => v.id === item.variantId)
        : product.variants[0];

      if (item.variantId && !variant) {
        issues.push({
          productId: product.id,
          variantId: item.variantId,
          productName: product.name,
          requestedQuantity,
          availableQuantity: 0,
          isOutOfStock: true,
          isInsufficient: false,
          reason: "VARIANT_NOT_FOUND",
          message: `"${product.name}" পণ্যের নির্বাচিত অপশনটি আর পাওয়া যাচ্ছে না।`,
        });
        continue;
      }

      // Calculate available quantity
      const inv = variant?.inventory;
      const availableQuantity = inv ? Math.max(0, (inv.quantity || 0) - (inv.reserved || 0)) : 0;

      if (availableQuantity === 0) {
        issues.push({
          productId: product.id,
          variantId: variant?.id ?? null,
          productName: product.name,
          requestedQuantity,
          availableQuantity: 0,
          isOutOfStock: true,
          isInsufficient: false,
          reason: "OUT_OF_STOCK",
          message: `"${product.name}" বর্তমানে স্টকে নেই।`,
        });
      } else if (requestedQuantity > availableQuantity) {
        issues.push({
          productId: product.id,
          variantId: variant?.id ?? null,
          productName: product.name,
          requestedQuantity,
          availableQuantity,
          isOutOfStock: false,
          isInsufficient: true,
          reason: "INSUFFICIENT_STOCK",
          message: `"${product.name}" পণ্যের মাত্র ${availableQuantity}টি স্টকে আছে (আপনি চেয়েছেন: ${requestedQuantity}টি)।`,
        });
      }
    }

    return {
      success: true,
      valid: issues.length === 0,
      issues,
    };
  } catch (err) {
    console.error("[validateCartInventoryAction] Error:", err);
    return {
      success: false,
      valid: false,
      issues: [
        {
          productId: "",
          productName: "Cart Items",
          requestedQuantity: 0,
          availableQuantity: 0,
          isOutOfStock: false,
          isInsufficient: false,
          reason: "NOT_FOUND",
          message: "স্টক যাচাই করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।",
        },
      ],
    };
  }
}

