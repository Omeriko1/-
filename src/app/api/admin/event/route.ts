import { getEvent, saveEvent } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";
import { deleteImage, saveImage, validateImage } from "@/lib/storage";
import { eventSchema, firstError } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  return Response.json(await getEvent());
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) return unauthorized();

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "הבקשה אינה תקינה" }, { status: 400 });
  }
  const str = (k: string) => (typeof form.get(k) === "string" ? (form.get(k) as string) : "");

  const current = await getEvent();
  const parsed = eventSchema.safeParse({
    eventType: str("eventType"), title: str("title"), eventDate: str("eventDate"),
    eventTime: str("eventTime"), location: str("location"), mapUrl: str("mapUrl"),
    imageUrl: str("imageUrl"),
  });
  if (!parsed.success) return Response.json({ error: firstError(parsed.error) }, { status: 400 });

  let imageUrl = parsed.data.imageUrl; // כתובת חיצונית (או ריק)
  const file = form.get("image");
  const removeImage = str("removeImage") === "1";

  if (file instanceof File && file.size > 0) {
    const buf = Buffer.from(await file.arrayBuffer());
    const err = validateImage(file, buf);
    if (err) return Response.json({ error: err }, { status: 400 });
    try {
      imageUrl = await saveImage(file, buf);
    } catch (e) {
      return Response.json({ error: e instanceof Error ? e.message : "שמירת התמונה נכשלה" }, { status: 500 });
    }
  } else if (removeImage) {
    imageUrl = "";
  } else if (!imageUrl) {
    // לא הוזן קישור חדש ולא הועלה קובץ: שומרים את התמונה הנוכחית אלא אם התבקשה הסרה
    imageUrl = current.imageUrl;
  }

  const saved = await saveEvent({ ...parsed.data, imageUrl });
  if (current.imageUrl && current.imageUrl !== saved.imageUrl) await deleteImage(current.imageUrl);
  return Response.json({ event: saved, message: "ההגדרות נשמרו בהצלחה" });
}
