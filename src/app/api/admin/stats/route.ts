import { NextRequest, NextResponse } from "next/server";
import { and, asc, desc, eq, gte, isNull, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { nurses, orders, patients, payments, services } from "@/db/schema";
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
        orderNumber: orders.orderNumber,
        patientName: orders.patientName,
        phone: orders.phone,
        status: orders.status,
        paymentStatus: orders.paymentStatus,
        priceSnapshot: orders.priceSnapshot,
        serviceNameSnapshot: orders.serviceNameSnapshot,
        scheduledAt: orders.scheduledAt,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(orderWhere)
      .orderBy(desc(orders.createdAt));

    let totalOrders = 0;
    let newOrders = 0;
    let confirmedOrders = 0;
    let completedOrders = 0;
    let cancelledOrders = 0;

    const statusCounts: Record<string, number> = {
      NEW: 0,
      UNDER_REVIEW: 0,
      CONFIRMED: 0,
      NURSE_ASSIGNED: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };

    const serviceCounts = new Map<string, { name: string; count: number }>();

    for (const o of allOrders) {
      totalOrders += 1;
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;

      if (o.status === "NEW") newOrders += 1;
      else if (o.status === "CONFIRMED" || o.status === "NURSE_ASSIGNED") confirmedOrders += 1;
      else if (o.status === "COMPLETED") completedOrders += 1;
      else if (o.status === "CANCELLED") cancelledOrders += 1;

      const svc = serviceCounts.get(o.serviceNameSnapshot) || {
        name: o.serviceNameSnapshot,
        count: 0,
      };
      svc.count += 1;
      serviceCounts.set(o.serviceNameSnapshot, svc);
    }

    // Revenue: ONLY verified PAID payments count as revenue!
    const paidPayments = await db
      .select({
        amount: payments.amount,
        reviewedAt: payments.reviewedAt,
        createdAt: payments.createdAt,
      })
      .from(payments)
      .where(eq(payments.status, "PAID"));

    const totalRevenue = paidPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    const [{ pendingPaymentsCount, pendingPaymentsAmount }] = await db
      .select({
        pendingPaymentsCount: sql<number>`count(*)::int`,
        pendingPaymentsAmount: sql<number>`coalesce(sum(${orders.priceSnapshot}), 0)::float`,
      })
      .from(orders)
      .where(
        and(
          isNull(orders.deletedAt),
          ne(orders.status, "CANCELLED"),
          sql`${orders.paymentStatus} IN ('PENDING', 'UNDER_REVIEW')`
        )
      );

    const buildDailySeries = (days: number) => {
      const series: { date: string; label: string; count: number; revenue: number }[] = [];
      const map = new Map<string, { count: number; revenue: number }>();

      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const key = d.toISOString().slice(0, 10);
        map.set(key, { count: 0, revenue: 0 });
      }

      for (const o of allOrders) {
        const key = new Date(o.createdAt).toISOString().slice(0, 10);
        const entry = map.get(key);
        if (entry) entry.count += 1;
      }

      for (const p of paidPayments) {
        const dt = p.reviewedAt || p.createdAt;
        const key = new Date(dt).toISOString().slice(0, 10);
        const entry = map.get(key);
        if (entry) entry.revenue += Number(p.amount) || 0;
      }

      for (const [date, val] of map.entries()) {
        const d = new Date(date);
        const label = new Intl.DateTimeFormat("ar-EG", {
          month: "short",
          day: "numeric",
        }).format(d);
        series.push({ date, label, count: val.count, revenue: val.revenue });
      }
      return series;
    };

    const [{ count: totalCustomers }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(patients);

    const [{ count: totalNurses }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(nurses)
      .where(and(eq(nurses.isActive, true), isNull(nurses.deletedAt)));

    const [{ count: activeServices }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(services)
      .where(and(eq(services.isActive, true), isNull(services.deletedAt)));

    const upcomingCalendar = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        patientName: orders.patientName,
        serviceNameSnapshot: orders.serviceNameSnapshot,
        scheduledAt: orders.scheduledAt,
        status: orders.status,
      })
      .from(orders)
      .where(
        and(
          isNull(orders.deletedAt),
          ne(orders.status, "CANCELLED"),
          gte(orders.scheduledAt, new Date(now.getTime() - 2 * 60 * 60 * 1000))
        )
      )
      .orderBy(asc(orders.scheduledAt))
      .limit(6);

    const topServices = Array.from(serviceCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return NextResponse.json({
      kpis: {
        totalOrders,
        newOrders,
        confirmedOrders,
        completedOrders,
        cancelledOrders,
        totalNurses,
        totalCustomers,
        activeServices,
        totalRevenue,
        pendingPaymentsCount,
        pendingPaymentsAmount,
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
      recentBookings: allOrders.slice(0, 8),
      upcomingCalendar,
    });
  } catch (err) {
    console.error("Stats error:", err);
    return NextResponse.json({ error: "تعذر تحميل الإحصائيات" }, { status: 500 });
  }
}
