import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/auth";
import { saveUploadedImage } from "@/lib/storage";

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission([
    "services.create",
    "services.edit",
    "services.manage",
    "nurses.manage",
  ]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") || "services");
    const folder =
      folderRaw === "nurses" || folderRaw === "receipts" ? folderRaw : "services";

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "يرجى اختيار ملف صورة" }, { status: 400 });
    }

    const url = await saveUploadedImage(file, folder);
    return NextResponse.json({ url });
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "INVALID_IMAGE_TYPE") {
        return NextResponse.json(
          { error: "يُسمح برفع صور بصيغة JPG أو PNG أو WEBP فقط" },
          { status: 400 }
        );
      }
      if (err.message === "IMAGE_TOO_LARGE") {
        return NextResponse.json(
          { error: "حجم الصورة يجب ألا يتجاوز 4 ميجابايت" },
          { status: 400 }
        );
      }
    }
    console.error("Upload error:", err);
    return NextResponse.json({ error: "تعذر رفع الصورة" }, { status: 500 });
  }
}
