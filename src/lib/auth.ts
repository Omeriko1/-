import crypto from "crypto";
import { cookies } from "next/headers";

export const COOKIE = "admin_session";
const MAX_AGE = 60 * 60 * 24 * 7; // שבוע

const secret = () => process.env.SESSION_SECRET || `derived:${process.env.ADMIN_PASSWORD ?? ""}`;
const sign = (v: string) => crypto.createHmac("sha256", secret()).update(v).digest("hex");

const safeEq = (a: string, b: string) => {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
};

export function checkPassword(pw: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  return safeEq(pw, expected);
}

export function makeToken(): string {
  const exp = String(Date.now() + MAX_AGE * 1000);
  return `${exp}.${sign(exp)}`;
}

function validToken(t: string | undefined): boolean {
  if (!t || !process.env.ADMIN_PASSWORD) return false;
  const [exp, sig] = t.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEq(sig, sign(exp));
}

export async function isAdmin(): Promise<boolean> {
  return validToken((await cookies()).get(COOKIE)?.value);
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.COOKIE_SECURE === "1", // הפעילו ב-HTTPS בפרודקשן
  path: "/",
  maxAge: MAX_AGE,
};

export const unauthorized = () =>
  Response.json({ error: "נדרשת התחברות מחדש" }, { status: 401 });
