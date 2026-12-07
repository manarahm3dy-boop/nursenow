import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { orderNotes, orders } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";
import { orderNoteSchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(["orders.edit", "orders.change_status"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const existing = await db.query.orders.findFirst({
      where: and(eq(orders.id, id), isNull(orders.deletedAt)),
    });
    if (!existing) {
      return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = orderNoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "الملاحظة غير صالحة" },
        { status: 400 }
      );
    }

    const [note] = await db
      .insert(orderNotes)
      .values({
        orderId: id,
        authorId: auth.user.id,
        content: parsed.data.content,
      })
      .returning();

    await logActivity({
      userId: auth.user.id,
      action: "ORDER_NOTE_ADDED",
      entityType: "order",
      entityId: id,
      details: { orderNumber: existing.orderNumber },
    });

    return NextResponse.json({ note }, { status: 201 });
  } catch (err) {
    console.error("Add note error:", err);
    return NextResponse.json({ error: "تعذر إضافة الملاحظة" }, { status: 500 });
  }
}
