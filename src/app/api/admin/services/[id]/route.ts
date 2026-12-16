import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, services } from "@/db/schema";
import { hasAnyPermission, requireApiPermission } from "@/lib/auth";
import { serviceInputSchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(["services.edit", "services.manage", "services.edit_price"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const existing = await db.query.services.findFirst({
      where: and(eq(services.id, id), isNull(services.deletedAt)),
    });
    if (!existing) {
      return NextResponse.json({ error: "الخدمة غير موجودة" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = serviceInputSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات التحديث غير صالحة" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const isPriceChanging =
      data.price !== undefined && Number(data.price) !== Number(existing.price);

    if (
      isPriceChanging &&
      !hasAnyPermission(auth.user, ["services.edit_price", "services.manage"])
    ) {
      return NextResponse.json(
        { error: "ليس لديك صلاحية تعديل أسعار الخدمات" },
        { status: 403 }
      );
    }

    const isNonPriceChanging =
      data.name !== undefined ||
      data.description !== undefined ||
      data.shortDescription !== undefined ||
      data.imageUrl !== undefined ||
      data.duration !== undefined ||
      data.details !== undefined ||
      data.isActive !== undefined ||
      data.isFeatured !== undefined ||
      data.isMostPopular !== undefined ||
      data.sortOrder !== undefined;

    if (
      isNonPriceChanging &&
      !hasAnyPermission(auth.user, ["services.edit", "services.manage"])
    ) {
      return NextResponse.json(
        { error: "ليس لديك صلاحية تعديل بيانات الخدمة" },
        { status: 403 }
      );
    }

    const [updated] = await db
      .update(services)
      .set({
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.nameEn !== undefined ? { nameEn: data.nameEn || null } : {}),
        ...(data.shortDescription !== undefined
          ? { shortDescription: data.shortDescription || null }
          : {}),
        ...(data.shortDescriptionEn !== undefined
          ? { shortDescriptionEn: data.shortDescriptionEn || null }
          : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.descriptionEn !== undefined
          ? { descriptionEn: data.descriptionEn || null }
          : {}),
        ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl || null } : {}),
        ...(data.iconName !== undefined ? { iconName: data.iconName } : {}),
        ...(data.price !== undefined ? { price: data.price.toFixed(2) } : {}),
        ...(data.duration !== undefined ? { duration: data.duration || null } : {}),
        ...(data.details !== undefined ? { details: data.details } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        ...(data.isFeatured !== undefined ? { isFeatured: data.isFeatured } : {}),
        ...(data.isMostPopular !== undefined
          ? { isMostPopular: data.isMostPopular }
          : {}),
        ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
        updatedAt: new Date(),
      })
      .where(eq(services.id, id))
      .returning();

    await logActivity({
      userId: auth.user.id,
      action: "SERVICE_UPDATED",
      entityType: "service",
      entityId: updated.id,
      details: { name: updated.name, price: updated.price },
    });

    return NextResponse.json({ service: updated });
  } catch (err) {
    console.error("Update service error:", err);
    return NextResponse.json({ error: "تعذر تحديث الخدمة" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(["services.delete", "services.manage"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const existing = await db.query.services.findFirst({
      where: and(eq(services.id, id), isNull(services.deletedAt)),
    });
    if (!existing) {
      return NextResponse.json({ error: "الخدمة غير موجودة" }, { status: 404 });
    }

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .where(eq(orders.serviceId, id));

    // Always soft-delete if linked to orders (and we use soft delete safely in general)
    await db
      .update(services)
      .set({
        isActive: false,
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(services.id, id));

    await logActivity({
      userId: auth.user.id,
      action: "SERVICE_SOFT_DELETED",
      entityType: "service",
      entityId: id,
      details: { name: existing.name, linkedOrdersCount: count },
    });

    return NextResponse.json({
      success: true,
      softDeleted: true,
      message:
        count > 0
          ? "تم إيقاف الخدمة وأرشفتها للحفاظ على سجل الطلبات السابقة"
          : "تم حذف الخدمة بنجاح",
    });
  } catch (err) {
    console.error("Delete service error:", err);
    return NextResponse.json({ error: "تعذر حذف الخدمة" }, { status: 500 });
  }
}
