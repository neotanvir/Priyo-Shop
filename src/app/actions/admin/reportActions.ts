"use server";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/serverAuth";

/**
 * All reports read only immutable snapshot fields already stored on Order/
 * OrderItem at order-creation time (subtotal, shippingTotal, discountTotal,
 * and each line's unitCost) — never the live Product catalog. A product's
 * price/cost can change after an order is placed; the order's own snapshot is
 * what actually happened financially.
 */

export interface ReportRangeInput {
  /** ISO date strings — parsed to Date server-side rather than accepting a Date across the action boundary. */
  start: string;
  end: string;
}

function parseRange(input: ReportRangeInput): { start: Date; end: Date } {
  return { start: new Date(input.start), end: new Date(input.end) };
}

// ---------------------------------------------------------------------------
// Sales Report
// ---------------------------------------------------------------------------

export interface SalesReportData {
  totalSales: number;
  totalOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
}

export async function getSalesReportAction(
  input: ReportRangeInput,
): Promise<{ success: boolean; data?: SalesReportData; error?: string }> {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const { start, end } = parseRange(input);
    const inRange = { createdAt: { gte: start, lte: end } };

    const [totals, deliveredOrders, cancelledOrders] = await Promise.all([
      prisma.order.aggregate({
        where: { ...inRange, status: { not: "CANCELLED" } },
        _sum: { subtotal: true },
        _count: { _all: true },
      }),
      prisma.order.count({ where: { ...inRange, status: "DELIVERED" } }),
      prisma.order.count({ where: { ...inRange, status: "CANCELLED" } }),
    ]);

    return {
      success: true,
      data: {
        totalSales: Number(totals._sum.subtotal || 0),
        totalOrders: totals._count._all,
        deliveredOrders,
        cancelledOrders,
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load sales report.";
    return { success: false, error: message };
  }
}

// ---------------------------------------------------------------------------
// Daily Report
// ---------------------------------------------------------------------------

export interface DailyReportRow {
  date: string; // YYYY-MM-DD
  revenue: number;
  productCost: number;
  grossProfit: number;
  discounts: number;
  orders: number;
}

export async function getDailyReportAction(
  input: ReportRangeInput,
): Promise<{ success: boolean; data?: DailyReportRow[]; error?: string }> {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const { start, end } = parseRange(input);

    const orders = await prisma.order.findMany({
      where: { createdAt: { gte: start, lte: end }, status: { not: "CANCELLED" } },
      select: {
        createdAt: true,
        subtotal: true,
        discountTotal: true,
        items: { select: { unitCost: true, quantity: true } },
      },
    });

    const byDay = new Map<string, DailyReportRow>();
    for (const o of orders) {
      const day = o.createdAt.toISOString().slice(0, 10);
      const row =
        byDay.get(day) ??
        ({ date: day, revenue: 0, productCost: 0, grossProfit: 0, discounts: 0, orders: 0 } as DailyReportRow);

      row.revenue += Number(o.subtotal);
      row.productCost += o.items.reduce((sum, i) => sum + Number(i.unitCost) * i.quantity, 0);
      row.discounts += Number(o.discountTotal);
      row.orders += 1;
      byDay.set(day, row);
    }

    const rows = [...byDay.values()]
      .map((row) => ({ ...row, grossProfit: row.revenue - row.productCost - row.discounts }))
      .sort((a, b) => (a.date < b.date ? -1 : 1));

    return { success: true, data: rows };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load daily report.";
    return { success: false, error: message };
  }
}

// ---------------------------------------------------------------------------
// Business Report
// ---------------------------------------------------------------------------

export interface BusinessReportData {
  totalRevenue: number;
  productCost: number;
  discounts: number;
  shippingCollected: number;
  grossProfit: number;
}

export async function getBusinessReportAction(
  input: ReportRangeInput,
): Promise<{ success: boolean; data?: BusinessReportData; error?: string }> {
  try {
    await requireRole(["ADMIN", "SUPER_ADMIN"]);
    const { start, end } = parseRange(input);
    const where = { createdAt: { gte: start, lte: end }, status: { not: "CANCELLED" as const } };

    const [totals, items] = await Promise.all([
      prisma.order.aggregate({
        where,
        _sum: { subtotal: true, discountTotal: true, shippingTotal: true },
      }),
      prisma.orderItem.findMany({
        where: { order: where },
        select: { unitCost: true, quantity: true },
      }),
    ]);

    const totalRevenue = Number(totals._sum.subtotal || 0);
    const discounts = Number(totals._sum.discountTotal || 0);
    const productCost = items.reduce((sum, i) => sum + Number(i.unitCost) * i.quantity, 0);

    return {
      success: true,
      data: {
        totalRevenue,
        productCost,
        discounts,
        shippingCollected: Number(totals._sum.shippingTotal || 0),
        grossProfit: totalRevenue - productCost - discounts,
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load business report.";
    return { success: false, error: message };
  }
}
