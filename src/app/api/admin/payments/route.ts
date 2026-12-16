import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { requireApiPermission } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireApiPermission(["payments.view", "payments.verify"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const status = req.nextUrl.searchParams.get("status");

  const items = await db.query.payments.findMany({
    where:
      status && status !== "ALL"
        ? eq(payments.status, status as typeof payments.status.enumValues[number])
        : undefined,
    orderBy: [desc(payments.createdAt)],
    with: {
      order: {
        columns: {
          id: true,
          orderNumber: true,
          patientName: true,
          phone: true,
          serviceNameSnapshot: true,
          priceSnapshot: true,
          status: true,
        },
      },
      reviewedBy: {
        columns: { id: true, name: true },
      },
    },
    limit: 200,
  });

  return NextResponse.json({ payments: items });
}
