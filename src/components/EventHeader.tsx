import type { EventInfo } from "@/lib/types";
import { formatEventDate } from "@/lib/format";

export default function EventHeader({ event }: { event: EventInfo }) {
  const when = formatEventDate(event.eventDate, event.eventTime);
  return (
    <section className="card overflow-hidden">
      {event.imageUrl && (
        <div className="bg-gradient-to-b from-brand-50 to-stone-100 p-3 sm:p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={event.imageUrl}
            alt={`הזמנה: ${event.title}`}
            className="mx-auto block h-auto max-h-[80vh] w-auto max-w-full rounded-xl object-contain shadow-md"
          />
        </div>
      )}
      <div className="px-5 py-6 text-center sm:px-8">
        <span className="inline-block rounded-full bg-brand-100 px-4 py-1 text-sm font-bold text-brand-800">
          {event.eventType}
        </span>
        <h1 className="mt-3 text-3xl font-extrabold leading-tight text-slate-900 sm:text-4xl">{event.title}</h1>
        {(when || event.location) && (
          <ul className="mt-4 space-y-1.5 text-lg text-slate-600">
            {when && <li>📅 {when}</li>}
            {event.location && <li>📍 {event.location}</li>}
          </ul>
        )}
        {event.mapUrl && (
          <a href={event.mapUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm mt-4">
            🧭 ניווט למקום (Waze / Google Maps)
          </a>
        )}
      </div>
    </section>
  );
}
