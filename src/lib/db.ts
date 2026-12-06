import fs from "fs";
import path from "path";
import type Database from "better-sqlite3";
import type { EventInfo, Rsvp, RsvpStatus } from "./types";

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "rsvp.db");

const g = globalThis as unknown as { __rsvpDb?: Database.Database };

function init(): Database.Database {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const DB: typeof Database = require("better-sqlite3");
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DB(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS event (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      event_type TEXT NOT NULL,
      title TEXT NOT NULL,
      event_date TEXT NOT NULL DEFAULT '',
      event_time TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      map_url TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS rsvps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL CHECK (status IN ('yes','maybe','no')),
      guests_count INTEGER NOT NULL DEFAULT 0,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
  db.prepare(
    "INSERT OR IGNORE INTO event (id, event_type, title) VALUES (1, 'אירוע מיוחד', 'נשמח לראותכם!')"
  ).run();
  return db;
}

export function db(): Database.Database {
  return (g.__rsvpDb ??= init());
}

/* ---------- Backend selection ---------- */
const SB_URL = process.env.SUPABASE_URL?.replace(/\/$/, "");
const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
const useSupabase = Boolean(SB_URL && SB_KEY);

async function sb<T = unknown>(pathAndQuery: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${SB_URL}/rest/v1/${pathAndQuery}`, {
    ...init,
    cache: "no-store",
    headers: {
      apikey: SB_KEY!,
      Authorization: `Bearer ${SB_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...init.headers,
    },
  });
  if (!res.ok) {
    const body = await res.text();
    const err = new Error(`Supabase ${res.status}: ${body}`) as Error & { code?: string };
    if (body.includes("23505")) err.code = "DUPLICATE";
    throw err;
  }
  return (res.status === 204 ? [] : await res.json()) as T;
}

/* ---------- Event ---------- */
interface EventRow {
  event_type: string; title: string; event_date: string; event_time: string;
  location: string; map_url: string; image_url: string;
}
const mapEvent = (r: EventRow): EventInfo => ({
  eventType: r.event_type, title: r.title, eventDate: r.event_date, eventTime: r.event_time,
  location: r.location, mapUrl: r.map_url, imageUrl: r.image_url,
});

export async function getEvent(): Promise<EventInfo> {
  if (useSupabase) {
    const rows = await sb<EventRow[]>("event?id=eq.1&select=*");
    if (rows[0]) return mapEvent(rows[0]);
    const created = await sb<EventRow[]>("event", {
      method: "POST",
      body: JSON.stringify({ id: 1, event_type: "אירוע מיוחד", title: "נשמח לראותכם!" }),
    });
    return mapEvent(created[0]);
  }
  return mapEvent(db().prepare("SELECT * FROM event WHERE id = 1").get() as EventRow);
}

export async function saveEvent(e: EventInfo): Promise<EventInfo> {
  if (useSupabase) {
    const rows = await sb<EventRow[]>("event?id=eq.1", {
      method: "PATCH",
      body: JSON.stringify({
        event_type: e.eventType, title: e.title, event_date: e.eventDate, event_time: e.eventTime,
        location: e.location, map_url: e.mapUrl, image_url: e.imageUrl,
      }),
    });
    return mapEvent(rows[0]);
  }
  db()
    .prepare(
      `UPDATE event SET event_type=@eventType, title=@title, event_date=@eventDate,
       event_time=@eventTime, location=@location, map_url=@mapUrl, image_url=@imageUrl WHERE id=1`
    )
    .run(e);
  return getEvent();
}

/* ---------- RSVPs ---------- */
interface RsvpRow {
  id: number; name: string; phone: string; status: RsvpStatus;
  guests_count: number; note: string; created_at: string; updated_at: string;
}
const map = (r: RsvpRow): Rsvp => ({
  id: r.id, name: r.name, phone: r.phone, status: r.status, guestsCount: r.guests_count,
  note: r.note, createdAt: new Date(r.created_at).toISOString(), updatedAt: new Date(r.updated_at).toISOString(),
});

export interface RsvpInput { name: string; phone: string; status: RsvpStatus; guestsCount: number; note: string }

const cols = (i: RsvpInput) => ({
  name: i.name, phone: i.phone, status: i.status, guests_count: i.guestsCount, note: i.note,
});

export async function listRsvps(): Promise<Rsvp[]> {
  if (useSupabase) return (await sb<RsvpRow[]>("rsvps?select=*&order=updated_at.desc")).map(map);
  return (db().prepare("SELECT * FROM rsvps ORDER BY updated_at DESC").all() as RsvpRow[]).map(map);
}

export async function getRsvp(id: number): Promise<Rsvp | null> {
  if (useSupabase) {
    const rows = await sb<RsvpRow[]>(`rsvps?id=eq.${id}&select=*`);
    return rows[0] ? map(rows[0]) : null;
  }
  const r = db().prepare("SELECT * FROM rsvps WHERE id = ?").get(id) as RsvpRow | undefined;
  return r ? map(r) : null;
}

export async function findByPhone(phone: string): Promise<Rsvp | null> {
  if (useSupabase) {
    const rows = await sb<RsvpRow[]>(`rsvps?phone=eq.${encodeURIComponent(phone)}&select=*`);
    return rows[0] ? map(rows[0]) : null;
  }
  const r = db().prepare("SELECT * FROM rsvps WHERE phone = ?").get(phone) as RsvpRow | undefined;
  return r ? map(r) : null;
}

export async function insertRsvp(i: RsvpInput): Promise<Rsvp> {
  if (useSupabase) {
    const rows = await sb<RsvpRow[]>("rsvps", { method: "POST", body: JSON.stringify(cols(i)) });
    return map(rows[0]);
  }
  const now = new Date().toISOString();
  const info = db()
    .prepare(
      "INSERT INTO rsvps (name, phone, status, guests_count, note, created_at, updated_at) VALUES (?,?,?,?,?,?,?)"
    )
    .run(i.name, i.phone, i.status, i.guestsCount, i.note, now, now);
  return (await getRsvp(Number(info.lastInsertRowid)))!;
}

export async function updateRsvp(id: number, i: RsvpInput): Promise<Rsvp | null> {
  const now = new Date().toISOString();
  if (useSupabase) {
    const rows = await sb<RsvpRow[]>(`rsvps?id=eq.${id}`, {
      method: "PATCH",
      body: JSON.stringify({ ...cols(i), updated_at: now }),
    });
    return rows[0] ? map(rows[0]) : null;
  }
  db()
    .prepare("UPDATE rsvps SET name=?, phone=?, status=?, guests_count=?, note=?, updated_at=? WHERE id=?")
    .run(i.name, i.phone, i.status, i.guestsCount, i.note, now, id);
  return getRsvp(id);
}

/** יצירה או עדכון לפי טלפון מנורמל. */
export async function upsertRsvp(i: RsvpInput): Promise<{ rsvp: Rsvp; created: boolean }> {
  const existing = await findByPhone(i.phone);
  if (existing) return { rsvp: (await updateRsvp(existing.id, i))!, created: false };
  try {
    return { rsvp: await insertRsvp(i), created: true };
  } catch (e) {
    // מרוץ בין שתי שליחות באותו טלפון: מעדכנים את הרשומה שנוצרה
    const again = await findByPhone(i.phone);
    if (again) return { rsvp: (await updateRsvp(again.id, i))!, created: false };
    throw e;
  }
}

export async function deleteRsvp(id: number): Promise<boolean> {
  if (useSupabase) return (await sb<RsvpRow[]>(`rsvps?id=eq.${id}`, { method: "DELETE" })).length > 0;
  return db().prepare("DELETE FROM rsvps WHERE id = ?").run(id).changes > 0;
}
