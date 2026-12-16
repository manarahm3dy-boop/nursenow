import { NextRequest, NextResponse } from "next/server";
import { desc, eq, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";

export async function GET() {
  const auth = await requireApiPermission([
    "notifications.view",
    "stats.view",
    "orders.view",
    "payments.view",
  ]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const items = await db
    .select()
    .from(notifications)
    .where(or(isNull(notifications.userId), eq(notifications.userId, auth.user.id)))
    .orderBy(desc(notifications.createdAt))
    .limit(50);

  const [{ unreadCount }] = await db
    .select({ unreadCount: sql<number>`count(*)::int` })
    .from(notifications)
    .where(eq(notifications.isRead, false));

  return NextResponse.json({ notifications: items, unreadCount });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiPermission([
    "notifications.view",
    "stats.view",
    "orders.view",
    "payments.view",
  ]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = (await req.json()) as { id?: string; markAll?: boolean };
    if (body.markAll) {
      await db.update(notifications).set({ isRead: true }).where(eq(notifications.isRead, false));
    } else if (body.id) {
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.id, body.id));
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "تعذر تحديث الإشعارات" }, { status: 500 });
  }
}
