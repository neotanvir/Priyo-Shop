import type { Prisma } from "@prisma/client";

/**
 * Audit trail for on-hand stock changes made by the order lifecycle.
 *
 * Admin stock adjustments and reservations already write an `InventoryLog` row.
 * The order paths change `Inventory.quantity` with their own conditional SQL /
 * `updateMany` (kept as-is for oversell protection), so they record the movement
 * here, inside the same transaction, right after the stock change succeeds.
 * Recording never changes stock and never throws for a missing inventory row.
 */

export const STOCK_REASON = {
  ORDER_PLACED: "ORDER_PLACED",
  ORDER_RESTOCK: "ORDER_RESTOCK",
  ORDER_REOPENED: "ORDER_REOPENED",
} as const;

export type StockReason = (typeof STOCK_REASON)[keyof typeof STOCK_REASON];

/** Inventory state read right after a stock change. */
export interface StockSnapshot {
  inventoryId: string;
  variantId: string;
  quantity: number;
  reserved: number;
}

export interface StockMovement {
  /** Signed change to on-hand quantity (negative = stock out). */
  quantityDelta: number;
  reason: StockReason;
  /** The order the movement belongs to. */
  referenceId: string;
  actorId?: string | null;
}

/** Reads the inventory row for a variant; null when the variant has none. */
export async function snapshotStock(
  tx: Prisma.TransactionClient,
  variantId: string,
): Promise<StockSnapshot | null> {
  const inventory = await tx.inventory.findUnique({
    where: { variantId },
    select: { id: true, quantity: true, reserved: true },
  });
  if (!inventory) return null;
  return {
    inventoryId: inventory.id,
    variantId,
    quantity: inventory.quantity,
    reserved: inventory.reserved,
  };
}

/** Writes one InventoryLog row for a stock movement, using a snapshot taken after the change. */
export async function writeStockLog(
  tx: Prisma.TransactionClient,
  snapshot: StockSnapshot,
  movement: StockMovement,
): Promise<void> {
  await tx.inventoryLog.create({
    data: {
      inventoryId: snapshot.inventoryId,
      variantId: snapshot.variantId,
      quantityDelta: movement.quantityDelta,
      reservedDelta: 0,
      quantityAfter: snapshot.quantity,
      reservedAfter: snapshot.reserved,
      reason: movement.reason,
      referenceId: movement.referenceId,
      actorId: movement.actorId ?? null,
    },
  });
}

/** Snapshots the variant's inventory now and logs the movement; no-op when the variant has no inventory row. */
export async function recordStockMovement(
  tx: Prisma.TransactionClient,
  variantId: string,
  movement: StockMovement,
): Promise<void> {
  const snapshot = await snapshotStock(tx, variantId);
  if (!snapshot) return;
  await writeStockLog(tx, snapshot, movement);
}
