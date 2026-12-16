import { NextRequest, NextResponse } from "next/server";
import { publicOrderSchema } from "@/lib/validators";
import { createOrderWithPatient } from "@/lib/orders-service";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getCurrentUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rl = checkRateLimit(`public-order:${ip}`, 30, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: `تم إرسال عدد كبير من الطلبات. يرجى المحاولة بعد ${rl.retryAfterSeconds} ثانية.`,
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = publicOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "يرجى التحقق من البيانات المدخلة" },
        { status: 400 }
      );
    }

    const currentUser = await getCurrentUser();
    const settings = await getSiteSettings();

    const { order } = await createOrderWithPatient({
      customerName: parsed.data.customerName,
      patientName: parsed.data.patientName,
      phone: parsed.data.phone,
      secondaryPhone: parsed.data.secondaryPhone,
      address: parsed.data.address,
      serviceId: parsed.data.serviceId,
      nurseId: parsed.data.nurseId || null,
      userId: currentUser?.id ?? null,
      scheduledAt: parsed.data.scheduledAt,
      notes: parsed.data.notes,
      paymentMethod: parsed.data.paymentMethod,
      allowInactiveService: false,
    });

    return NextResponse.json(
      {
        success: true,
        orderNumber: order.orderNumber,
        walletNumber: settings.orange_cash_wallet || "01224274670",
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          serviceName: order.serviceNameSnapshot,
          price: order.priceSnapshot,
          scheduledAt: order.scheduledAt,
          status: order.status,
          paymentMethod: order.paymentMethod,
          paymentStatus: order.paymentStatus,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "SERVICE_NOT_FOUND") {
        return NextResponse.json(
          { error: "الخدمة المختارة غير متاحة حاليًا" },
          { status: 404 }
        );
      }
      if (err.message === "NURSE_NOT_FOUND") {
        return NextResponse.json(
          { error: "الممرض المختار غير متاح حاليًا" },
          { status: 404 }
        );
      }
      if (err.message === "DOUBLE_BOOKING") {
        return NextResponse.json(
          { error: "هذا الموعد محجوز بالفعل لهذا الممرض. يرجى اختيار وقت آخر." },
          { status: 409 }
        );
      }
      if (err.message === "INVALID_PHONE") {
        return NextResponse.json(
          { error: "رقم الهاتف غير صحيح" },
          { status: 400 }
        );
      }
      if (err.message === "INVALID_DATE") {
        return NextResponse.json(
          { error: "تاريخ وموعد الخدمة غير صالح" },
          { status: 400 }
        );
      }
    }
    console.error("Create public order error:", err);
    return NextResponse.json(
      { error: "حدث خطأ أثناء إرسال الطلب، يرجى المحاولة مرة أخرى" },
      { status: 500 }
    );
  }
}
