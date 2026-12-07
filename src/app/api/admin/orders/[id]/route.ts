import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, orderStatusHistory, orderNotes, patients } from "@/db/schema";
import { hasPermission, requireApiPermission } from "@/lib/auth";
import { adminUpdateOrderSchema, changeOrderStatusSchema } from "@/lib/validators";
import { normalizePhone } from "@/lib/utils";
import { logActivity } from "@/lib/activity";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission("orders.view");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const order = await db.query.orders.findFirst({
    where: and(eq(orders.id, id), isNull(orders.deletedAt)),
    with: {
      assignedTo: { columns: { id: true, name: true, email: true } },
      patient: true,
      service: true,
      statusHistory: {
        orderBy: [desc(orderStatusHistory.createdAt)],
        with: { changedBy: { columns: { id: true, name: true } } },
      },
      internalNotes: {
        orderBy: [desc(orderNotes.createdAt)],
        with: { author: { columns: { id: true, name: true } } },
      },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
  }

  return NextResponse.json({ order });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(["orders.edit", "orders.change_status"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const existing = await db.query.orders.findFirst({
      where: and(eq(orders.id, id), isNull(orders.deletedAt)),
    });

    if (!existing) {
      return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
    }

    const body = await req.json();

    // Status change
    if (body.status !== undefined && body.status !== existing.status) {
      if (!hasPermission(auth.user, "orders.change_status")) {
        return NextResponse.json(
          { error: "ليس لديك صلاحية تغيير حالة الطلب" },
          { status: 403 }
        );
      }

      const statusParsed = changeOrderStatusSchema.safeParse({
        status: body.status,
        note: body.statusNote,
      });
      if (!statusParsed.success) {
        return NextResponse.json({ error: "حالة الطلب غير صالحة" }, { status: 400 });
      }

      await db
        .update(orders)
        .set({ status: statusParsed.data.status, updatedAt: new Date() })
        .where(eq(orders.id, id));

      await db.insert(orderStatusHistory).values({
        orderId: id,
        fromStatus: existing.status,
        toStatus: statusParsed.data.status,
        changedById: auth.user.id,
        note: statusParsed.data.note || null,
      });

      await logActivity({
        userId: auth.user.id,
        action: "ORDER_STATUS_CHANGED",
        entityType: "order",
        entityId: id,
        details: {
          orderNumber: existing.orderNumber,
          from: existing.status,
          to: statusParsed.data.status,
        },
      });
    }

    // General order fields update
    const hasEditFields =
      body.customerName !== undefined ||
      body.patientName !== undefined ||
      body.phone !== undefined ||
      body.secondaryPhone !== undefined ||
      body.address !== undefined ||
      body.scheduledAt !== undefined ||
      body.notes !== undefined ||
      body.assignedToId !== undefined;

    if (hasEditFields) {
      if (!hasPermission(auth.user, "orders.edit")) {
        return NextResponse.json(
          { error: "ليس لديك صلاحية تعديل بيانات الطلب" },
          { status: 403 }
        );
      }

      const parsed = adminUpdateOrderSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "بيانات التحديث غير صالحة" },
          { status: 400 }
        );
      }

      const d = parsed.data;
      await db
        .update(orders)
        .set({
          ...(d.customerName !== undefined ? { customerName: d.customerName } : {}),
          ...(d.patientName !== undefined ? { patientName: d.patientName } : {}),
          ...(d.phone !== undefined ? { phone: normalizePhone(d.phone) } : {}),
          ...(d.secondaryPhone !== undefined
            ? { secondaryPhone: d.secondaryPhone ? normalizePhone(d.secondaryPhone) : null }
            : {}),
          ...(d.address !== undefined ? { address: d.address } : {}),
          ...(d.scheduledAt !== undefined ? { scheduledAt: new Date(d.scheduledAt) } : {}),
          ...(d.notes !== undefined ? { notes: d.notes } : {}),
          ...(d.assignedToId !== undefined ? { assignedToId: d.assignedToId } : {}),
          updatedAt: new Date(),
        })
        .where(eq(orders.id, id));

      await logActivity({
        userId: auth.user.id,
        action: "ORDER_UPDATED",
        entityType: "order",
        entityId: id,
        details: { orderNumber: existing.orderNumber },
      });
    }

    const updated = await db.query.orders.findFirst({
      where: eq(orders.id, id),
      with: {
        assignedTo: { columns: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error("Update order error:", err);
    return NextResponse.json({ error: "تعذر تحديث الطلب" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission("orders.delete");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const existing = await db.query.orders.findFirst({
      where: and(eq(orders.id, id), isNull(orders.deletedAt)),
    });
    if (!existing) {
      return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
    }

    await db
      .update(orders)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(orders.id, id));

    // Recalculate patient totals
    const [{ totalCount, totalSum }] = await db
      .select({
        totalCount: sql<number>`count(*)::int`,
        totalSum: sql<string>`coalesce(sum(${orders.priceSnapshot}), 0)::text`,
      })
      .from(orders)
      .where(and(eq(orders.patientId, existing.patientId), isNull(orders.deletedAt)));

    await db
      .update(patients)
      .set({
        totalOrders: totalCount,
        totalSpent: totalSum,
        updatedAt: new Date(),
      })
      .where(eq(patients.id, existing.patientId));

    await logActivity({
      userId: auth.user.id,
      action: "ORDER_DELETED",
      entityType: "order",
      entityId: id,
      details: { orderNumber: existing.orderNumber },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Delete order error:", err);
    return NextResponse.json({ error: "تعذر حذف الطلب" }, { status: 500 });
  }
}
