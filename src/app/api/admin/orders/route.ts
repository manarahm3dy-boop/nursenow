import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gte, ilike, isNull, lte, or } from "drizzle-orm";
import { db } from "@/db";
import { orders, nurses, users } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";
import { publicOrderSchema } from "@/lib/validators";
import { createOrderWithPatient } from "@/lib/orders-service";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  const auth = await requireApiPermission("orders.view");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const sp = req.nextUrl.searchParams;
    const search = sp.get("search")?.trim();
    const status = sp.get("status")?.trim();
    const serviceId = sp.get("serviceId")?.trim();
    const from = sp.get("from")?.trim();
    const to = sp.get("to")?.trim();

    const conditions = [isNull(orders.deletedAt)];

    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        or(
          ilike(orders.orderNumber, pattern),
          ilike(orders.patientName, pattern),
          ilike(orders.customerName, pattern),
          ilike(orders.phone, pattern)
        )!
      );
    }

    if (status && status !== "ALL") {
      conditions.push(eq(orders.status, status as typeof orders.status.enumValues[number]));
    }

    if (serviceId && serviceId !== "ALL") {
      conditions.push(eq(orders.serviceId, serviceId));
    }

    if (from) {
      const d = new Date(from);
      if (!Number.isNaN(d.getTime())) conditions.push(gte(orders.createdAt, d));
    }

    if (to) {
      const d = new Date(to);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        conditions.push(lte(orders.createdAt, d));
      }
    }

    const items = await db.query.orders.findMany({
      where: and(...conditions),
      orderBy: [desc(orders.createdAt)],
      with: {
        assignedTo: { columns: { id: true, name: true, email: true } },
        nurse: { columns: { id: true, name: true, nameEn: true, specialty: true } },
        patient: { columns: { id: true, name: true, primaryPhone: true } },
      },
      limit: 200,
    });

    const staff = await db
      .select({ id: users.id, name: users.name })
      .from(users)
      .where(and(eq(users.isActive, true), isNull(users.deletedAt)));

    const activeNurses = await db
      .select({ id: nurses.id, name: nurses.name, nameEn: nurses.nameEn, specialty: nurses.specialty })
      .from(nurses)
      .where(and(eq(nurses.isActive, true), isNull(nurses.deletedAt)));

    return NextResponse.json({ orders: items, staff, nurses: activeNurses });
  } catch (err) {
    console.error("List orders error:", err);
    return NextResponse.json({ error: "تعذر تحميل الطلبات" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission("orders.create");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = publicOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات الطلب غير صالحة" },
        { status: 400 }
      );
    }

    const { order } = await createOrderWithPatient({
      customerName: parsed.data.customerName,
      patientName: parsed.data.patientName,
      phone: parsed.data.phone,
      secondaryPhone: parsed.data.secondaryPhone,
      address: parsed.data.address,
      serviceId: parsed.data.serviceId,
      scheduledAt: parsed.data.scheduledAt,
      notes: parsed.data.notes,
      createdByUserId: auth.user.id,
      allowInactiveService: true,
    });

    await logActivity({
      userId: auth.user.id,
      action: "ORDER_CREATED_BY_STAFF",
      entityType: "order",
      entityId: order.id,
      details: { orderNumber: order.orderNumber, patientName: order.patientName },
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    console.error("Admin create order error:", err);
    return NextResponse.json({ error: "تعذر إنشاء الطلب" }, { status: 500 });
  }
}
