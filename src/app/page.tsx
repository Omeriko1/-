import EventHeader from "@/components/EventHeader";
import RsvpForm from "@/components/RsvpForm";
import { getEvent } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const e = await getEvent();
  return { title: `${e.title} · אישור הגעה`, description: `${e.eventType} – אישור הגעה` };
}

export default async function Page() {
  const event = await getEvent();
  return (
    <main className="mx-auto max-w-xl space-y-5 px-4 py-6 sm:py-10">
      <EventHeader event={event} />
      <RsvpForm />
      <p className="pb-4 text-center text-xs text-slate-400">
        <a href="/admin" className="hover:underline">כניסת מארגנים</a>
      </p>
    </main>
  );
}
