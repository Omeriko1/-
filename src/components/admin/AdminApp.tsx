"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import type { EventInfo, Rsvp } from "@/lib/types";
import GuestsPanel from "./GuestsPanel";
import SettingsPanel from "./SettingsPanel";

export interface Toast { id: number; text: string; kind: "ok" | "err" }

export default function AdminApp({ initialEvent, initialRsvps }: { initialEvent: EventInfo; initialRsvps: Rsvp[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<"guests" | "settings">("guests");
  const [event, setEvent] = useState(initialEvent);
  const [rsvps, setRsvps] = useState(initialRsvps);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((text: string, kind: "ok" | "err" = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  /** מעטפת fetch: מטפלת בפקיעת התחברות ובשגיאות רשת */
  const api = useCallback(async (url: string, init?: RequestInit) => {
    try {
      const res = await fetch(url, init);
      if (res.status === 401) { router.refresh(); throw new Error("ההתחברות פגה, יש להתחבר מחדש"); }
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "אירעה שגיאה");
      return json;
    } catch (e) {
      if (e instanceof TypeError) throw new Error("אין חיבור לשרת");
      throw e;
    }
  }, [router]);

  const stats = useMemo(() => {
    const by = (s: string) => rsvps.filter((r) => r.status === s);
    const sum = (a: Rsvp[]) => a.reduce((n, r) => n + r.guestsCount, 0);
    return { yes: by("yes").length, yesGuests: sum(by("yes")), maybe: by("maybe").length, maybeGuests: sum(by("maybe")), no: by("no").length };
  }, [rsvps]);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  }

  const tabs = [["guests", "ניהול אורחים"], ["settings", "הגדרות אירוע והזמנה"]] as const;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-brand-700">{event.eventType}</p>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{event.title}</h1>
        </div>
        <div className="flex gap-2">
          <a href="/" target="_blank" className="btn-ghost btn-sm">צפייה בדף האורחים ↗</a>
          <button onClick={logout} className="btn-ghost btn-sm">התנתקות</button>
        </div>
      </header>

      <nav className="mb-5 flex gap-1 rounded-xl bg-stone-200/70 p-1" role="tablist">
        {tabs.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-bold transition sm:text-base ${tab === k ? "bg-white shadow text-brand-700" : "text-slate-600 hover:text-slate-900"}`}>
            {label}
          </button>
        ))}
      </nav>

      {tab === "guests" ? (
        <GuestsPanel rsvps={rsvps} setRsvps={setRsvps} stats={stats} api={api} toast={toast} />
      ) : (
        <SettingsPanel event={event} setEvent={setEvent} toast={toast} onUnauthorized={() => router.refresh()} />
      )}

      <div className="fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`rounded-xl px-5 py-3 text-sm font-bold text-white shadow-lg ${t.kind === "ok" ? "bg-slate-900" : "bg-rose-600"}`}>{t.text}</div>
        ))}
      </div>
    </div>
  );
}
