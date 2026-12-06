import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import type { EventInfo, Rsvp, RsvpStatus } from "./types";

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "rsvp.db");

const g = globalThis as unknown as { __rsvpDb?: Database.Database };

function init(): Database.Database {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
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

/* ---------- Event ---------- */
interface EventRow {
  event_type: string; title: string; event_date: string; event_time: string;
  location: string; map_url: string; image_url: string;
}

export function getEvent(): EventInfo {
  const r = db().prepare("SELECT * FROM event WHERE id = 1").get() as EventRow;
  return {
    eventType: r.event_type, title: r.title, eventDate: r.event_date, eventTime: r.event_time,
    location: r.location, mapUrl: r.map_url, imageUrl: r.image_url,
  };
}

export function saveEvent(e: EventInfo): EventInfo {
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
  note: r.note, createdAt: r.created_at, updatedAt: r.updated_at,
});

export interface RsvpInput { name: string; phone: string; status: RsvpStatus; guestsCount: number; note: string }

export function listRsvps(): Rsvp[] {
  return (db().prepare("SELECT * FROM rsvps ORDER BY updated_at DESC").all() as RsvpRow[]).map(map);
}

export function getRsvp(id: number): Rsvp | null {
  const r = db().prepare("SELECT * FROM rsvps WHERE id = ?").get(id) as RsvpRow | undefined;
  return r ? map(r) : null;
}

export function findByPhone(phone: string): Rsvp | null {
  const r = db().prepare("SELECT * FROM rsvps WHERE phone = ?").get(phone) as RsvpRow | undefined;
  return r ? map(r) : null;
}

/** יצירה או עדכון לפי טלפון מנורמל. */
export function upsertRsvp(i: RsvpInput): { rsvp: Rsvp; created: boolean } {
  const now = new Date().toISOString();
  const existing = findByPhone(i.phone);
  if (existing) {
    db()
      .prepare("UPDATE rsvps SET name=?, status=?, guests_count=?, note=?, updated_at=? WHERE id=?")
      .run(i.name, i.status, i.guestsCount, i.note, now, existing.id);
    return { rsvp: getRsvp(existing.id)!, created: false };
  }
  const info = db()
    .prepare(
      "INSERT INTO rsvps (name, phone, status, guests_count, note, created_at, updated_at) VALUES (?,?,?,?,?,?,?)"
    )
    .run(i.name, i.phone, i.status, i.guestsCount, i.note, now, now);
  return { rsvp: getRsvp(Number(info.lastInsertRowid))!, created: true };
}

export function insertRsvp(i: RsvpInput): Rsvp {
  const now = new Date().toISOString();
  const info = db()
    .prepare(
      "INSERT INTO rsvps (name, phone, status, guests_count, note, created_at, updated_at) VALUES (?,?,?,?,?,?,?)"
    )
    .run(i.name, i.phone, i.status, i.guestsCount, i.note, now, now);
  return getRsvp(Number(info.lastInsertRowid))!;
}

export function updateRsvp(id: number, i: RsvpInput): Rsvp | null {
  db()
    .prepare("UPDATE rsvps SET name=?, phone=?, status=?, guests_count=?, note=?, updated_at=? WHERE id=?")
    .run(i.name, i.phone, i.status, i.guestsCount, i.note, new Date().toISOString(), id);
  return getRsvp(id);
}

export function deleteRsvp(id: number): boolean {
  return db().prepare("DELETE FROM rsvps WHERE id = ?").run(id).changes > 0;
}
