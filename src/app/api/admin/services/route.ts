import { NextRequest, NextResponse } from "next/server";
import { asc, isNull } from "drizzle-orm";
import { db } from "@/db";
import { services } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";
import { serviceInputSchema } from "@/lib/validators";
import { slugify } from "@/lib/utils";
import { logActivity } from "@/lib/activity";

export async function GET() {
  const auth = await requireApiPermission([
    "services.manage",
    "services.create",
    "services.edit",
    "orders.create",
    "orders.view",
  ]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const items = await db
    .select()
    .from(services)
    .where(isNull(services.deletedAt))
    .orderBy(asc(services.sortOrder), asc(services.createdAt));

  return NextResponse.json({ services: items });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission(["services.create", "services.manage"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = serviceInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات الخدمة غير صالحة" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const [created] = await db
      .insert(services)
      .values({
        name: data.name,
        nameEn: data.nameEn || null,
        slug: slugify(data.name),
        shortDescription: data.shortDescription || null,
        shortDescriptionEn: data.shortDescriptionEn || null,
        description: data.description,
        descriptionEn: data.descriptionEn || null,
        imageUrl: data.imageUrl || null,
        iconName: data.iconName || "HeartPulse",
        price: data.price.toFixed(2),
        duration: data.duration || null,
        details: data.details,
        isActive: data.isActive,
        isFeatured: data.isFeatured,
        isMostPopular: data.isMostPopular,
        sortOrder: data.sortOrder,
      })
      .returning();

    await logActivity({
      userId: auth.user.id,
      action: "SERVICE_CREATED",
      entityType: "service",
      entityId: created.id,
      details: { name: created.name, price: created.price },
    });

    return NextResponse.json({ service: created }, { status: 201 });
  } catch (err) {
    console.error("Create service error:", err);
    return NextResponse.json({ error: "تعذر إضافة الخدمة" }, { status: 500 });
  }
}
