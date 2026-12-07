import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { permissions } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";
import { permissionSchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission("permissions.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const existing = await db.query.permissions.findFirst({
      where: eq(permissions.id, id),
    });
    if (!existing) {
      return NextResponse.json({ error: "الصلاحية غير موجودة" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = permissionSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات الصلاحية غير صالحة" },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(permissions)
      .set({
        ...(parsed.data.nameAr !== undefined ? { nameAr: parsed.data.nameAr } : {}),
        ...(parsed.data.module !== undefined ? { module: parsed.data.module } : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description || null }
          : {}),
        ...(parsed.data.code !== undefined && !existing.isSystem
          ? { code: parsed.data.code.toLowerCase() }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(permissions.id, id))
      .returning();

    await logActivity({
      userId: auth.user.id,
      action: "PERMISSION_UPDATED",
      entityType: "permission",
      entityId: id,
      details: { code: updated.code },
    });

    return NextResponse.json({ permission: updated });
  } catch (err) {
    console.error("Update permission error:", err);
    return NextResponse.json({ error: "تعذر تحديث الصلاحية" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission("permissions.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const existing = await db.query.permissions.findFirst({
      where: eq(permissions.id, id),
    });
    if (!existing) {
      return NextResponse.json({ error: "الصلاحية غير موجودة" }, { status: 404 });
    }
    if (existing.isSystem) {
      return NextResponse.json(
        { error: "لا يمكن حذف الصلاحيات الأساسية للنظام" },
        { status: 400 }
      );
    }

    await db.delete(permissions).where(eq(permissions.id, id));
    await logActivity({
      userId: auth.user.id,
      action: "PERMISSION_DELETED",
      entityType: "permission",
      entityId: id,
      details: { code: existing.code },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Delete permission error:", err);
    return NextResponse.json({ error: "تعذر حذف الصلاحية" }, { status: 500 });
  }
}
