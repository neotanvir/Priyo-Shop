import assert from "node:assert";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Prisma } from "@prisma/client";
import { STOCK_REASON, recordStockMovement, snapshotStock, writeStockLog } from "./stockLedger";

/**
 * Regression tests for defect D4 (2026-10-20): placing an order deducted stock
 * but wrote no InventoryLog row, so the stock history could not explain the drop.
 * The order paths (placement, restock on cancel/return, re-deduct on reopen) now
 * record every on-hand movement through this ledger.
 */

interface FakeLogRow {
  inventoryId: string;
  variantId: string;
  quantityDelta: number;
  reservedDelta: number;
  quantityAfter: number;
  reservedAfter: number;
  reason: string;
  referenceId: string | null;
  actorId: string | null;
}

function fakeTx(inventory: Record<string, { id: string; quantity: number; reserved: number }>) {
  const logs: FakeLogRow[] = [];
  const tx = {
    inventory: {
      findUnique: async ({ where }: { where: { variantId: string } }) => inventory[where.variantId] ?? null,
    },
    inventoryLog: {
      create: async ({ data }: { data: FakeLogRow }) => {
        logs.push(data);
        return data;
      },
    },
  } as unknown as Prisma.TransactionClient;
  return { tx, logs };
}

export function runStockLedgerTests() {
  console.log("=== STOCK LEDGER (D4) REGRESSION TESTS ===");

  // 1. A movement is logged with the post-change quantity, the order reference and a negative delta
  return (async () => {
    {
      const { tx, logs } = fakeTx({ "v-nav": { id: "inv-1", quantity: 15, reserved: 0 } });
      await recordStockMovement(tx, "v-nav", {
        quantityDelta: -1,
        reason: STOCK_REASON.ORDER_PLACED,
        referenceId: "order-1",
        actorId: "user-1",
      });
      assert.strictEqual(logs.length, 1, "exactly one log row is written");
      assert.deepStrictEqual(logs[0], {
        inventoryId: "inv-1",
        variantId: "v-nav",
        quantityDelta: -1,
        reservedDelta: 0,
        quantityAfter: 15,
        reservedAfter: 0,
        reason: "ORDER_PLACED",
        referenceId: "order-1",
        actorId: "user-1",
      });
      console.log("  ✅ PASS: 1. a stock movement is logged with delta, quantity after, reason and order reference");
    }

    // 2. A variant without an inventory row is skipped safely (never breaks an order)
    {
      const { tx, logs } = fakeTx({});
      await recordStockMovement(tx, "missing", {
        quantityDelta: 2,
        reason: STOCK_REASON.ORDER_RESTOCK,
        referenceId: "order-2",
      });
      assert.strictEqual(logs.length, 0, "no log for a variant without inventory");
      assert.strictEqual(await snapshotStock(tx, "missing"), null, "snapshot is null without inventory");
      console.log("  ✅ PASS: 2. missing inventory row is skipped without error");
    }

    // 3. Guest orders (no actor) log a null actor; a stored snapshot is used as-is for later logging
    {
      const { tx, logs } = fakeTx({ "v-grey": { id: "inv-2", quantity: 24, reserved: 3 } });
      const snapshot = await snapshotStock(tx, "v-grey");
      assert.ok(snapshot, "snapshot exists");
      await writeStockLog(tx, snapshot, {
        quantityDelta: -1,
        reason: STOCK_REASON.ORDER_PLACED,
        referenceId: "order-3",
      });
      assert.strictEqual(logs[0].actorId, null, "guest/system movements have no actor");
      assert.strictEqual(logs[0].reservedAfter, 3, "reserved count is recorded from the snapshot");
      console.log("  ✅ PASS: 3. snapshot-based logging keeps reserved stock and a null actor");
    }

    // 4. The three order paths are wired to the ledger (source guard, DB-free)
    {
      const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
      const placement = read("src/lib/repositories/prisma/PrismaOrderRepository.ts");
      assert.ok(placement.includes("writeStockLog(") && placement.includes("STOCK_REASON.ORDER_PLACED"), "placement logs stock");
      const service = read("src/lib/services/orderService.ts");
      assert.ok(service.includes("STOCK_REASON.ORDER_RESTOCK"), "restock on cancel/return logs stock");
      assert.ok(service.includes("STOCK_REASON.ORDER_REOPENED"), "re-deduct on reopen logs stock");
      console.log("  ✅ PASS: 4. placement, restock and reopen paths all record stock movements");
    }

    console.log("=== STOCK LEDGER TESTS PASSED ===");
  })();
}
