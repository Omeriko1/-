import { z } from "zod";
import { normalizePhone } from "./phone";

export const rsvpSchema = z
  .object({
    name: z.string({ required_error: "נא להזין שם מלא" }).trim().min(2, "נא להזין שם מלא").max(80, "השם ארוך מדי"),
    phone: z
      .string({ required_error: "נא להזין מספר טלפון" })
      .trim()
      .min(1, "נא להזין מספר טלפון")
      .transform((v, ctx) => {
        const n = normalizePhone(v);
        if (!n) {
          ctx.addIssue({ code: "custom", message: "מספר הטלפון אינו תקין (לדוגמה: 050-1234567)" });
          return z.NEVER;
        }
        return n;
      }),
    status: z.enum(["yes", "maybe", "no"], { errorMap: () => ({ message: "נא לבחור סטטוס הגעה" }) }),
    guestsCount: z.coerce
      .number({ invalid_type_error: "כמות המגיעים אינה תקינה" })
      .int("כמות המגיעים חייבת להיות מספר שלם")
      .min(0)
      .max(50, "ניתן לאשר עד 50 אורחים")
      .default(1),
    note: z.string().trim().max(500, "ההערה ארוכה מדי (עד 500 תווים)").optional().default(""),
  })
  .transform((v, ctx) => {
    if (v.status === "no") return { ...v, guestsCount: 0 };
    if (v.guestsCount < 1) {
      ctx.addIssue({ code: "custom", path: ["guestsCount"], message: "יש לציין לפחות אורח אחד" });
      return z.NEVER;
    }
    return v;
  });

const httpUrl = z
  .string()
  .trim()
  .max(2000, "הקישור ארוך מדי")
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "הקישור חייב להתחיל ב-http:// או https://");

export const eventSchema = z.object({
  eventType: z.string().trim().min(1, "נא לבחור או להזין סוג אירוע").max(40, "סוג האירוע ארוך מדי"),
  title: z.string().trim().min(1, "נא להזין כותרת לאירוע").max(120, "הכותרת ארוכה מדי"),
  eventDate: z.string().trim().refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "תאריך לא תקין"),
  eventTime: z.string().trim().refine((v) => v === "" || /^\d{2}:\d{2}$/.test(v), "שעה לא תקינה"),
  location: z.string().trim().max(200, "המיקום ארוך מדי"),
  mapUrl: httpUrl,
  imageUrl: httpUrl,
});

export function firstError(err: z.ZodError): string {
  return err.issues[0]?.message || "הנתונים שהוזנו אינם תקינים";
}
