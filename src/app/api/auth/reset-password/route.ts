import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { resetPasswordSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات الاستعادة غير صالحة" },
        { status: 400 }
      );
    }

    const tokenHash = crypto
      .createHash("sha256")
      .update(parsed.data.token.trim())
      .digest("hex");

    const user = await db.query.users.findFirst({
      where: and(
        eq(users.resetTokenHash, tokenHash),
        gt(users.resetTokenExpiresAt, new Date()),
        isNull(users.deletedAt)
      ),
    });

    if (!user) {
      return NextResponse.json(
        { error: "رمز الاستعادة غير صالح أو منتهي الصلاحية" },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    await db
      .update(users)
      .set({
        passwordHash,
        resetTokenHash: null,
        resetTokenExpiresAt: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    await db.delete(sessions).where(eq(sessions.userId, user.id));

    return NextResponse.json({
      success: true,
      message: "تم تغيير كلمة المرور بنجاح. يمكنك تسجيل الدخول الآن.",
    });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json({ error: "تعذر إعادة تعيين كلمة المرور" }, { status: 500 });
  }
}
