import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, orderStatusHistory, patients, services } from "@/db/schema";
import { generateOrderNumber, normalizePhone } from "@/lib/utils";

export interface CreateOrderInput {
  customerName?: string;
  patientName: string;
  phone: string;
  secondaryPhone?: string;
  address: string;
  serviceId: string;
  scheduledAt: string | Date;
  notes?: string;
  createdByUserId?: string | null;
  allowInactiveService?: boolean;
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

  const now = new Date();
  const priceNum = Number(service.price);

  // Match patient by normalized primary phone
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

  // Generate unique order number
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
      serviceId: service.id,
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
    })
    .returning();

  await db.insert(orderStatusHistory).values({
    orderId: createdOrder.id,
    fromStatus: null,
    toStatus: "NEW",
    changedById: input.createdByUserId ?? null,
    note: "تم إنشاء الطلب",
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
