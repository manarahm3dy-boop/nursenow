import { NextRequest, NextResponse } from "next/server";
import { desc, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { patients } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireApiPermission("patients.view");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const search = req.nextUrl.searchParams.get("search")?.trim();
    const items = await db
      .select()
      .from(patients)
      .where(
        search
          ? or(
              ilike(patients.name, `%${search}%`),
              ilike(patients.primaryPhone, `%${search}%`),
              ilike(patients.secondaryPhone, `%${search}%`)
            )
          : undefined
      )
      .orderBy(desc(patients.lastOrderAt), desc(patients.createdAt))
      .limit(200);

    return NextResponse.json({ patients: items });
  } catch (err) {
    console.error("List patients error:", err);
    return NextResponse.json({ error: "تعذر تحميل سجل المرضى" }, { status: 500 });
  }
}
