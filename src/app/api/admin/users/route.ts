import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { roles, userPermissions, users } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";
import { createUserSchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";

export async function GET() {
  const auth = await requireApiPermission(["users.view", "users.manage"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const allUsers = await db.query.users.findMany({
    where: isNull(users.deletedAt),
    orderBy: [desc(users.createdAt)],
    columns: {
      passwordHash: false,
    },
    with: {
      role: true,
      userPermissions: {
        with: { permission: true },
      },
    },
  });

  const allRoles = await db.select().from(roles);

  return NextResponse.json({ users: allUsers, roles: allRoles });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission(["users.create", "users.manage"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات المستخدم غير صالحة" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await db.query.users.findFirst({
      where: eq(users.email, email),
    });
    if (existing) {
      return NextResponse.json(
        { error: "البريد الإلكتروني مستخدم بالفعل" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const [created] = await db
      .insert(users)
      .values({
        name: parsed.data.name,
        email,
        passwordHash,
        phone: parsed.data.phone || null,
        roleId: parsed.data.roleId,
        isActive: parsed.data.isActive,
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        isActive: users.isActive,
        roleId: users.roleId,
        createdAt: users.createdAt,
      });

    if (parsed.data.permissionIds.length > 0) {
      await db.insert(userPermissions).values(
        parsed.data.permissionIds.map((permissionId) => ({
          userId: created.id,
          permissionId,
          granted: true,
        }))
      );
    }

    await logActivity({
      userId: auth.user.id,
      action: "USER_CREATED",
      entityType: "user",
      entityId: created.id,
      details: { email: created.email, name: created.name },
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    console.error("Create user error:", err);
    return NextResponse.json({ error: "تعذر إنشاء المستخدم" }, { status: 500 });
  }
}
