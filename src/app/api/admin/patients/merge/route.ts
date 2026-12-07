import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { orders, patients } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

const mergeSchema = z.object({
  sourcePatientId: z.string().uuid(),
  targetPatientId: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission("patients.merge");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = mergeSchema.safeParse(body);
    if (!parsed.success || parsed.data.sourcePatientId === parsed.data.targetPatientId) {
      return NextResponse.json({ error: "معرفات المرضى غير صالحة للدمج" }, { status: 400 });
    }

    const { sourcePatientId, targetPatientId } = parsed.data;
    const source = await db.query.patients.findFirst({
      where: eq(patients.id, sourcePatientId),
    });
    const target = await db.query.patients.findFirst({
      where: eq(patients.id, targetPatientId),
    });

    if (!source || !target) {
      return NextResponse.json({ error: "أحد سجلي المرضى غير موجود" }, { status: 404 });
    }

    // Move all orders from source to target
    await db
      .update(orders)
      .set({ patientId: targetPatientId, updatedAt: new Date() })
      .where(eq(orders.patientId, sourcePatientId));

    // Recalculate totals on target
    const [{ totalCount, totalSum, minDate, maxDate }] = await db
      .select({
        totalCount: sql<number>`count(*)::int`,
        totalSum: sql<string>`coalesce(sum(${orders.priceSnapshot}), 0)::text`,
        minDate: sql<Date | null>`min(${orders.createdAt})`,
        maxDate: sql<Date | null>`max(${orders.createdAt})`,
      })
      .from(orders)
      .where(and(eq(orders.patientId, targetPatientId), isNull(orders.deletedAt)));

    await db
      .update(patients)
      .set({
        secondaryPhone: target.secondaryPhone || source.primaryPhone,
        totalOrders: totalCount,
        totalSpent: totalSum,
        firstOrderAt: minDate ?? target.firstOrderAt,
        lastOrderAt: maxDate ?? target.lastOrderAt,
        updatedAt: new Date(),
      })
      .where(eq(patients.id, targetPatientId));

    await db.delete(patients).where(eq(patients.id, sourcePatientId));

    await logActivity({
      userId: auth.user.id,
      action: "PATIENTS_MERGED",
      entityType: "patient",
      entityId: targetPatientId,
      details: {
        mergedFromId: sourcePatientId,
        mergedFromPhone: source.primaryPhone,
        targetPhone: target.primaryPhone,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Merge patients error:", err);
    return NextResponse.json({ error: "تعذر دمج سجلات المرضى" }, { status: 500 });
  }
}
