import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { requireApiPermission } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission(["services.create", "services.edit", "services.manage"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      {
        error:
          "مفتاح التخزين السحابي BLOB_READ_WRITE_TOKEN غير مضبوط. يمكنك إدخال رابط صورة خارجي مباشرة أو تفعيل Vercel Blob في إعدادات النشر.",
      },
      { status: 400 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "يرجى اختيار ملف صورة" }, { status: 400 });
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "يُسمح برفع ملفات الصور فقط" }, { status: 400 });
    }

    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json({ error: "حجم الصورة يجب أن لا يتجاوز 4 ميجابايت" }, { status: 400 });
    }

    const blob = await put(`services/${Date.now()}-${file.name}`, file, {
      access: "public",
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });

    return NextResponse.json({ url: blob.url });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "تعذر رفع الصورة" }, { status: 500 });
  }
}
