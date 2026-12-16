import { NextRequest, NextResponse } from "next/server";
import { asc, isNull } from "drizzle-orm";
import { db } from "@/db";
import { nurses, nurseServices } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";
import { nurseInputSchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";

export async function GET() {
  const auth = await requireApiPermission([
    "nurses.view",
    "nurses.manage",
    "orders.view",
    "orders.edit",
  ]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const items = await db.query.nurses.findMany({
    where: isNull(nurses.deletedAt),
    orderBy: [asc(nurses.createdAt)],
    with: {
      nurseServices: {
        with: {
          service: { columns: { id: true, name: true, nameEn: true } },
        },
      },
    },
  });

  return NextResponse.json({ nurses: items });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission("nurses.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = nurseInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات الممرض غير صالحة" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const [created] = await db
      .insert(nurses)
      .values({
        name: d.name,
        nameEn: d.nameEn || null,
        specialty: d.specialty,
        specialtyEn: d.specialtyEn || null,
        description: d.description,
        descriptionEn: d.descriptionEn || null,
        photoUrl: d.photoUrl || null,
        phone: d.phone || null,
        workingHours: d.workingHours,
        isAvailable: d.isAvailable,
        isActive: d.isActive,
      })
      .returning();

    if (d.serviceIds.length > 0) {
      await db.insert(nurseServices).values(
        d.serviceIds.map((serviceId) => ({
          nurseId: created.id,
          serviceId,
        }))
      );
    }

    await logActivity({
      userId: auth.user.id,
      action: "NURSE_CREATED",
      entityType: "nurse",
      entityId: created.id,
      details: { name: created.name, specialty: created.specialty },
    });

    return NextResponse.json({ nurse: created }, { status: 201 });
  } catch (err) {
    console.error("Create nurse error:", err);
    return NextResponse.json({ error: "تعذر إضافة الممرض" }, { status: 500 });
  }
}
