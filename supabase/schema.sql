-- הרצה חד-פעמית ב-Supabase (SQL Editor) או דרך migration
create table if not exists public.event (
  id int primary key check (id = 1),
  event_type text not null,
  title text not null,
  event_date text not null default '',
  event_time text not null default '',
  location text not null default '',
  map_url text not null default '',
  image_url text not null default ''
);

create table if not exists public.rsvps (
  id bigint generated always as identity primary key,
  name text not null,
  phone text not null unique,
  status text not null check (status in ('yes','maybe','no')),
  guests_count int not null default 0,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.event (id, event_type, title) values (1, 'אירוע מיוחד', 'נשמח לראותכם!')
on conflict (id) do nothing;

-- RLS מופעל ללא policies: רק ה-service key של השרת ניגש לנתונים
alter table public.event enable row level security;
alter table public.rsvps enable row level security;

-- bucket ציבורי לתמונות ההזמנה
insert into storage.buckets (id, name, public) values ('invitations', 'invitations', true)
on conflict (id) do nothing;
