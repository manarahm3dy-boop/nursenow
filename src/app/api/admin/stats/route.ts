import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gte, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, patients, services } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireApiPermission("stats.view");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const range = req.nextUrl.searchParams.get("range") || "30d";
    const now = new Date();
    let startDate: Date | null = null;

    if (range === "7d") {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === "30d") {
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (range === "90d") {
      startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    }

    const orderWhere = startDate
      ? and(isNull(orders.deletedAt), gte(orders.createdAt, startDate))
      : isNull(orders.deletedAt);

    const allOrders = await db
      .select({
        id: orders.id,
        status: orders.status,
        priceSnapshot: orders.priceSnapshot,
        serviceNameSnapshot: orders.serviceNameSnapshot,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(orderWhere)
      .orderBy(desc(orders.createdAt));

    let totalOrders = 0;
    let newOrders = 0;
    let inProgressOrders = 0;
    let completedOrders = 0;
    let cancelledOrders = 0;
    let totalValue = 0;

    const statusCounts: Record<string, number> = {
      NEW: 0,
      UNDER_REVIEW: 0,
      CONTACTED: 0,
      CONFIRMED: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };

    const serviceCounts = new Map<string, { name: string; count: number; revenue: number }>();

    for (const o of allOrders) {
      totalOrders += 1;
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
      const price = Number(o.priceSnapshot) || 0;

      if (o.status !== "CANCELLED") {
        totalValue += price;
      }

      if (o.status === "NEW") newOrders += 1;
      else if (o.status === "COMPLETED") completedOrders += 1;
      else if (o.status === "CANCELLED") cancelledOrders += 1;
      else inProgressOrders += 1; // UNDER_REVIEW, CONTACTED, CONFIRMED, IN_PROGRESS

      const svc = serviceCounts.get(o.serviceNameSnapshot) || {
        name: o.serviceNameSnapshot,
        count: 0,
        revenue: 0,
      };
      svc.count += 1;
      if (o.status !== "CANCELLED") svc.revenue += price;
      serviceCounts.set(o.serviceNameSnapshot, svc);
    }

    // 7-day and 30-day daily series
    const buildDailySeries = (days: number) => {
      const series: { date: string; label: string; count: number; value: number }[] = [];
      const map = new Map<string, { count: number; value: number }>();

      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const key = d.toISOString().slice(0, 10);
        map.set(key, { count: 0, value: 0 });
      }

      for (const o of allOrders) {
        const key = new Date(o.createdAt).toISOString().slice(0, 10);
        const entry = map.get(key);
        if (entry) {
          entry.count += 1;
          if (o.status !== "CANCELLED") {
            entry.value += Number(o.priceSnapshot) || 0;
          }
        }
      }

      for (const [date, val] of map.entries()) {
        const d = new Date(date);
        const label = new Intl.DateTimeFormat("ar-EG", {
          month: "short",
          day: "numeric",
        }).format(d);
        series.push({ date, label, count: val.count, value: val.value });
      }
      return series;
    };

    const [{ count: totalPatients }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(patients);

    const [{ count: activeServices }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(services)
      .where(and(eq(services.isActive, true), isNull(services.deletedAt)));

    const topServices = Array.from(serviceCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return NextResponse.json({
      kpis: {
        totalOrders,
        newOrders,
        inProgressOrders,
        completedOrders,
        cancelledOrders,
        totalPatients,
        activeServices,
        totalValue,
      },
      charts: {
        last7Days: buildDailySeries(7),
        last30Days: buildDailySeries(30),
        topServices,
        statusDistribution: Object.entries(statusCounts).map(([status, count]) => ({
          status,
          count,
        })),
      },
    });
  } catch (err) {
    console.error("Stats error:", err);
    return NextResponse.json({ error: "تعذر تحميل الإحصائيات" }, { status: 500 });
  }
}
