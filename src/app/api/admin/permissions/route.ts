import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { permissions, roles } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";
import { permissionSchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";

export async function GET() {
  const auth = await requireApiPermission([
    "permissions.manage",
    "users.manage",
    "users.create",
    "users.edit",
  ]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const allPermissions = await db
    .select()
    .from(permissions)
    .orderBy(asc(permissions.module), asc(permissions.createdAt));

  const allRoles = await db.query.roles.findMany({
    with: {
      rolePermissions: true,
    },
    orderBy: [asc(roles.createdAt)],
  });

  return NextResponse.json({ permissions: allPermissions, roles: allRoles });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission("permissions.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = permissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات الصلاحية غير صالحة" },
        { status: 400 }
      );
    }

    const code = parsed.data.code.toLowerCase();
    const existing = await db.query.permissions.findFirst({
      where: eq(permissions.code, code),
    });
    if (existing) {
      return NextResponse.json(
        { error: "كود الصلاحية موجود مسبقًا" },
        { status: 409 }
      );
    }

    const [created] = await db
      .insert(permissions)
      .values({
        code,
        nameAr: parsed.data.nameAr,
        module: parsed.data.module,
        description: parsed.data.description || null,
        isSystem: false,
      })
      .returning();

    await logActivity({
      userId: auth.user.id,
      action: "PERMISSION_CREATED",
      entityType: "permission",
      entityId: created.id,
      details: { code: created.code, nameAr: created.nameAr },
    });

    return NextResponse.json({ permission: created }, { status: 201 });
  } catch (err) {
    console.error("Create permission error:", err);
    return NextResponse.json({ error: "تعذر إنشاء الصلاحية" }, { status: 500 });
  }
}
