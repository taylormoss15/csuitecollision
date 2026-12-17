-- Onboarding wizard and sign-in (Dec 2026).
-- Adds what the real wizard needs on top of the draft schema:
--   session / auth_token : passwordless sign-in (magic links), tokens stored only as SHA-256 hashes
--   onboarding           : where each organization is in the wizard, so they pick up where they left off
--   location.meta        : small per-location facts collected at onboarding (MSO spreadsheet columns)

create table auth_token (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references person(id),
  purpose text not null check (purpose in ('login','invite','connect')),
  token_hash text not null unique,
  invite_id uuid references invite(id),
  connection_category text,                   -- purpose 'connect': which card the link opens
  location_id uuid references location(id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);

create table session (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references person(id),
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);

create table onboarding (
  org_id uuid primary key references organization(id),
  location_id uuid references location(id),   -- the location being onboarded in this session
  step text not null default 'business',
  data jsonb not null default '{}',           -- wizard-only choices not yet saved elsewhere (picked targets, etc.)
  started_by uuid references person(id),
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

alter table location add column meta jsonb not null default '{}';
alter table subscription add column plan_price_cents bigint;
alter table subscription add column canceled_at timestamptz;

create index on invite (email);
create index on connection (location_id);
create index on self_rating (location_id, metric_id, created_at);
create index on data_health_issue (location_id);

create table schema_migrations (
  name text primary key,
  applied_at timestamptz not null default now()
);
