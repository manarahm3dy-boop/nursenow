import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

const langSchema = z.object({
  language: z.enum(["ar", "en"]),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = langSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid language" }, { status: 400 });
    }

    const cookieStore = await cookies();
    cookieStore.set("nn_lang", parsed.data.language, {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
    });

    const user = await getCurrentUser();
    if (user) {
      await db
        .update(users)
        .set({ preferredLanguage: parsed.data.language, updatedAt: new Date() })
        .where(eq(users.id, user.id));
    }

    return NextResponse.json({ success: true, language: parsed.data.language });
  } catch {
    return NextResponse.json({ error: "Failed to save language" }, { status: 500 });
  }
}
