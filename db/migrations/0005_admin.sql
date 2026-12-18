-- Admin console (Dec 2026): staff-only pages at /admin for tuning scoring and
-- action-item rules, reviewing recommendations and chasing bad shop data.
--
--   staff_member        : who can open /admin (STAFF_EMAILS env also lets people in, for the first admin)
--   admin_draft         : the unpublished draft of the scoring config or the action-item rules
--   action_rules_version: published action-item rules, versioned like scoring_config
--   rec_review          : a staff decision on one shop's suggested action ("looks right" / "hide for this shop")
--   setup_expert        : who we hand a data problem to, their price and preset message
--   metric_range        : normal range per metric; values outside it are flagged instead of trusted
--   data_health_issue   : gains a kind, a status workflow and "hold out of score"

create table staff_member (
  person_id uuid primary key references person(id),
  role text not null default 'admin' check (role in ('admin','reviewer')),
  added_by uuid references person(id),
  added_at timestamptz not null default now()
);

alter table scoring_config add column published_by uuid references person(id);

create table admin_draft (
  kind text primary key check (kind in ('scoring','rules')),
  data jsonb not null,
  updated_by uuid references person(id),
  updated_at timestamptz not null default now()
);

create table action_rules_version (
  version int primary key,
  data jsonb not null,                        -- { settings: {jump,max,minUsd,bigPct}, rules: [...] }
  published_by uuid references person(id),
  published_at timestamptz not null default now(),
  note text
);

create table rec_review (
  location_id uuid not null references location(id),
  metric_id text not null,                    -- rules are keyed by metric (one rule per metric)
  decision text not null check (decision in ('ok','hide')),
  note text,
  decided_by uuid references person(id),
  decided_at timestamptz not null default now(),
  primary key (location_id, metric_id)
);

create table setup_expert (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text not null default '',           -- blank = our own team
  email text,                                 -- copied on offers when set
  covers text not null default '',
  call_length text not null default '',
  price text not null default '',
  template text not null,                     -- fill-ins: {shop} {problem} {cause} {note} {price} {call} {expert} {company}
  handles text[] not null default '{}',       -- issue types, area ids, or 'stale' / 'thin': makes them the usual pick
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table metric_range (
  metric_id text primary key,
  lo numeric,
  hi numeric,
  updated_by uuid references person(id),
  updated_at timestamptz not null default now()
);

alter table data_health_issue add column kind text not null default 'setup'
  check (kind in ('setup','range','jump','stale','thin'));
alter table data_health_issue add column metric_id text;
alter table data_health_issue add column status text not null default 'open'
  check (status in ('open','sent','expert','fixed','dismissed'));
alter table data_health_issue add column held_out boolean not null default false;
alter table data_health_issue add column found_value numeric;
alter table data_health_issue add column expert_id uuid references setup_expert(id);
alter table data_health_issue add column updated_at timestamptz;
-- Issues the shop already resolved in the wizard count as fixed.
update data_health_issue set status = 'fixed' where resolved_at is not null;
create index on data_health_issue (status);

-- Starting experts. Names from Taylor (Dec 17); emails, prices and who-handles-what are placeholders to edit in /admin/data.
insert into setup_expert (name, company, covers, call_length, price, template, handles, sort) values
  ('Tracy', 'Collision Advice', 'Estimating and production: blueprinting, supplements, repair start, touch time', '45-minute', '$450 one-time',
   E'Hi {shop} team,\n\n{note}This is {expert} with {company}. C Suite flagged something in your numbers: {problem} That usually means {cause}\n\nI help shops fix exactly this. It''s one {call} call and I''ll do the setup with you. The setup is {price}.\n\nReply with a couple of times that work, or book here: [booking link]\n\n{expert}, {company}',
   '{estimating,operations,repair_start_missing,blueprint_not_marked,techs_not_clocked}', 1),
  ('Maria', 'Collision Advice', 'Financial: chart of accounts, accrual reports, owner expenses', '1-hour', '$650 one-time',
   E'Hi {shop} team,\n\n{note}This is {expert} with {company}. C Suite flagged something in your numbers: {problem} That usually means {cause}\n\nI help shops fix exactly this. It''s one {call} call and I''ll do the setup with you. The setup is {price}.\n\nReply with a couple of times that work, or book here: [booking link]\n\n{expert}, {company}',
   '{financial,costs_not_split,owner_expenses_mixed,cash_basis_books}', 2),
  ('C Suite setup team', '', 'Connections: QuickBooks, phones, management system', '20-minute', 'Included in your C-Suite plan',
   E'Hi {shop} team,\n\n{note}This is the C Suite setup team. We noticed something in your numbers: {problem} That usually means {cause}\n\nWe can fix it with you on one {call} call. {price}.\n\nReply with a couple of times that work, or book here: [booking link]\n\nThe C Suite team',
   '{stale,thin,capture,marketing,customer}', 3);

-- Starting normal ranges (editable in /admin/data).
insert into metric_range (metric_id, lo, hi) values
  ('parts_gp_pct', 15, 45),
  ('total_gp_pct', 25, 60),
  ('net_profit_pct', -20, 35),
  ('dso_days', 3, 90),
  ('touch_time', 1, 6),
  ('key_to_key_days', 3, 30),
  ('hours_per_tech_day', 3, 14),
  ('leakage_capture_pct', 30, 100),
  ('supplement_ratio_pct', 0, 40),
  ('google_rating', 1, 5);
