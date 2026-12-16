import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { roles, users } from "@/db/schema";
import { createSession } from "@/lib/auth";
import { registerSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { normalizePhone } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rl = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "تم تجاوز الحد المسموح. يرجى المحاولة لاحقًا." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "البيانات غير صالحة" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await db.query.users.findFirst({
      where: eq(users.email, email),
    });
    if (existing) {
      return NextResponse.json(
        { error: "البريد الإلكتروني مسجل بالفعل" },
        { status: 409 }
      );
    }

    let customerRole = await db.query.roles.findFirst({
      where: eq(roles.name, "CUSTOMER"),
    });
    if (!customerRole) {
      const [createdRole] = await db
        .insert(roles)
        .values({
          name: "CUSTOMER",
          labelAr: "عميل",
          labelEn: "Customer",
          description: "حساب عميل",
          isSystem: true,
        })
        .returning();
      customerRole = createdRole;
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const [created] = await db
      .insert(users)
      .values({
        name: parsed.data.name,
        email,
        phone: normalizePhone(parsed.data.phone),
        address: parsed.data.address || null,
        passwordHash,
        isActive: true,
        roleId: customerRole.id,
      })
      .returning();

    await createSession(created.id);

    return NextResponse.json(
      {
        success: true,
        user: {
          id: created.id,
          name: created.name,
          email: created.email,
          role: "CUSTOMER",
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "حدث خطأ أثناء إنشاء الحساب" },
      { status: 500 }
    );
  }
}
