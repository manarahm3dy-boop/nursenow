import { NextResponse } from "next/server";
import { destroySession, getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function POST() {
  try {
    const user = await getCurrentUser();
    await destroySession();
    if (user) {
      await logActivity({
        userId: user.id,
        action: "USER_LOGOUT",
        entityType: "user",
        entityId: user.id,
      });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Logout error:", err);
    return NextResponse.json({ error: "حدث خطأ أثناء تسجيل الخروج" }, { status: 500 });
  }
}
