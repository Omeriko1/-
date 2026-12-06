"use client";

import { useMemo, useState } from "react";
import { formatPhone } from "@/lib/phone";
import { STATUS_LABEL, type Rsvp, type RsvpStatus } from "@/lib/types";

type Api = (url: string, init?: RequestInit) => Promise<any>;
interface Props {
  rsvps: Rsvp[];
  setRsvps: React.Dispatch<React.SetStateAction<Rsvp[]>>;
  stats: { yes: number; yesGuests: number; maybe: number; maybeGuests: number; no: number };
  api: Api;
  toast: (t: string, k?: "ok" | "err") => void;
}

const BADGE: Record<RsvpStatus, string> = {
  yes: "bg-emerald-100 text-emerald-800",
  maybe: "bg-amber-100 text-amber-800",
  no: "bg-rose-100 text-rose-800",
};

const FILTERS: [string, string][] = [["all", "הכל"], ["yes", "מגיעים"], ["maybe", "אולי"], ["no", "לא מגיעים"]];

interface Draft { id?: number; name: string; phone: string; status: RsvpStatus; guestsCount: number; note: string }
const EMPTY: Draft = { name: "", phone: "", status: "yes", guestsCount: 1, note: "" };

export default function GuestsPanel({ rsvps, setRsvps, stats, api, toast }: Props) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("updated");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [toDelete, setToDelete] = useState<Rsvp | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const digits = term.replace(/\D/g, "");
    return rsvps
      .filter((r) => filter === "all" || r.status === filter)
      .filter((r) => !term || r.name.toLowerCase().includes(term) || (digits && r.phone.includes(digits)))
      .sort((a, b) => (sort === "guests" ? b.guestsCount - a.guestsCount : b.updatedAt.localeCompare(a.updatedAt)));
  }, [rsvps, q, filter, sort]);

  const link = () => `${window.location.origin}/`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link());
      toast("הקישור הועתק ללוח ✓");
    } catch {
      window.prompt("העתיקו את הקישור:", link());
    }
  }

  function whatsapp() {
    const text = `היי! נשמח שתאשרו הגעה לאירוע שלנו 🎉\n${link()}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  async function save() {
    if (!draft) return;
    setBusy(true);
    setFormError("");
    try {
      const body = JSON.stringify({ ...draft, guestsCount: draft.status === "no" ? 0 : draft.guestsCount });
      const init = { method: draft.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body };
      const { rsvp } = await api(draft.id ? `/api/admin/rsvps/${draft.id}` : "/api/admin/rsvps", init);
      setRsvps((list) => (draft.id ? list.map((r) => (r.id === rsvp.id ? rsvp : r)) : [rsvp, ...list]));
      toast(draft.id ? "האורח עודכן בהצלחה" : "האורח נוסף בהצלחה");
      setDraft(null);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "אירעה שגיאה");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!toDelete) return;
    setBusy(true);
    try {
      await api(`/api/admin/rsvps/${toDelete.id}`, { method: "DELETE" });
      setRsvps((l) => l.filter((r) => r.id !== toDelete.id));
      toast("האורח נמחק");
      setToDelete(null);
    } catch (e) {
      toast(e instanceof Error ? e.message : "אירעה שגיאה", "err");
    } finally {
      setBusy(false);
    }
  }

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" });

  return (
    <div className="space-y-5">
      {/* KPI */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="אישרו הגעה (רשומות)" value={stats.yes} sub="ראשי משפחה / רשומות" tone="text-emerald-700" />
        <Kpi label="סה״כ מגיעים בפועל" value={stats.yesGuests} sub="כמות אורחים לקייטרינג ושולחנות" tone="text-white" strong />
        <Kpi label="אולי / מתלבטים" value={stats.maybe} sub={`עד ${stats.maybeGuests} אורחים פוטנציאליים`} tone="text-amber-700" />
        <Kpi label="לא מגיעים" value={stats.no} sub="רשומות" tone="text-rose-700" />
      </div>

      {/* Share + tools */}
      <div className="card flex flex-wrap items-center gap-2 p-4">
        <button onClick={copyLink} className="btn-primary btn-sm">🔗 העתק קישור לשליחה לאורחים</button>
        <button onClick={whatsapp} className="btn btn-sm bg-[#25D366] text-white hover:brightness-95">שתף ב-WhatsApp</button>
        <span className="flex-1" />
        <a href="/api/admin/export" className="btn-ghost btn-sm">⬇ ייצוא לאקסל / CSV</a>
        <button onClick={() => { setFormError(""); setDraft({ ...EMPTY }); }} className="btn-ghost btn-sm">＋ הוספת אורח ידנית</button>
      </div>

      {/* Filters */}
      <div className="card space-y-3 p-4">
        <div className="flex flex-wrap gap-3">
          <input className="input min-w-0 flex-1 basis-56 !py-2.5" placeholder="חיפוש לפי שם או טלפון…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="חיפוש" />
          <select className="input !w-auto !py-2.5" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="מיון">
            <option value="updated">מיון: עודכן לאחרונה</option>
            <option value="guests">מיון: כמות מגיעים</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map(([k, label]) => (
            <button key={k} onClick={() => setFilter(k)}
              className={`rounded-full border px-4 py-1.5 text-sm font-bold transition ${filter === k ? "border-brand-600 bg-brand-600 text-white" : "border-stone-300 bg-white text-slate-600 hover:bg-stone-100"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {rows.length === 0 ? (
          <div className="px-6 py-14 text-center text-slate-500">
            <div className="text-4xl">📭</div>
            <p className="mt-3 text-lg font-bold text-slate-700">{rsvps.length === 0 ? "עדיין לא התקבלו אישורי הגעה" : "לא נמצאו אורחים התואמים לחיפוש"}</p>
            {rsvps.length === 0 && <p className="mt-1 text-sm">שתפו את הקישור עם האורחים כדי להתחיל לקבל תשובות.</p>}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-right text-sm">
              <thead className="bg-stone-50 text-slate-500">
                <tr>
                  {["שם מלא", "טלפון", "סטטוס", "כמות מגיעים", "הערה / ברכה", "עודכן לאחרונה", "פעולות"].map((h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-3 font-bold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {rows.map((r) => (
                  <tr key={r.id} className="align-top hover:bg-stone-50/60">
                    <td className="px-4 py-3 font-bold">{r.name}</td>
                    <td className="whitespace-nowrap px-4 py-3" dir="ltr"><span className="block text-right">{formatPhone(r.phone)}</span></td>
                    <td className="px-4 py-3"><span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${BADGE[r.status]}`}>{STATUS_LABEL[r.status]}</span></td>
                    <td className="px-4 py-3 font-bold">{r.status === "no" ? "—" : r.guestsCount}</td>
                    <td className="max-w-[260px] break-words px-4 py-3 text-slate-600">{r.note || "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">{fmtDate(r.updatedAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <button className="btn-ghost btn-sm" onClick={() => { setFormError(""); setDraft({ id: r.id, name: r.name, phone: formatPhone(r.phone), status: r.status, guestsCount: r.guestsCount, note: r.note }); }}>עריכה</button>{" "}
                      <button className="btn-ghost btn-sm !text-red-600" onClick={() => setToDelete(r)}>מחיקה</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / edit modal */}
      {draft && (
        <Modal title={draft.id ? "עריכת אורח" : "הוספת אורח ידנית"} onClose={() => setDraft(null)}>
          <div className="space-y-4">
            <div>
              <label className="label">שם מלא</label>
              <input className="input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </div>
            <div>
              <label className="label">מספר טלפון</label>
              <input className="input text-left" dir="ltr" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="050-1234567" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">סטטוס</label>
                <select className="input" value={draft.status} onChange={(e) => { const s = e.target.value as RsvpStatus; setDraft({ ...draft, status: s, guestsCount: s === "no" ? 0 : Math.max(1, draft.guestsCount) }); }}>
                  <option value="yes">מגיע/ה</option><option value="maybe">אולי</option><option value="no">לא מגיע/ה</option>
                </select>
              </div>
              <div>
                <label className="label">כמות מגיעים</label>
                <input type="number" min={draft.status === "no" ? 0 : 1} max={50} disabled={draft.status === "no"} className="input disabled:bg-stone-100"
                  value={draft.guestsCount} onChange={(e) => setDraft({ ...draft, guestsCount: Number(e.target.value) })} />
              </div>
            </div>
            <div>
              <label className="label">הערה / ברכה</label>
              <textarea className="input" rows={3} maxLength={500} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
            </div>
            {formError && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{formError}</p>}
            <div className="flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => setDraft(null)}>ביטול</button>
              <button className="btn-primary" disabled={busy} onClick={save}>{busy ? "שומר…" : "שמירה"}</button>
            </div>
          </div>
        </Modal>
      )}

      {toDelete && (
        <Modal title="מחיקת אורח" onClose={() => setToDelete(null)}>
          <p className="text-base">האם למחוק את <b>{toDelete.name}</b> מהרשימה? לא ניתן לבטל פעולה זו.</p>
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setToDelete(null)}>ביטול</button>
            <button className="btn-danger" disabled={busy} onClick={remove}>כן, מחיקה</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Kpi({ label, value, sub, tone, strong }: { label: string; value: number; sub: string; tone: string; strong?: boolean }) {
  return (
    <div className={`card p-4 ${strong ? "!border-brand-700 !bg-brand-600 text-white" : ""}`}>
      <p className={`text-sm font-bold ${strong ? "text-brand-100" : "text-slate-500"}`}>{label}</p>
      <p className={`mt-1 text-4xl font-extrabold ${tone}`}>{value}</p>
      <p className={`mt-1 text-xs ${strong ? "text-brand-100" : "text-slate-400"}`}>{sub}</p>
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label={title}>
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-6 shadow-2xl sm:rounded-2xl">
        <h3 className="mb-4 text-xl font-extrabold">{title}</h3>
        {children}
      </div>
    </div>
  );
}
