import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, orderStatusHistory, orderNotes, patients } from "@/db/schema";
import { hasPermission, requireApiPermission } from "@/lib/auth";
import { adminUpdateOrderSchema, changeOrderStatusSchema } from "@/lib/validators";
import { normalizePhone } from "@/lib/utils";
import { logActivity } from "@/lib/activity";
import { checkNurseSlotConflict } from "@/lib/orders-service";
import { createNotification } from "@/lib/notifications";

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
      nurse: { columns: { id: true, name: true, nameEn: true, specialty: true } },
      patient: true,
      service: true,
      payments: { orderBy: (p, { desc: d }) => [d(p.createdAt)] },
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
    return NextResponse.json({ error: "الحجز غير موجود" }, { status: 404 });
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
      return NextResponse.json({ error: "الحجز غير موجود" }, { status: 404 });
    }

    const body = await req.json();

    // Status change
    if (body.status !== undefined && body.status !== existing.status) {
      if (!hasPermission(auth.user, "orders.change_status")) {
        return NextResponse.json(
          { error: "ليس لديك صلاحية تغيير حالة الحجز" },
          { status: 403 }
        );
      }

      const statusParsed = changeOrderStatusSchema.safeParse({
        status: body.status,
        note: body.statusNote,
      });
      if (!statusParsed.success) {
        return NextResponse.json({ error: "حالة الحجز غير صالحة" }, { status: 400 });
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

      await createNotification({
        userId: existing.userId ?? null,
        type: "BOOKING_STATUS_CHANGED",
        titleAr: `تحديث حالة الحجز ${existing.orderNumber}`,
        titleEn: `Booking ${existing.orderNumber} Status Updated`,
        messageAr: `تم تحديث حالة الحجز إلى ${statusParsed.data.status}`,
        messageEn: `Booking status changed to ${statusParsed.data.status}`,
        link: "/profile",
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

    // General order fields + nurse assignment
    const hasEditFields =
      body.customerName !== undefined ||
      body.patientName !== undefined ||
      body.phone !== undefined ||
      body.secondaryPhone !== undefined ||
      body.address !== undefined ||
      body.scheduledAt !== undefined ||
      body.notes !== undefined ||
      body.assignedToId !== undefined ||
      body.nurseId !== undefined;

    if (hasEditFields) {
      if (!hasPermission(auth.user, "orders.edit")) {
        return NextResponse.json(
          { error: "ليس لديك صلاحية تعديل بيانات الحجز" },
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
      const nextNurseId = d.nurseId !== undefined ? d.nurseId : existing.nurseId;
      const nextScheduled =
        d.scheduledAt !== undefined ? new Date(d.scheduledAt) : existing.scheduledAt;

      if (nextNurseId) {
        const conflict = await checkNurseSlotConflict(nextNurseId, nextScheduled, id);
        if (conflict) {
          return NextResponse.json(
            { error: "الممرض المختار لديه حجز آخر متعارض في نفس التوقيت" },
            { status: 409 }
          );
        }
      }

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
          ...(d.nurseId !== undefined ? { nurseId: d.nurseId } : {}),
          updatedAt: new Date(),
        })
        .where(eq(orders.id, id));

      if (d.nurseId && d.nurseId !== existing.nurseId) {
        await createNotification({
          userId: existing.userId ?? null,
          type: "NURSE_ASSIGNED",
          titleAr: `تعيين ممرض للحجز ${existing.orderNumber}`,
          titleEn: `Nurse Assigned to ${existing.orderNumber}`,
          messageAr: `تم تعيين ممرض مختص لتنفيذ زيارتك المنزلية`,
          messageEn: `A licensed nurse has been assigned to your booking`,
          link: "/profile",
        });
      }

      await logActivity({
        userId: auth.user.id,
        action: "ORDER_UPDATED",
        entityType: "order",
        entityId: id,
        details: { orderNumber: existing.orderNumber, nurseId: d.nurseId },
      });
    }

    const updated = await db.query.orders.findFirst({
      where: eq(orders.id, id),
      with: {
        assignedTo: { columns: { id: true, name: true, email: true } },
        nurse: { columns: { id: true, name: true, nameEn: true, specialty: true } },
      },
    });

    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error("Update order error:", err);
    return NextResponse.json({ error: "تعذر تحديث الحجز" }, { status: 500 });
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
      return NextResponse.json({ error: "الحجز غير موجود" }, { status: 404 });
    }

    await db
      .update(orders)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(orders.id, id));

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
    return NextResponse.json({ error: "تعذر حذف الحجز" }, { status: 500 });
  }
}
