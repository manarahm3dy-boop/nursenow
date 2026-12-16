import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { orders, orderStatusHistory, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { profileUpdateSchema } from "@/lib/validators";
import { normalizePhone } from "@/lib/utils";
import { createNotification } from "@/lib/notifications";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const conditions = [isNull(orders.deletedAt)];
  if (user.phone) {
    conditions.push(
      or(eq(orders.userId, user.id), eq(orders.phone, normalizePhone(user.phone)))!
    );
  } else {
    conditions.push(eq(orders.userId, user.id));
  }

  const myOrders = await db.query.orders.findMany({
    where: and(...conditions),
    orderBy: [desc(orders.createdAt)],
    with: {
      nurse: { columns: { id: true, name: true, nameEn: true, specialty: true } },
      payments: { orderBy: (p, { desc: d }) => [d(p.createdAt)] },
    },
  });

  return NextResponse.json({ user, orders: myOrders });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات غير صالحة" },
        { status: 400 }
      );
    }

    await db
      .update(users)
      .set({
        name: parsed.data.name,
        phone: normalizePhone(parsed.data.phone),
        address: parsed.data.address || null,
        ...(parsed.data.preferredLanguage
          ? { preferredLanguage: parsed.data.preferredLanguage }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Profile update error:", err);
    return NextResponse.json({ error: "تعذر تحديث الملف الشخصي" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  // Cancel an eligible booking
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const { orderId } = (await req.json()) as { orderId?: string };
    if (!orderId) {
      return NextResponse.json({ error: "معرف الحجز مطلوب" }, { status: 400 });
    }

    const order = await db.query.orders.findFirst({
      where: and(eq(orders.id, orderId), isNull(orders.deletedAt)),
    });

    if (!order) {
      return NextResponse.json({ error: "الحجز غير موجود" }, { status: 404 });
    }

    const ownsById = order.userId === user.id;
    const ownsByPhone = user.phone && order.phone === normalizePhone(user.phone);
    if (!ownsById && !ownsByPhone) {
      return NextResponse.json({ error: "غير مصرح لك بإلغاء هذا الحجز" }, { status: 403 });
    }

    if (!["NEW", "UNDER_REVIEW", "CONTACTED", "CONFIRMED"].includes(order.status)) {
      return NextResponse.json(
        { error: "لا يمكن إلغاء الحجز في هذه المرحلة" },
        { status: 400 }
      );
    }

    await db
      .update(orders)
      .set({ status: "CANCELLED", updatedAt: new Date() })
      .where(eq(orders.id, orderId));

    await db.insert(orderStatusHistory).values({
      orderId,
      fromStatus: order.status,
      toStatus: "CANCELLED",
      changedById: user.id,
      note: "تم الإلغاء بواسطة العميل",
    });

    await createNotification({
      userId: null,
      type: "BOOKING_STATUS_CHANGED",
      titleAr: `إلغاء الحجز ${order.orderNumber}`,
      titleEn: `Booking ${order.orderNumber} Cancelled`,
      messageAr: `قام العميل ${user.name} بإلغاء الحجز`,
      messageEn: `Customer ${user.name} cancelled booking ${order.orderNumber}`,
      link: "/admin/orders",
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Cancel booking error:", err);
    return NextResponse.json({ error: "تعذر إلغاء الحجز" }, { status: 500 });
  }
}
