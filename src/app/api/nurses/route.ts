import { NextResponse } from "next/server";
import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { nurses } from "@/db/schema";

export async function GET() {
  try {
    const items = await db.query.nurses.findMany({
      where: and(eq(nurses.isActive, true), isNull(nurses.deletedAt)),
      orderBy: [asc(nurses.createdAt)],
      with: {
        nurseServices: {
          with: {
            service: {
              columns: { id: true, name: true, nameEn: true, price: true },
            },
          },
        },
      },
    });

    return NextResponse.json({ nurses: items });
  } catch (err) {
    console.error("List public nurses error:", err);
    return NextResponse.json({ error: "تعذر تحميل قائمة الممرضين" }, { status: 500 });
  }
}
