import { put } from "@vercel/blob";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

const ALLOWED_TYPES = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/jpg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

export async function saveUploadedImage(
  file: File,
  folder: "nurses" | "services" | "receipts"
): Promise<string> {
  const ext = ALLOWED_TYPES.get(file.type);
  if (!ext) {
    throw new Error("INVALID_IMAGE_TYPE");
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error("IMAGE_TOO_LARGE");
  }

  const filename = `${Date.now()}-${crypto.randomUUID()}.${ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`${folder}/${filename}`, file, {
      access: "public",
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return blob.url;
  }

  // Persistent local storage under public/uploads/
  const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
  await fs.mkdir(uploadDir, { recursive: true });
  const arrayBuffer = await file.arrayBuffer();
  await fs.writeFile(path.join(uploadDir, filename), Buffer.from(arrayBuffer));
  return `/uploads/${folder}/${filename}`;
}
