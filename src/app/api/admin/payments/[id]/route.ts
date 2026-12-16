import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders, payments } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";
import { paymentReviewSchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";
import { createNotification } from "@/lib/notifications";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission("payments.verify");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const existing = await db.query.payments.findFirst({
      where: eq(payments.id, id),
      with: { order: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "عملية الدفع غير موجودة" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = paymentReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات المراجعة غير صالحة" }, { status: 400 });
    }

    const [updated] = await db
      .update(payments)
      .set({
        status: parsed.data.status,
        adminNote: parsed.data.adminNote || null,
        reviewedById: auth.user.id,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(payments.id, id))
      .returning();

    await db
      .update(orders)
      .set({
        paymentStatus: parsed.data.status,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, existing.orderId));

    await logActivity({
      userId: auth.user.id,
      action: "PAYMENT_REVIEWED",
      entityType: "payment",
      entityId: id,
      details: {
        orderNumber: existing.order.orderNumber,
        status: parsed.data.status,
        amount: existing.amount,
      },
    });

    await createNotification({
      userId: existing.userId ?? null,
      type:
        parsed.data.status === "PAID"
          ? "PAYMENT_APPROVED"
          : parsed.data.status === "REJECTED"
          ? "PAYMENT_REJECTED"
          : "PAYMENT_UPDATED",
      titleAr:
        parsed.data.status === "PAID"
          ? `تم تأكيد الدفع للحجز ${existing.order.orderNumber}`
          : `تحديث حالة الدفع للحجز ${existing.order.orderNumber}`,
      titleEn:
        parsed.data.status === "PAID"
          ? `Payment Verified for ${existing.order.orderNumber}`
          : `Payment Updated for ${existing.order.orderNumber}`,
      messageAr:
        parsed.data.status === "PAID"
          ? `تم اعتماد إيصال Orange Cash بمبلغ ${existing.amount} ج.م`
          : `تم تحديث حالة الدفع إلى ${parsed.data.status}`,
      messageEn:
        parsed.data.status === "PAID"
          ? `Orange Cash receipt (${existing.amount} EGP) has been approved`
          : `Payment status updated to ${parsed.data.status}`,
      link: "/profile",
    });

    return NextResponse.json({ payment: updated });
  } catch (err) {
    console.error("Review payment error:", err);
    return NextResponse.json({ error: "تعذر تحديث حالة الدفع" }, { status: 500 });
  }
}
