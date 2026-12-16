-- Copied from docs/demo-build/schema.sql (minus "create extension pgcrypto": gen_random_uuid() is built into Postgres 13+).
-- C Suite Collision: draft Postgres schema (v0.1, Dec 2026).
-- See DATA-MODEL.md for the rules behind it. Money is integer cents;
-- timestamps are timestamptz (UTC); local dates use the location's time zone.


-- ---------------------------------------------------------------- who and where
create table organization (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('shop','mso','partner')),
  name text not null,
  benchmark_consent boolean not null default false,
  billing_customer_id text,
  created_at timestamptz not null default now()
);

create table location (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organization(id),
  name text not null,
  address jsonb,
  time_zone text not null default 'America/Denver',
  email_domain text,
  created_at timestamptz not null default now()
);

create table person (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text not null unique,
  phone text,
  created_at timestamptz not null default now()
);

create table membership (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references person(id),
  org_id uuid not null references organization(id),
  location_id uuid references location(id), -- null = org-wide (owner, regional)
  role text not null check (role in ('owner','manager','estimator','parts','front_desk','painter','tech','bookkeeper','regional','partner_viewer')),
  created_at timestamptz not null default now(),
  ended_at timestamptz
);

create table partner_grant (
  id uuid primary key default gen_random_uuid(),
  partner_org_id uuid not null references organization(id),
  shop_org_id uuid not null references organization(id),
  location_id uuid references location(id),
  scope text not null check (scope in ('scores','full')),
  granted_by uuid not null references person(id),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);

create table invite (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organization(id),
  location_id uuid references location(id),
  email text not null,
  name text,
  role text not null,
  token_hash text not null,
  sent_at timestamptz,
  accepted_at timestamptz
);

create table display (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references location(id),
  token_hash text not null,
  created_by uuid references person(id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

-- ---------------------------------------------------------------- connections
create table connection (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organization(id),
  location_id uuid references location(id), -- null = group-level (e.g. CCC enterprise)
  category text not null,                     -- estimating, management, finance, hr, parts, phones, texting, scans, training
  provider text not null,                     -- ids from lib/onboarding/providers.ts
  method text not null check (method in ('oauth','approve','file','ours','manual')),
  status text not null check (status in ('connected','waiting','needs_reconnect','uploaded','manual','off')),
  secret_ref text,                            -- points at connection_secret; never store tokens here
  connected_by uuid references person(id),
  last_sync_at timestamptz,
  next_sync_at timestamptz,                   -- scheduler picks rows that are due (ARCHITECTURE.md)
  sync_every interval not null default '1 hour', -- free hourly, paid 15 min, dormant daily
  created_at timestamptz not null default now()
);
create index connection_due_idx on connection (next_sync_at) where status = 'connected';

-- Encrypted OAuth tokens. Ciphertext only (AES-GCM, key is a Worker secret).
-- Refresh under SELECT ... FOR UPDATE and save the rotated refresh token in the same transaction.
create table connection_secret (
  connection_id uuid primary key references connection(id),
  key_version int not null,
  refresh_token_enc bytea not null,
  access_token_enc bytea,
  access_expires_at timestamptz,
  refresh_expires_at timestamptz,             -- vendor's max lifetime, if it reports one
  rotated_at timestamptz not null default now()
);

create table sync_run (
  id bigint generated always as identity primary key,
  connection_id uuid not null references connection(id),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  records_read int,
  watermark text,
  error text
);

create table connection_event (
  id bigint generated always as identity primary key,
  connection_id uuid not null references connection(id),
  at timestamptz not null default now(),
  from_status text,
  to_status text not null,
  reason text
);

-- ---------------------------------------------------------------- raw data
create table vehicle (
  id uuid primary key default gen_random_uuid(),
  vin text,
  year int, make text, model text, trim text,
  adas jsonb -- decoded ADAS equipment
);

create table repair_order (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references location(id),
  source text not null,
  source_id text not null,
  vehicle_id uuid references vehicle(id),
  pay_type text check (pay_type in ('insurer','customer','warranty','internal')),
  insurer text,
  vehicle_in_at timestamptz,
  repair_start_at timestamptz,
  repair_complete_at timestamptz,
  delivered_at timestamptz,
  promise_date date,
  first_promise_date date,                    -- set once by us, never overwritten
  total_cents bigint,
  status text,
  is_total_loss boolean default false,
  updated_at timestamptz not null default now(),
  unique (location_id, source, source_id)
);

create table repair_order_event (             -- our snapshots of every change
  id bigint generated always as identity primary key,
  repair_order_id uuid not null references repair_order(id),
  field text not null,                        -- status, stage, promise_date, repair_start_at, tech
  old_value text,
  new_value text,
  observed_at timestamptz not null default now()
);

create table estimate (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references location(id),
  repair_order_id uuid references repair_order(id), -- null = unsold estimate
  source text not null,
  source_id text not null,
  estimator_id uuid references person(id),
  written_at timestamptz,
  unique (location_id, source, source_id)
);

create table estimate_version (
  id uuid primary key default gen_random_uuid(),
  estimate_id uuid not null references estimate(id),
  version_no int not null,                    -- 0 = original, 1.. = supplements
  committed_at timestamptz not null,
  is_blueprint_lock boolean not null default false,
  totals jsonb not null,                      -- cents by category: parts, body_labor, paint_labor, pm, sublet...
  unique (estimate_id, version_no)
);

create table estimate_line (
  id bigint generated always as identity primary key,
  estimate_version_id uuid not null references estimate_version(id),
  line_no int,
  operation text,
  description text,
  part_number text,
  part_type text,
  labor_type text,
  labor_hours numeric(6,2),
  amount_cents bigint
);

create table audit_rule (
  id text not null,
  version int not null,
  description text,
  primary key (id, version)
);

create table audit_finding (
  id bigint generated always as identity primary key,
  estimate_version_id uuid not null references estimate_version(id),
  rule_id text not null,
  rule_version int not null,
  kind text not null check (kind in ('missed_operation','required_calibration','required_scan')),
  value_cents bigint,
  status text not null check (status in ('flagged','added','dismissed')),
  dismiss_reason text,
  foreign key (rule_id, rule_version) references audit_rule(id, version)
);

create table part_order (
  id bigint generated always as identity primary key,
  repair_order_id uuid references repair_order(id),
  source text, source_id text,
  ordered_at timestamptz, part_number text, cost_cents bigint, sale_cents bigint,
  after_blueprint boolean
);
create table part_return (
  id bigint generated always as identity primary key,
  part_order_id bigint references part_order(id),
  returned_at timestamptz, reason text, amount_cents bigint
);
create table vendor_credit (
  id bigint generated always as identity primary key,
  location_id uuid not null references location(id),
  vendor text, source_id text, amount_cents bigint,
  issued_at date, collected_at date
);

create table time_entry (
  id bigint generated always as identity primary key,
  location_id uuid not null references location(id),
  person_id uuid references person(id),
  repair_order_id uuid references repair_order(id),
  clock_in timestamptz, clock_out timestamptz, flagged_hours numeric(6,2)
);

create table account_map (                    -- shop chart of accounts -> our profit centers
  location_id uuid not null references location(id),
  source_account_id text not null,
  profit_center text not null,                -- parts, body_labor, paint_labor, frame_labor, mech_labor, pm, sublet, overhead, owner_addback
  kind text not null check (kind in ('sales','cost','expense')),
  primary key (location_id, source_account_id)
);

create table ledger_entry (
  id bigint generated always as identity primary key,
  location_id uuid not null references location(id),
  source_txn_id text not null,
  source_account_id text not null,
  posted_on date not null,
  amount_cents bigint not null,
  memo text
);

create table payroll_entry (
  id bigint generated always as identity primary key,
  location_id uuid not null references location(id),
  person_id uuid references person(id),
  period_start date, period_end date,
  gross_cents bigint, taxes_benefits_cents bigint,
  is_direct_labor boolean
);

create table call (
  id bigint generated always as identity primary key,
  location_id uuid not null references location(id),
  source text, source_id text,
  at timestamptz, direction text, answered_live boolean, duration_s int,
  classification text,                        -- status_call, new_lead, vendor, other
  repair_order_id uuid references repair_order(id)
);
create table message (
  id bigint generated always as identity primary key,
  location_id uuid not null references location(id),
  source text, source_id text,
  at timestamptz, direction text, purpose text,  -- status_update, followup, lead_reply, review_request
  repair_order_id uuid references repair_order(id)
);
create table review (
  id bigint generated always as identity primary key,
  location_id uuid not null references location(id),
  source_id text, rating numeric(2,1), posted_at timestamptz, replied_at timestamptz
);
create table survey_response (
  id bigint generated always as identity primary key,
  repair_order_id uuid references repair_order(id),
  score int check (score between 0 and 10), responded_at timestamptz
);
create table quality_log (
  id bigint generated always as identity primary key,
  repair_order_id uuid not null references repair_order(id),
  kind text not null check (kind in ('comeback','rework')),
  hours numeric(6,2), reason text, logged_by uuid references person(id),
  logged_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- scoring (derived, versioned)
create table scoring_config (
  version int primary key,
  config jsonb not null,                      -- serialized lib/scoring/config.ts
  effective_from timestamptz not null,
  note text
);

create table metric_value (
  location_id uuid not null references location(id),
  metric_id text not null,
  window_kind text not null,                  -- rolling30, rolling90, closed3mo
  window_end date not null,
  value numeric,
  sample_size int,
  quality text not null check (quality in ('ok','low_data','frozen','setup_problem','no_source')),
  computed_at timestamptz not null default now(),
  primary key (location_id, metric_id, window_kind, window_end)
);

create table score_snapshot (
  id bigint generated always as identity primary key,
  location_id uuid not null references location(id),
  as_of date not null,
  config_version int not null references scoring_config(version),
  overall numeric(5,1),
  level text,
  coverage numeric(4,3),
  provisional boolean,
  gates_applied text[],
  areas jsonb not null,                       -- area id -> score, level, coverage
  metrics jsonb not null,                     -- metric id -> value, score, level
  unique (location_id, as_of, config_version)
);

create table earned_level (
  id bigint generated always as identity primary key,
  location_id uuid not null references location(id),
  area text,                                  -- null = overall
  checked_on date not null,
  level text not null,
  status text not null check (status in ('steady','at_risk','promoted','demoted','gated'))
);

create table self_rating (
  id bigint generated always as identity primary key,
  location_id uuid not null references location(id),
  person_id uuid not null references person(id),
  metric_id text not null,
  guessed_level text,                         -- null = not sure
  guessed_range text,                         -- as shown, e.g. '3.5–4 hrs'
  config_version int not null references scoring_config(version),
  created_at timestamptz not null default now()
);

create table leak_estimate (
  id bigint generated always as identity primary key,
  location_id uuid not null references location(id),
  as_of date not null,
  leak_type text not null,
  monthly_cents bigint not null,
  model_version int not null,
  inputs jsonb
);

create table data_health_issue (
  id bigint generated always as identity primary key,
  location_id uuid not null references location(id),
  issue_type text not null,                   -- costs_not_split, owner_expenses_mixed, repair_start_missing, techs_not_clocked...
  evidence text,
  blocks text[],                              -- metric ids
  resolution text check (resolution in ('self','help')),
  opened_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- ---------------------------------------------------------------- plans and accountability
create table target (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references location(id),
  metric_id text not null,
  from_value numeric, to_value numeric,
  due_on date not null,
  owner_person_id uuid references person(id),
  owner_role text,
  monthly_value_cents bigint,
  status text not null default 'active' check (status in ('active','hit','missed','dropped')),
  created_at timestamptz not null default now()
);

create table plan_item (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references location(id),
  kind text not null check (kind in ('target','fix_data','get_help','train','process')),
  text text not null,
  due_day int check (due_day in (30,60,90)),
  owner_person_id uuid references person(id),
  ref_id text,                                -- target id, data_health_issue id...
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create table lesson (
  id text primary key,
  provider text not null,                     -- csuite, collision_advice, icar
  title text not null,
  metric_ids text[]
);

create table lesson_assignment (
  id bigint generated always as identity primary key,
  lesson_id text not null references lesson(id),
  person_id uuid not null references person(id),
  location_id uuid not null references location(id),
  metric_id text,
  assigned_at timestamptz not null default now(),
  opened_at timestamptz, completed_at timestamptz,
  verify_by date, verified_at timestamptz, escalated_at timestamptz
);

create table production_target (
  location_id uuid not null references location(id),
  month date not null,                        -- first day of month
  sales_target_cents bigint not null,
  cars_target int,
  work_days date[],
  primary key (location_id, month)
);

create table win (
  id bigint generated always as identity primary key,
  location_id uuid not null references location(id),
  person_id uuid references person(id),
  text text not null,
  source_event_id bigint,
  approved boolean not null default true,
  at timestamptz not null default now()
);

-- ---------------------------------------------------------------- money and messages
create table subscription (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organization(id),
  plan text not null check (plan in ('scorecard_free','csuite','mso')),
  locations int not null default 1,
  status text not null check (status in ('free','trialing','active','past_due','canceled')),
  trial_ends_at timestamptz,
  reminder_sent_at timestamptz,
  provider_customer_id text,
  provider_subscription_id text,
  created_at timestamptz not null default now()
);

create table activity_event (                 -- append-only
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  org_id uuid references organization(id),
  location_id uuid references location(id),
  person_id uuid references person(id),
  channel text not null check (channel in ('email','sms','web','tv','system')),
  kind text not null,                         -- invite_sent, magic_link_sent, login, morning_email_sent, lesson_assigned, level_changed, connection_broken, trial_started, bill_reminder_sent...
  ref text,
  meta jsonb,
  provider_message_id text
);
create index on activity_event (location_id, at);
create index on repair_order (location_id, delivered_at);
create index on repair_order_event (repair_order_id, observed_at);
