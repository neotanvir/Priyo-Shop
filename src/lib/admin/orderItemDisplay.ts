import type { AdminOrderItem } from "@/lib/admin/store/types";

/** The subset of a persisted `OrderItem` (+ optional variant) the admin view needs. */
export interface OrderItemRecord {
  id: string;
  productId?: string | null;
  productName: string;
  sku?: string | null;
  unitPrice: number | string | { toString(): string };
  quantity: number;
  variant?: { name?: string | null } | null;
}

/**
 * Maps a persisted order line to the admin view model. The SKU is the one frozen
 * on the line at order time (never the product id), and the variant name is
 * carried through so the admin can tell variants of one product apart.
 */
export function toAdminOrderItem(record: OrderItemRecord): AdminOrderItem {
  return {
    id: record.id,
    productId: record.productId || null,
    name: record.productName,
    sku: record.sku || null,
    variantName: record.variant?.name?.trim() || null,
    quantity: record.quantity,
    price: Number(record.unitPrice),
    discount: 0,
  };
}

/**
 * SKU shown on an order line: the SKU stored on the line wins; a product-level
 * SKU is only a fallback for older/manual lines. Never the internal product id.
 */
export function orderItemSkuLabel(item: Pick<AdminOrderItem, "sku">, productSku?: string | null): string {
  return item.sku?.trim() || productSku?.trim() || "—";
}
