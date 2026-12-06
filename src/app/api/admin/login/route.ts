import { cookies } from "next/headers";
import { checkPassword, COOKIE, cookieOptions, makeToken } from "@/lib/auth";

// הגבלת ניסיונות פשוטה בזיכרון
const attempts = new Map<string, { n: number; until: number }>();

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const a = attempts.get(ip);
  if (a && a.n >= 8 && a.until > Date.now())
    return Response.json({ error: "יותר מדי ניסיונות. נסו שוב בעוד כמה דקות" }, { status: 429 });

  const body = await req.json().catch(() => ({}));
  const password = typeof body?.password === "string" ? body.password : "";
  if (!process.env.ADMIN_PASSWORD)
    return Response.json({ error: "לא הוגדרה סיסמת מנהל (ADMIN_PASSWORD) בשרת" }, { status: 500 });
  if (!checkPassword(password)) {
    attempts.set(ip, { n: (a?.n ?? 0) + 1, until: Date.now() + 5 * 60_000 });
    return Response.json({ error: "הסיסמה שגויה" }, { status: 401 });
  }
  attempts.delete(ip);
  (await cookies()).set(COOKIE, makeToken(), cookieOptions);
  return Response.json({ ok: true });
}
