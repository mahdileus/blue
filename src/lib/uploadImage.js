import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

const UPLOAD_DIR = "/data/uploads";
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif",];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

export async function uploadImage(file, prefix = "file") {
  if (!file || file.size === 0) return null;

  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("نوع فایل مجاز نیست");
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("حجم فایل بیشتر از 5 مگابایت است");
  }

  await mkdir(UPLOAD_DIR, { recursive: true });

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = path.extname(file.name).toLowerCase() || ".webp";
  const filename = `${prefix}-${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
  const filepath = path.join(UPLOAD_DIR, filename);

  await writeFile(filepath, buffer);

  return `/api/uploads/${filename}`;
}
