import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { nurses, nurseServices } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";
import { nurseInputSchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission("nurses.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const existing = await db.query.nurses.findFirst({
      where: and(eq(nurses.id, id), isNull(nurses.deletedAt)),
    });
    if (!existing) {
      return NextResponse.json({ error: "الممرض غير موجود" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = nurseInputSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات التحديث غير صالحة" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const [updated] = await db
      .update(nurses)
      .set({
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.nameEn !== undefined ? { nameEn: d.nameEn || null } : {}),
        ...(d.specialty !== undefined ? { specialty: d.specialty } : {}),
        ...(d.specialtyEn !== undefined ? { specialtyEn: d.specialtyEn || null } : {}),
        ...(d.description !== undefined ? { description: d.description } : {}),
        ...(d.descriptionEn !== undefined ? { descriptionEn: d.descriptionEn || null } : {}),
        ...(d.photoUrl !== undefined ? { photoUrl: d.photoUrl || null } : {}),
        ...(d.phone !== undefined ? { phone: d.phone || null } : {}),
        ...(d.workingHours !== undefined ? { workingHours: d.workingHours } : {}),
        ...(d.isAvailable !== undefined ? { isAvailable: d.isAvailable } : {}),
        ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
        updatedAt: new Date(),
      })
      .where(eq(nurses.id, id))
      .returning();

    if (d.serviceIds !== undefined) {
      await db.delete(nurseServices).where(eq(nurseServices.nurseId, id));
      if (d.serviceIds.length > 0) {
        await db.insert(nurseServices).values(
          d.serviceIds.map((serviceId) => ({
            nurseId: id,
            serviceId,
          }))
        );
      }
    }

    await logActivity({
      userId: auth.user.id,
      action: "NURSE_UPDATED",
      entityType: "nurse",
      entityId: id,
      details: { name: updated.name, isActive: updated.isActive },
    });

    return NextResponse.json({ nurse: updated });
  } catch (err) {
    console.error("Update nurse error:", err);
    return NextResponse.json({ error: "تعذر تحديث بيانات الممرض" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission("nurses.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const existing = await db.query.nurses.findFirst({
      where: and(eq(nurses.id, id), isNull(nurses.deletedAt)),
    });
    if (!existing) {
      return NextResponse.json({ error: "الممرض غير موجود" }, { status: 404 });
    }

    await db
      .update(nurses)
      .set({ isActive: false, isAvailable: false, deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(nurses.id, id));

    await logActivity({
      userId: auth.user.id,
      action: "NURSE_DELETED",
      entityType: "nurse",
      entityId: id,
      details: { name: existing.name },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Delete nurse error:", err);
    return NextResponse.json({ error: "تعذر حذف الممرض" }, { status: 500 });
  }
}
