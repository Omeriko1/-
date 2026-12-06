export type RsvpStatus = "yes" | "maybe" | "no";

export const STATUS_LABEL: Record<RsvpStatus, string> = {
  yes: "מגיע/ה",
  maybe: "אולי",
  no: "לא מגיע/ה",
};

export interface Rsvp {
  id: number;
  name: string;
  phone: string;
  status: RsvpStatus;
  guestsCount: number;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface EventInfo {
  eventType: string;
  title: string;
  eventDate: string; // YYYY-MM-DD או ריק
  eventTime: string; // HH:MM או ריק
  location: string;
  mapUrl: string;
  imageUrl: string;
}

export const EVENT_TYPE_PRESETS = [
  "חתונה",
  "ברית / בריתה",
  "בר / בת מצווה",
  "יום הולדת",
  "אירוע חברה",
  "אירוע מיוחד",
];
