import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/auth";
import { getSiteSettings, updateSiteSettings } from "@/lib/settings";
import { logActivity } from "@/lib/activity";

export async function GET() {
  const auth = await requireApiPermission("settings.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiPermission("settings.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = (await req.json()) as Record<string, string>;
    const allowedKeys = [
      "orange_cash_wallet",
      "whatsapp_number",
      "default_language",
      "site_name",
      "support_email",
      "city_ar",
      "city_en",
    ];
    const clean: Record<string, string> = {};
    for (const key of allowedKeys) {
      if (typeof body[key] === "string") {
        clean[key] = body[key].trim();
      }
    }

    await updateSiteSettings(clean);
    await logActivity({
      userId: auth.user.id,
      action: "SETTINGS_UPDATED",
      entityType: "settings",
      details: clean,
    });

    return NextResponse.json({ success: true, settings: await getSiteSettings() });
  } catch (err) {
    console.error("Update settings error:", err);
    return NextResponse.json({ error: "تعذر حفظ الإعدادات" }, { status: 500 });
  }
}
