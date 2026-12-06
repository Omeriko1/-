import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "public", "uploads");

/** בדיקת חתימת הקובץ (magic bytes) כדי לא להסתמך רק על ה-MIME שהדפדפן דיווח. */
function matchesSignature(buf: Buffer, mime: string): boolean {
  if (mime === "image/jpeg") return buf[0] === 0xff && buf[1] === 0xd8;
  if (mime === "image/png") return buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mime === "image/webp") return buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP";
  return false;
}

export function validateImage(file: File, buf: Buffer): string | null {
  if (!ALLOWED_TYPES[file.type]) return "סוג הקובץ אינו נתמך. ניתן להעלות JPG, PNG או WEBP בלבד";
  if (file.size > MAX_IMAGE_BYTES || buf.length > MAX_IMAGE_BYTES) return "הקובץ גדול מדי (עד 5MB)";
  if (buf.length === 0 || !matchesSignature(buf, file.type)) return "הקובץ אינו תמונה תקינה";
  return null;
}

const supabase = () => {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_KEY;
  return url && key ? { url, key, bucket: process.env.SUPABASE_BUCKET || "invitations" } : null;
};

/** שומר תמונה ומחזיר כתובת ציבורית. Supabase Storage אם הוגדר, אחרת public/uploads. */
export async function saveImage(file: File, buf: Buffer): Promise<string> {
  const name = `${crypto.randomUUID()}.${ALLOWED_TYPES[file.type]}`;
  const sb = supabase();
  if (sb) {
    const res = await fetch(`${sb.url}/storage/v1/object/${sb.bucket}/${name}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${sb.key}`, "Content-Type": file.type, "x-upsert": "true" },
      body: new Uint8Array(buf),
    });
    if (!res.ok) throw new Error("העלאה ל-Supabase נכשלה");
    return `${sb.url}/storage/v1/object/public/${sb.bucket}/${name}`;
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), buf);
  return `/api/uploads/${name}`;
}

/** מוחק תמונה שהועלתה בעבר (מקומית או Supabase). כתובות חיצוניות לא נמחקות. */
export async function deleteImage(url: string): Promise<void> {
  try {
    if (url.startsWith("/api/uploads/")) {
      const name = path.basename(url);
      if (/^[\w-]+\.(jpg|png|webp)$/.test(name)) await fs.unlink(path.join(UPLOAD_DIR, name));
      return;
    }
    const sb = supabase();
    const prefix = sb && `${sb.url}/storage/v1/object/public/${sb.bucket}/`;
    if (sb && prefix && url.startsWith(prefix)) {
      await fetch(`${sb.url}/storage/v1/object/${sb.bucket}/${path.basename(url)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${sb.key}` },
      });
    }
  } catch {
    /* מחיקה היא best-effort */
  }
}

export const UPLOAD_PATH = UPLOAD_DIR;
