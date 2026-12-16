import { db } from "@/db";
import { siteSettings } from "@/db/schema";

const DEFAULT_SETTINGS: Record<string, string> = {
  orange_cash_wallet: "01224274670",
  whatsapp_number: "01224274670",
  default_language: "ar",
  site_name: "Nurse Now",
  support_email: "care@nursenow.eg",
  city_ar: "الإسكندرية",
  city_en: "Alexandria",
};

export async function getSiteSettings(): Promise<Record<string, string>> {
  try {
    const rows = await db.select().from(siteSettings);
    const map: Record<string, string> = { ...DEFAULT_SETTINGS };
    for (const r of rows) {
      map[r.key] = r.value;
    }
    return map;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function updateSiteSettings(entries: Record<string, string>): Promise<void> {
  for (const [key, value] of Object.entries(entries)) {
    await db
      .insert(siteSettings)
      .values({ key, value, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { value, updatedAt: new Date() },
      });
  }
}
