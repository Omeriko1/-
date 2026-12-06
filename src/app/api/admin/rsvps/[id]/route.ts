import { deleteRsvp, findByPhone, getRsvp, updateRsvp } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";
import { firstError, rsvpSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

async function idOf(ctx: Ctx) {
  const id = Number((await ctx.params).id);
  return Number.isInteger(id) ? id : null;
}

export async function PATCH(req: Request, ctx: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const id = await idOf(ctx);
  const existing = id ? await getRsvp(id) : null;
  if (!id || !existing) return Response.json({ error: "האורח לא נמצא" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const merged = {
    name: existing.name, phone: existing.phone, status: existing.status,
    guestsCount: existing.guestsCount, note: existing.note, ...(body ?? {}),
  };
  const parsed = rsvpSchema.safeParse(merged);
  if (!parsed.success) return Response.json({ error: firstError(parsed.error) }, { status: 400 });

  const dup = await findByPhone(parsed.data.phone);
  if (dup && dup.id !== id) return Response.json({ error: "מספר הטלפון כבר קיים ברשימה" }, { status: 409 });
  return Response.json({ rsvp: await updateRsvp(id, parsed.data) });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  if (!(await isAdmin())) return unauthorized();
  const id = await idOf(ctx);
  if (!id || !(await deleteRsvp(id))) return Response.json({ error: "האורח לא נמצא" }, { status: 404 });
  return Response.json({ ok: true });
}
