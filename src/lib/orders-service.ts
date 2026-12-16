import { and, asc, eq, gte, isNull, lte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { nurses, orders, orderStatusHistory, patients, services } from "@/db/schema";
import { generateOrderNumber, normalizePhone } from "@/lib/utils";
import { createNotification } from "@/lib/notifications";

export interface CreateOrderInput {
  customerName?: string;
  patientName: string;
  phone: string;
  secondaryPhone?: string;
  address: string;
  serviceId: string;
  nurseId?: string | null;
  userId?: string | null;
  scheduledAt: string | Date;
  notes?: string;
  paymentMethod?: "ORANGE_CASH" | "CASH_ON_VISIT";
  createdByUserId?: string | null;
  allowInactiveService?: boolean;
}

export async function checkNurseSlotConflict(
  nurseId: string,
  scheduledDate: Date,
  excludeOrderId?: string
): Promise<boolean> {
  const windowStart = new Date(scheduledDate.getTime() - 59 * 60 * 1000);
  const windowEnd = new Date(scheduledDate.getTime() + 59 * 60 * 1000);

  const conditions = [
    eq(orders.nurseId, nurseId),
    isNull(orders.deletedAt),
    ne(orders.status, "CANCELLED"),
    gte(orders.scheduledAt, windowStart),
    lte(orders.scheduledAt, windowEnd),
  ];

  if (excludeOrderId) {
    conditions.push(ne(orders.id, excludeOrderId));
  }

  const conflict = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(...conditions))
    .limit(1);

  return conflict.length > 0;
}

export async function createOrderWithPatient(input: CreateOrderInput) {
  const serviceConditions = [eq(services.id, input.serviceId), isNull(services.deletedAt)];
  if (!input.allowInactiveService) {
    serviceConditions.push(eq(services.isActive, true));
  }

  const service = await db.query.services.findFirst({
    where: and(...serviceConditions),
  });

  if (!service) {
    throw new Error("SERVICE_NOT_FOUND");
  }

  const normalizedPhone = normalizePhone(input.phone);
  if (normalizedPhone.length < 8) {
    throw new Error("INVALID_PHONE");
  }
  const normalizedSecondary = input.secondaryPhone
    ? normalizePhone(input.secondaryPhone)
    : null;

  const scheduledDate =
    input.scheduledAt instanceof Date ? input.scheduledAt : new Date(input.scheduledAt);
  if (Number.isNaN(scheduledDate.getTime())) {
    throw new Error("INVALID_DATE");
  }

  if (input.nurseId) {
    const nurse = await db.query.nurses.findFirst({
      where: and(
        eq(nurses.id, input.nurseId),
        eq(nurses.isActive, true),
        isNull(nurses.deletedAt)
      ),
    });
    if (!nurse) {
      throw new Error("NURSE_NOT_FOUND");
    }
    const hasConflict = await checkNurseSlotConflict(input.nurseId, scheduledDate);
    if (hasConflict) {
      throw new Error("DOUBLE_BOOKING");
    }
  }

  const now = new Date();
  const priceNum = Number(service.price);

  let patient = await db.query.patients.findFirst({
    where: eq(patients.primaryPhone, normalizedPhone),
  });

  if (!patient) {
    const [createdPatient] = await db
      .insert(patients)
      .values({
        name: input.patientName.trim(),
        primaryPhone: normalizedPhone,
        secondaryPhone: normalizedSecondary || null,
        address: input.address.trim(),
        firstOrderAt: now,
        lastOrderAt: now,
        totalOrders: 1,
        totalSpent: priceNum.toFixed(2),
      })
      .returning();
    patient = createdPatient;
  } else {
    const [updatedPatient] = await db
      .update(patients)
      .set({
        name: input.patientName.trim() || patient.name,
        secondaryPhone: normalizedSecondary || patient.secondaryPhone,
        address: input.address.trim() || patient.address,
        lastOrderAt: now,
        firstOrderAt: patient.firstOrderAt ?? now,
        totalOrders: sql`${patients.totalOrders} + 1`,
        totalSpent: sql`${patients.totalSpent} + ${priceNum.toFixed(2)}::numeric`,
        updatedAt: now,
      })
      .where(eq(patients.id, patient.id))
      .returning();
    patient = updatedPatient;
  }

  let orderNumber = generateOrderNumber();
  const existingOrder = await db.query.orders.findFirst({
    where: eq(orders.orderNumber, orderNumber),
    columns: { id: true },
  });
  if (existingOrder) {
    orderNumber = `${orderNumber}-${Math.floor(10 + Math.random() * 89)}`;
  }

  const [createdOrder] = await db
    .insert(orders)
    .values({
      orderNumber,
      patientId: patient.id,
      userId: input.userId ?? null,
      serviceId: service.id,
      nurseId: input.nurseId || null,
      customerName: (input.customerName || input.patientName).trim(),
      patientName: input.patientName.trim(),
      phone: normalizedPhone,
      secondaryPhone: normalizedSecondary || null,
      address: input.address.trim(),
      serviceNameSnapshot: service.name,
      priceSnapshot: service.price,
      scheduledAt: scheduledDate,
      notes: input.notes?.trim() || null,
      status: "NEW",
      paymentMethod: input.paymentMethod || "ORANGE_CASH",
      paymentStatus: "PENDING",
    })
    .returning();

  await db.insert(orderStatusHistory).values({
    orderId: createdOrder.id,
    fromStatus: null,
    toStatus: "NEW",
    changedById: input.createdByUserId ?? null,
    note: "تم إنشاء الحجز",
  });

  await createNotification({
    userId: null,
    type: "NEW_BOOKING",
    titleAr: `حجز جديد ${orderNumber}`,
    titleEn: `New Booking ${orderNumber}`,
    messageAr: `طلب خدمة ${service.name} للمريض ${input.patientName}`,
    messageEn: `New booking for ${service.nameEn || service.name} (${input.patientName})`,
    link: "/admin/orders",
  });

  return { order: createdOrder, patient, service };
}

export async function getPublicActiveServices() {
  return db
    .select()
    .from(services)
    .where(and(eq(services.isActive, true), isNull(services.deletedAt)))
    .orderBy(asc(services.sortOrder), asc(services.createdAt));
}
