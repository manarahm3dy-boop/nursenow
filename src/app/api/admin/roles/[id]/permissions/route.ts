import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { rolePermissions, roles } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

const bodySchema = z.object({
  permissionIds: z.array(z.string().uuid()),
});

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission("permissions.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const role = await db.query.roles.findFirst({ where: eq(roles.id, id) });
    if (!role) {
      return NextResponse.json({ error: "الدور غير موجود" }, { status: 404 });
    }

    if (role.name === "ADMIN") {
      return NextResponse.json(
        { error: "دور مدير النظام يمتلك جميع الصلاحيات تلقائيًا" },
        { status: 400 }
      );
    }

    const body = await req.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "قائمة الصلاحيات غير صالحة" }, { status: 400 });
    }

    await db.delete(rolePermissions).where(eq(rolePermissions.roleId, id));
    if (parsed.data.permissionIds.length > 0) {
      await db.insert(rolePermissions).values(
        parsed.data.permissionIds.map((permissionId) => ({
          roleId: id,
          permissionId,
        }))
      );
    }

    await logActivity({
      userId: auth.user.id,
      action: "ROLE_PERMISSIONS_UPDATED",
      entityType: "role",
      entityId: id,
      details: { role: role.name, count: parsed.data.permissionIds.length },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Update role permissions error:", err);
    return NextResponse.json({ error: "تعذر تحديث صلاحيات الدور" }, { status: 500 });
  }
}
