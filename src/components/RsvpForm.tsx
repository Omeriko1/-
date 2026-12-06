"use client";

import { useEffect, useState } from "react";
import type { RsvpStatus } from "@/lib/types";
import { formatPhone } from "@/lib/phone";

interface Saved { name: string; phone: string; status: RsvpStatus; guestsCount: number; note: string }
const KEY = "rsvp:last";

const OPTIONS: { value: RsvpStatus; label: string; icon: string; on: string }[] = [
  { value: "yes", label: "מגיע/ה בשמחה", icon: "🎉", on: "border-emerald-500 bg-emerald-50 text-emerald-800 ring-4 ring-emerald-100" },
  { value: "maybe", label: "אולי / עדיין לא בטוח/ה", icon: "🤔", on: "border-amber-500 bg-amber-50 text-amber-800 ring-4 ring-amber-100" },
  { value: "no", label: "לצערי לא אוכל להגיע", icon: "😔", on: "border-rose-500 bg-rose-50 text-rose-800 ring-4 ring-rose-100" },
];

const SUMMARY: Record<RsvpStatus, string> = {
  yes: "מגיע/ה בשמחה 🎉",
  maybe: "אולי / עדיין לא בטוח/ה 🤔",
  no: "לצערי לא אוכל להגיע 😔",
};

export default function RsvpForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<RsvpStatus | "">("");
  const [guests, setGuests] = useState(1);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ message: string; data: Saved } | null>(null);

  // מילוי אוטומטי אם האורח כבר ענה מהמכשיר הזה
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "null") as Saved | null;
      if (s?.phone) {
        setName(s.name); setPhone(formatPhone(s.phone)); setStatus(s.status);
        setGuests(s.guestsCount || 1); setNote(s.note || "");
        setDone({ message: "קיבלנו את תשובתך", data: s });
      }
    } catch { /* ignore */ }
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2) return setError("נא להזין שם מלא");
    if (!phone.trim()) return setError("נא להזין מספר טלפון");
    if (!status) return setError("נא לבחור סטטוס הגעה");
    setBusy(true);
    try {
      const res = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, status, guestsCount: status === "no" ? 0 : guests, note }),
      });
      const json = await res.json();
      if (!res.ok) return setError(json.error || "אירעה שגיאה, נסו שוב");
      localStorage.setItem(KEY, JSON.stringify(json.rsvp));
      setPhone(formatPhone(json.rsvp.phone));
      setDone({ message: json.message, data: json.rsvp });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("אין חיבור לשרת. בדקו את החיבור ונסו שוב");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    const d = done.data;
    return (
      <section className="card p-6 text-center sm:p-8" aria-live="polite">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl">✓</div>
        <h2 className="mt-4 text-2xl font-extrabold">{done.message}</h2>
        <dl className="mx-auto mt-5 max-w-sm divide-y divide-stone-100 rounded-xl bg-stone-50 text-right text-base">
          <Row k="שם" v={d.name} />
          <Row k="טלפון" v={formatPhone(d.phone)} />
          <Row k="סטטוס" v={SUMMARY[d.status]} />
          {d.status !== "no" && <Row k="כמות מגיעים" v={String(d.guestsCount)} />}
          {d.note && <Row k="הערה" v={d.note} />}
        </dl>
        <button className="btn-primary mt-6 w-full sm:w-auto" onClick={() => setDone(null)}>
          עדכון פרטים
        </button>
      </section>
    );
  }

  return (
    <form onSubmit={submit} className="card space-y-6 p-5 sm:p-8" noValidate>
      <div>
        <h2 className="text-2xl font-extrabold">אישור הגעה</h2>
        <p className="mt-1 text-slate-500">נשמח לדעת אם תגיעו – זה לוקח דקה.</p>
      </div>

      <div>
        <label className="label" htmlFor="name">שם מלא <span className="text-rose-600">*</span></label>
        <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="ישראל ישראלי" maxLength={80} />
      </div>

      <div>
        <label className="label" htmlFor="phone">מספר טלפון <span className="text-rose-600">*</span></label>
        <input id="phone" className="input text-left" dir="ltr" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="050-1234567" />
        <p className="mt-1 text-xs text-slate-500">לפי הטלפון נזהה אותך אם תרצו לעדכן את התשובה בהמשך.</p>
      </div>

      <fieldset>
        <legend className="label">סטטוס הגעה <span className="text-rose-600">*</span></legend>
        <div className="grid gap-2.5">
          {OPTIONS.map((o) => {
            const on = status === o.value;
            return (
              <button
                type="button" key={o.value} role="radio" aria-checked={on}
                onClick={() => { setStatus(o.value); if (o.value !== "no" && guests < 1) setGuests(1); }}
                className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3.5 text-right text-base font-bold transition ${on ? o.on : "border-stone-200 bg-white hover:border-stone-300"}`}
              >
                <span className="text-2xl" aria-hidden>{o.icon}</span>
                {o.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {status && status !== "no" && (
        <div>
          <span className="label">כמה מגיעים? (כולל אותך)</span>
          <div className="flex w-fit items-center gap-3">
            <button type="button" aria-label="הפחת" className="btn-ghost h-12 w-12 !p-0 text-2xl" onClick={() => setGuests((g) => Math.max(1, g - 1))}>−</button>
            <input
              aria-label="כמות מגיעים" inputMode="numeric"
              className="input w-20 text-center text-xl font-bold" value={guests}
              onChange={(e) => { const n = parseInt(e.target.value.replace(/\D/g, ""), 10); setGuests(Number.isNaN(n) ? 1 : Math.min(50, Math.max(1, n))); }}
            />
            <button type="button" aria-label="הוסף" className="btn-ghost h-12 w-12 !p-0 text-2xl" onClick={() => setGuests((g) => Math.min(50, g + 1))}>+</button>
          </div>
        </div>
      )}

      <div>
        <label className="label" htmlFor="note">הערה / ברכה / רגישויות למזון <span className="font-normal text-slate-400">(אופציונלי)</span></label>
        <textarea id="note" className="input min-h-24 resize-y" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="צמחוני, אלרגיה לאגוזים, ברכה חמה…" />
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p>
      )}

      <button className="btn-primary w-full py-4 text-lg" disabled={busy}>
        {busy ? "שולח…" : "שליחת אישור הגעה"}
      </button>
    </form>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-2.5">
      <dt className="text-slate-500">{k}</dt>
      <dd className="break-words font-semibold">{v}</dd>
    </div>
  );
}
