import { NextResponse } from "next/server";
import { getPublicActiveServices } from "@/lib/orders-service";

export async function GET() {
  try {
    const items = await getPublicActiveServices();
    return NextResponse.json({ services: items });
  } catch (err) {
    console.error("Failed to fetch public services:", err);
    return NextResponse.json(
      { error: "تعذر تحميل الخدمات حاليًا" },
      { status: 500 }
    );
  }
}
