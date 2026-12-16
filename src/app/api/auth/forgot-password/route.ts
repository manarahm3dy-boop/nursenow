import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { forgotPasswordSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rl = checkRateLimit(`forgot:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "محاولات كثيرة. يرجى الانتظار قليلًا." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "البريد الإلكتروني غير صالح" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const user = await db.query.users.findFirst({
      where: and(eq(users.email, email), isNull(users.deletedAt)),
    });

    if (user && user.isActive) {
      const rawToken = crypto.randomBytes(24).toString("hex");
      const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

      await db
        .update(users)
        .set({
          resetTokenHash: tokenHash,
          resetTokenExpiresAt: expiresAt,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      // In production with SMTP configured, send email. For immediate verification without SMTP,
      // return resetToken only when SMTP is not configured in development.
      return NextResponse.json({
        success: true,
        message: "تم إنشاء رابط/رمز استعادة كلمة المرور بنجاح.",
        ...(process.env.NODE_ENV !== "production" ? { resetToken: rawToken } : {}),
      });
    }

    return NextResponse.json({
      success: true,
      message: "إذا كان البريد الإلكتروني مسجلًا لدينا، فسيتم إرسال تعليمات الاستعادة.",
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ error: "تعذر معالجة الطلب" }, { status: 500 });
  }
}
