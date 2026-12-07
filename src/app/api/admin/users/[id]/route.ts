import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { activityLogs, sessions, userPermissions, users } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";
import { updateUserSchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(["users.view", "users.manage"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const user = await db.query.users.findFirst({
    where: and(eq(users.id, id), isNull(users.deletedAt)),
    columns: { passwordHash: false },
    with: {
      role: true,
      userPermissions: { with: { permission: true } },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "المستخدم غير موجود" }, { status: 404 });
  }

  const logs = await db
    .select()
    .from(activityLogs)
    .where(eq(activityLogs.userId, id))
    .orderBy(desc(activityLogs.createdAt))
    .limit(50);

  return NextResponse.json({ user, logs });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(["users.edit", "users.manage"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const existing = await db.query.users.findFirst({
      where: and(eq(users.id, id), isNull(users.deletedAt)),
    });
    if (!existing) {
      return NextResponse.json({ error: "المستخدم غير موجود" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات التحديث غير صالحة" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    if (d.name !== undefined) updateData.name = d.name;
    if (d.email !== undefined) updateData.email = d.email.toLowerCase();
    if (d.phone !== undefined) updateData.phone = d.phone || null;
    if (d.roleId !== undefined) updateData.roleId = d.roleId;
    if (d.isActive !== undefined) {
      if (id === auth.user.id && !d.isActive) {
        return NextResponse.json(
          { error: "لا يمكنك تعطيل حسابك الحالي" },
          { status: 400 }
        );
      }
      updateData.isActive = d.isActive;
      if (!d.isActive) {
        await db.delete(sessions).where(eq(sessions.userId, id));
      }
    }
    if (d.password && d.password.length >= 8) {
      updateData.passwordHash = await bcrypt.hash(d.password, 12);
    }

    await db.update(users).set(updateData).where(eq(users.id, id));

    if (d.permissionIds !== undefined) {
      await db.delete(userPermissions).where(eq(userPermissions.userId, id));
      if (d.permissionIds.length > 0) {
        await db.insert(userPermissions).values(
          d.permissionIds.map((permissionId) => ({
            userId: id,
            permissionId,
            granted: true,
          }))
        );
      }
    }

    await logActivity({
      userId: auth.user.id,
      action: "USER_UPDATED",
      entityType: "user",
      entityId: id,
      details: { email: d.email || existing.email, isActive: d.isActive },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Update user error:", err);
    return NextResponse.json({ error: "تعذر تحديث بيانات المستخدم" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(["users.delete", "users.manage"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    if (id === auth.user.id) {
      return NextResponse.json({ error: "لا يمكنك حذف حسابك الحالي" }, { status: 400 });
    }

    const existing = await db.query.users.findFirst({
      where: and(eq(users.id, id), isNull(users.deletedAt)),
    });
    if (!existing) {
      return NextResponse.json({ error: "المستخدم غير موجود" }, { status: 404 });
    }

    await db
      .update(users)
      .set({ isActive: false, deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(users.id, id));
    await db.delete(sessions).where(eq(sessions.userId, id));

    await logActivity({
      userId: auth.user.id,
      action: "USER_DELETED",
      entityType: "user",
      entityId: id,
      details: { email: existing.email },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Delete user error:", err);
    return NextResponse.json({ error: "تعذر حذف المستخدم" }, { status: 500 });
  }
}
