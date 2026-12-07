import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { orders, orderNotes, patients } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission("patients.view_details");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const patient = await db.query.patients.findFirst({
      where: eq(patients.id, id),
    });

    if (!patient) {
      return NextResponse.json({ error: "المريض غير موجود" }, { status: 404 });
    }

    const patientOrders = await db.query.orders.findMany({
      where: and(eq(orders.patientId, id), isNull(orders.deletedAt)),
      orderBy: [desc(orders.createdAt)],
      with: {
        assignedTo: { columns: { id: true, name: true } },
        internalNotes: {
          orderBy: [desc(orderNotes.createdAt)],
          with: { author: { columns: { id: true, name: true } } },
        },
      },
    });

    // Potential duplicate candidates (e.g., matching secondary phone or similar name)
    const allPatients = await db
      .select({
        id: patients.id,
        name: patients.name,
        primaryPhone: patients.primaryPhone,
        secondaryPhone: patients.secondaryPhone,
        totalOrders: patients.totalOrders,
      })
      .from(patients)
      .limit(200);

    const potentialMatches = allPatients.filter(
      (p) =>
        p.id !== patient.id &&
        (p.primaryPhone === patient.secondaryPhone ||
          (patient.secondaryPhone && p.secondaryPhone === patient.secondaryPhone) ||
          p.secondaryPhone === patient.primaryPhone ||
          p.name.trim() === patient.name.trim())
    );

    return NextResponse.json({ patient, orders: patientOrders, potentialMatches });
  } catch (err) {
    console.error("Patient details error:", err);
    return NextResponse.json({ error: "تعذر تحميل ملف المريض" }, { status: 500 });
  }
}
