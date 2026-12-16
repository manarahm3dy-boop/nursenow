import { NextRequest, NextResponse } from "next/server";
import { and, eq, gte, isNull, lte, ne } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";

export async function GET(req: NextRequest) {
  try {
    const dateStr = req.nextUrl.searchParams.get("date"); // YYYY-MM-DD
    const nurseId = req.nextUrl.searchParams.get("nurseId");

    if (!dateStr) {
      return NextResponse.json({ bookedHours: [] });
    }

    const start = new Date(`${dateStr}T00:00:00`);
    const end = new Date(`${dateStr}T23:59:59`);
    if (Number.isNaN(start.getTime())) {
      return NextResponse.json({ bookedHours: [] });
    }

    const conditions = [
      isNull(orders.deletedAt),
      ne(orders.status, "CANCELLED"),
      gte(orders.scheduledAt, start),
      lte(orders.scheduledAt, end),
    ];

    if (nurseId) {
      conditions.push(eq(orders.nurseId, nurseId));
    }

    const rows = await db
      .select({ scheduledAt: orders.scheduledAt, nurseId: orders.nurseId })
      .from(orders)
      .where(and(...conditions));

    const bookedHours = rows.map((r) => {
      const d = new Date(r.scheduledAt);
      return `${String(d.getHours()).padStart(2, "0")}:00`;
    });

    return NextResponse.json({ bookedHours: Array.from(new Set(bookedHours)) });
  } catch {
    return NextResponse.json({ bookedHours: [] });
  }
}
