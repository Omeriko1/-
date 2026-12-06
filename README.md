# מערכת אישורי הגעה (RSVP) בעברית · Hebrew RSVP System

Next.js (App Router) + TypeScript + Tailwind · SQLite (better-sqlite3) · ממשק RTL מלא.

## הרצה / Run
```bash
npm install
npm run dev          # פיתוח: http://localhost:3000
# או לפרודקשן:
npm run build && npm start
```
- דף אורחים (קישור לשיתוף): `http://localhost:3000/` (גם `/rsvp`)
- לוח ניהול: `http://localhost:3000/admin`
- **סיסמת מנהל ברירת מחדל / default admin password: `admin1234`** (קובץ `.env`, משתנה `ADMIN_PASSWORD`) — החליפו לפני פרסום.

## הגדרות (`.env`)
| משתנה | תיאור |
|---|---|
| `ADMIN_PASSWORD` | סיסמת הכניסה ל-/admin |
| `SESSION_SECRET` | מפתח לחתימת ה-cookie (אופציונלי) |
| `COOKIE_SECURE=1` | להפעלה כשהאתר רץ ב-HTTPS |
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_BUCKET` | אם מוגדרים – תמונות ההזמנה נשמרות ב-Supabase Storage; אחרת ב-`public/uploads` |

הנתונים נשמרים ב-`data/rsvp.db` (נוצר אוטומטית עם ברירות מחדל בעברית).

## פריסה ב-Render (עם דומיין)
1. ב-[render.com](https://render.com): **New → Blueprint** → בחרו את הריפו הזה (הקובץ `render.yaml` מוגדר מראש).
2. הזינו `ADMIN_PASSWORD` כשתתבקשו. הדיסק הקבוע (`/var/data`) שומר את מסד הנתונים והתמונות.
3. לדומיין משלכם: Settings → Custom Domains → הוסיפו את הדומיין ועדכנו אצל הרשם רשומת CNAME לכתובת שמוצגת.

## פריסה חינמית: Vercel + Supabase
1. ב-Supabase: צרו פרויקט, ובעורך ה-SQL הריצו את `supabase/schema.sql` (יוצר טבלאות ו-bucket ציבורי בשם `invitations`).
2. ב-Vercel: **Add New → Project** ← בחרו את הריפו. הגדירו משתני סביבה:
   `ADMIN_PASSWORD`, `SESSION_SECRET`, `COOKIE_SECURE=1`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_BUCKET=invitations`.
3. כשמוגדרים `SUPABASE_URL` ו-`SUPABASE_SERVICE_KEY` האפליקציה משתמשת ב-Supabase לנתונים ולתמונות; אחרת ב-SQLite מקומי.
- ב-Vercel גוף בקשה מוגבל ל-4.5MB, לכן העלו תמונות עד כ-4MB.
- אל תחשפו את `SUPABASE_SERVICE_KEY` – הוא נשמר רק כמשתנה סביבה בשרת.
