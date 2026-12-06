import { listRsvps } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";
import { formatPhone } from "@/lib/phone";
import { STATUS_LABEL } from "@/lib/types";

export const dynamic = "force-dynamic";

// מונע הרצת נוסחאות באקסל (CSV injection) ומבצע escape תקני
function cell(v: string | number): string {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const header = ["שם מלא", "טלפון", "סטטוס", "כמות מגיעים", "הערה / ברכה", "עודכן לאחרונה"];
  const rows = (await listRsvps()).map((r) => [
    r.name,
    formatPhone(r.phone),
    STATUS_LABEL[r.status],
    r.guestsCount,
    r.note,
    new Date(r.updatedAt).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" }),
  ]);
  const csv = "﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rsvp-${date}.csv"`,
    },
  });
}
