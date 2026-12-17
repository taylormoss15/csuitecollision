-- Shop events shown on the weekly chart (hail, lost DRP, new dealer partner).
-- Kinds are listed in lib/events.ts; kept as text so the list can grow without a migration.
create table location_event (
  id bigint generated always as identity primary key,
  location_id uuid not null references location(id),
  occurred_on date not null,
  kind text not null,
  note text,
  created_by uuid references person(id),
  created_at timestamptz not null default now(),
  removed_at timestamptz
);

create index on location_event (location_id, occurred_on);
