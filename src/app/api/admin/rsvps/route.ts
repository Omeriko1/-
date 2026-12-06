import { findByPhone, insertRsvp, listRsvps } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";
import { firstError, rsvpSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  return Response.json({ rsvps: listRsvps() });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = await req.json().catch(() => null);
  const parsed = rsvpSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: firstError(parsed.error) }, { status: 400 });
  if (findByPhone(parsed.data.phone))
    return Response.json({ error: "מספר הטלפון כבר קיים ברשימה" }, { status: 409 });
  return Response.json({ rsvp: insertRsvp(parsed.data) }, { status: 201 });
}
