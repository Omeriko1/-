"use client";

import { useEffect, useRef, useState } from "react";
import { EVENT_TYPE_PRESETS, type EventInfo } from "@/lib/types";

interface Props {
  event: EventInfo;
  setEvent: (e: EventInfo) => void;
  toast: (t: string, k?: "ok" | "err") => void;
  onUnauthorized: () => void;
}

const OTHER = "__other";
const MAX = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function SettingsPanel({ event, setEvent, toast, onUnauthorized }: Props) {
  const isPreset = EVENT_TYPE_PRESETS.includes(event.eventType);
  const [typeSel, setTypeSel] = useState(isPreset ? event.eventType : OTHER);
  const [customType, setCustomType] = useState(isPreset ? "" : event.eventType);
  const [f, setF] = useState({ title: event.title, eventDate: event.eventDate, eventTime: event.eventTime, location: event.location, mapUrl: event.mapUrl });
  const [urlInput, setUrlInput] = useState(/^https?:/.test(event.imageUrl) ? event.imageUrl : "");
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState("");
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [brokenImg, setBrokenImg] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (filePreview) URL.revokeObjectURL(filePreview); }, [filePreview]);

  // סדר עדיפויות לתצוגה מקדימה: קובץ חדש > קישור חיצוני > תמונה שמורה
  const preview = removed ? "" : filePreview || urlInput.trim() || event.imageUrl;
  useEffect(() => setBrokenImg(false), [preview]);

  function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    if (!TYPES.includes(picked.type)) return setError("סוג הקובץ אינו נתמך. ניתן להעלות JPG, PNG או WEBP בלבד");
    if (picked.size > MAX) return setError("הקובץ גדול מדי (עד 5MB)");
    setError("");
    setFile(picked);
    setFilePreview(URL.createObjectURL(picked));
    setUrlInput("");
    setRemoved(false);
  }

  function removeImage() {
    setFile(null); setFilePreview(""); setUrlInput(""); setRemoved(true);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const eventType = typeSel === OTHER ? customType.trim() : typeSel;
    const fd = new FormData();
    fd.set("eventType", eventType);
    Object.entries(f).forEach(([k, v]) => fd.set(k, v));
    if (file) fd.set("image", file);
    else if (urlInput.trim()) fd.set("imageUrl", urlInput.trim());
    if (removed && !file && !urlInput.trim()) fd.set("removeImage", "1");

    setBusy(true);
    try {
      const res = await fetch("/api/admin/event", { method: "PUT", body: fd });
      if (res.status === 401) { onUnauthorized(); return; }
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return setError(json.error || "השמירה נכשלה");
      setEvent(json.event);
      setFile(null); setFilePreview(""); setRemoved(false);
      setUrlInput(/^https?:/.test(json.event.imageUrl) ? json.event.imageUrl : "");
      toast("ההגדרות נשמרו בהצלחה ✓");
    } catch {
      setError("אין חיבור לשרת");
    } finally {
      setBusy(false);
    }
  }

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <form onSubmit={save} className="grid gap-5 lg:grid-cols-2">
      <section className="card space-y-5 p-5 sm:p-6">
        <h2 className="text-xl font-extrabold">פרטי האירוע</h2>
        <div>
          <label className="label" htmlFor="et">סוג האירוע</label>
          <select id="et" className="input" value={typeSel} onChange={(e) => setTypeSel(e.target.value)}>
            {EVENT_TYPE_PRESETS.map((t) => <option key={t}>{t}</option>)}
            <option value={OTHER}>אחר (הקלדה חופשית)</option>
          </select>
          {typeSel === OTHER && <input className="input mt-2" placeholder="לדוגמה: מסיבת רווקות" maxLength={40} value={customType} onChange={(e) => setCustomType(e.target.value)} />}
        </div>
        <div>
          <label className="label" htmlFor="tt">כותרת האירוע</label>
          <input id="tt" className="input" maxLength={120} value={f.title} onChange={set("title")} placeholder="החתונה של דניאל ונועה" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="dt">תאריך</label><input id="dt" type="date" className="input" value={f.eventDate} onChange={set("eventDate")} /></div>
          <div><label className="label" htmlFor="tm">שעה</label><input id="tm" type="time" className="input" value={f.eventTime} onChange={set("eventTime")} /></div>
        </div>
        <div>
          <label className="label" htmlFor="lc">מיקום</label>
          <input id="lc" className="input" maxLength={200} value={f.location} onChange={set("location")} placeholder="אולמי הגן, רחוב הדקל 5, תל אביב" />
        </div>
        <div>
          <label className="label" htmlFor="mp">קישור ניווט (Waze / Google Maps)</label>
          <input id="mp" className="input text-left" dir="ltr" value={f.mapUrl} onChange={set("mapUrl")} placeholder="https://waze.com/ul/..." />
        </div>
      </section>

      <section className="card space-y-4 p-5 sm:p-6">
        <h2 className="text-xl font-extrabold">תמונת הזמנה</h2>
        <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-3">
          {preview && !brokenImg ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="תצוגה מקדימה של ההזמנה" className="mx-auto max-h-96 w-auto max-w-full rounded-lg object-contain" onError={() => setBrokenImg(true)} />
          ) : (
            <p className="py-12 text-center text-slate-500">{brokenImg ? "לא ניתן לטעון את התמונה מהקישור" : "לא נבחרה תמונת הזמנה"}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ghost btn-sm" onClick={() => fileRef.current?.click()}>⬆ {preview ? "החלפת תמונה" : "העלאת תמונה"}</button>
          {preview && <button type="button" className="btn-ghost btn-sm !text-red-600" onClick={removeImage}>הסרת תמונה</button>}
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pickFile} />
        </div>
        <p className="text-xs text-slate-500">JPG, PNG או WEBP, עד 5MB.</p>
        <div>
          <label className="label" htmlFor="iu">או הדביקו קישור לתמונה</label>
          <input id="iu" className="input text-left" dir="ltr" placeholder="https://example.com/invite.jpg" value={urlInput}
            onChange={(e) => { setUrlInput(e.target.value); if (e.target.value) { setFile(null); setFilePreview(""); setRemoved(false); } }} />
        </div>
      </section>

      <div className="lg:col-span-2">
        {error && <p role="alert" className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p>}
        <button className="btn-primary w-full sm:w-auto sm:min-w-48" disabled={busy}>{busy ? "שומר…" : "שמירת הגדרות"}</button>
      </div>
    </form>
  );
}
