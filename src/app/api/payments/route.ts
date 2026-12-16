import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { orders, payments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { saveUploadedImage } from "@/lib/storage";
import { createNotification } from "@/lib/notifications";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rl = checkRateLimit(`payment:${ip}`, 20, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "تم تجاوز الحد المسموح. يرجى المحاولة لاحقًا." },
        { status: 429 }
      );
    }

    const formData = await req.formData();
    const orderId = String(formData.get("orderId") || "").trim();
    const transactionReference = String(
      formData.get("transactionReference") || ""
    ).trim();
    const receiptFile = formData.get("receipt");

    if (!orderId || !transactionReference || transactionReference.length < 3) {
      return NextResponse.json(
        { error: "يرجى إدخال معرف الحجز ورقم مرجع التحويل" },
        { status: 400 }
      );
    }

    if (!(receiptFile instanceof File) || receiptFile.size === 0) {
      return NextResponse.json(
        { error: "يرجى إرفاق صورة إيصال التحويل" },
        { status: 400 }
      );
    }

    const order = await db.query.orders.findFirst({
      where: and(eq(orders.id, orderId), isNull(orders.deletedAt)),
    });

    if (!order) {
      return NextResponse.json({ error: "الحجز غير موجود" }, { status: 404 });
    }

    const receiptUrl = await saveUploadedImage(receiptFile, "receipts");
    const settings = await getSiteSettings();
    const walletNumber = settings.orange_cash_wallet || "01224274670";
    const user = await getCurrentUser();

    // NEVER mark as PAID automatically on upload — always UNDER_REVIEW for manual admin verification!
    const [payment] = await db
      .insert(payments)
      .values({
        orderId: order.id,
        userId: user?.id ?? order.userId ?? null,
        method: "ORANGE_CASH",
        walletNumberSnapshot: walletNumber,
        amount: order.priceSnapshot,
        transactionReference,
        receiptUrl,
        status: "UNDER_REVIEW",
      })
      .returning();

    await db
      .update(orders)
      .set({
        paymentMethod: "ORANGE_CASH",
        paymentStatus: "UNDER_REVIEW",
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id));

    await createNotification({
      userId: null,
      type: "NEW_PAYMENT_RECEIPT",
      titleAr: `إيصال دفع جديد للحجز ${order.orderNumber}`,
      titleEn: `New Orange Cash Receipt for ${order.orderNumber}`,
      messageAr: `تم رفع إيصال تحويل بمبلغ ${order.priceSnapshot} ج.م — مرجع: ${transactionReference}`,
      messageEn: `Receipt uploaded (${order.priceSnapshot} EGP) — Ref: ${transactionReference}`,
      link: "/admin/payments",
    });

    return NextResponse.json({ success: true, payment }, { status: 201 });
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "INVALID_IMAGE_TYPE") {
        return NextResponse.json(
          { error: "يُسمح برفع صور بصيغة JPG أو PNG أو WEBP فقط" },
          { status: 400 }
        );
      }
      if (err.message === "IMAGE_TOO_LARGE") {
        return NextResponse.json(
          { error: "حجم صورة الإيصال يجب ألا يتجاوز 4 ميجابايت" },
          { status: 400 }
        );
      }
    }
    console.error("Submit payment error:", err);
    return NextResponse.json(
      { error: "تعذر إرسال بيانات التحويل" },
      { status: 500 }
    );
  }
}
