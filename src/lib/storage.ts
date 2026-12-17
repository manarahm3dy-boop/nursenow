import { put } from "@vercel/blob";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

const ALLOWED_TYPES = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/jpg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
  ["image/heic", "heic"],
  ["image/heif", "heif"],
]);

export async function saveUploadedImage(
  file: File,
  folder: "nurses" | "services" | "receipts"
): Promise<string> {
  const mime = file.type || "image/jpeg";
  const ext =
    ALLOWED_TYPES.get(mime) ||
    (mime.startsWith("image/") ? mime.split("/")[1] || "jpg" : null);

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

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // On Vercel serverless, the filesystem is read-only; store as a validated data URL in Neon DB
  if (process.env.VERCEL === "1") {
    return `data:${mime};base64,${buffer.toString("base64")}`;
  }

  try {
    const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, filename), buffer);
    return `/uploads/${folder}/${filename}`;
  } catch {
    // Fallback to data URL if local directory is not writable
    return `data:${mime};base64,${buffer.toString("base64")}`;
  }
}
