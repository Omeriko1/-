import { upsertRsvp } from "@/lib/db";
import { firstError, rsvpSchema } from "@/lib/validation";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "הבקשה אינה תקינה" }, { status: 400 });
  }
  const parsed = rsvpSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: firstError(parsed.error) }, { status: 400 });

  const { rsvp, created } = await upsertRsvp(parsed.data);
  return Response.json({
    created,
    message: created ? "תודה! אישור ההגעה שלך נקלט בהצלחה" : "אישור ההגעה שלך עודכן בהצלחה!",
    rsvp: { name: rsvp.name, phone: rsvp.phone, status: rsvp.status, guestsCount: rsvp.guestsCount, note: rsvp.note },
  });
}
