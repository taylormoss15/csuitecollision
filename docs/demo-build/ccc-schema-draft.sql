-- DRAFT: tables and columns the CCC ONE report exports need, on top of
-- db/migrations 0001-0005. Not applied anywhere yet: when we build the
-- importer, this becomes the next numbered migration. See CCC-DATA.md.
-- Money is integer cents. Report dates are shop-local; convert with location.time_zone.

-- ---------------------------------------------------------------- where a row came from
create table import_batch (                    -- one report file, or one API pull
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organization(id),
  location_id uuid references location(id),    -- null = the file covers several shops
  connection_id uuid references connection(id),
  source text not null default 'ccc_one',
  report_type text not null,                   -- supplements, labor_by_tech, production_schedule...
  period_start date,
  period_end date,
  as_of timestamptz not null,                  -- when the report was run, not when we loaded it
  file_sha256 text not null,                   -- same file twice = no double counting
  file_ref text,                               -- private bucket key; the original is kept there
  parser_version int not null,
  rows_read int,
  rows_unplaced int,                           -- rows we could not tie to a shop
  control_totals jsonb not null default '{}',  -- the report's own grand totals next to ours
  status text not null default 'loaded' check (status in ('loaded','rejected','superseded')),
  created_at timestamptz not null default now(),
  unique (org_id, report_type, file_sha256)
);

create table import_unplaced (                 -- held out of every score until someone places it
  id bigint generated always as identity primary key,
  batch_id uuid not null references import_batch(id) on delete cascade,
  source_row int not null,
  ro_number text,
  reason text not null                         -- no_location, ambiguous_ro_number, test_record, bad_date
);

-- ---------------------------------------------------------------- the shop's words -> our words
create table location_alias (
  org_id uuid not null references organization(id),
  source text not null,
  source_name text not null,
  location_id uuid not null references location(id),
  primary key (org_id, source, source_name)
);

create table source_person (                   -- an estimator or tech named in CCC; may never sign in
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organization(id),
  source text not null,
  source_name text not null,
  home_location_id uuid references location(id),
  person_id uuid references person(id),        -- set when they join the app
  is_placeholder boolean not null default false, -- "House Tech", "*Estimate Needed"
  unique (org_id, source, source_name)
);

create table insurer (
  id uuid primary key default gen_random_uuid(),
  name text not null unique                    -- the parent brand
);
create table insurer_alias (
  source_name text primary key,                -- the company name exactly as CCC spells it
  insurer_id uuid references insurer(id),
  payer_kind text not null default 'insurer' check (payer_kind in ('insurer','self_pay','dealer','warranty','fleet','unknown'))
);

create table phase_map (                       -- each group names its own repair phases
  org_id uuid not null references organization(id),
  source_phase text not null,
  stage text not null check (stage in ('scheduled','check_in','teardown','blueprint','approval','parts','body','paint','mechanical',
    'reassembly','sublet','detail','qc','pickup','total_loss','other')),
  is_waiting boolean not null default false,   -- car is parked, nobody is working on it
  primary key (org_id, source_phase)
);

-- Customer details live apart from the numbers, so dashboards never need them
-- and one shop's customers can be erased without touching its history.
create table customer (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organization(id),
  name text,
  phone text,
  erased_at timestamptz
);

-- ---------------------------------------------------------------- repair orders
alter table repair_order drop constraint repair_order_pay_type_check;
alter table repair_order add constraint repair_order_pay_type_check
  check (pay_type in ('insurer','customer','warranty','internal','fleet','other'));
alter table repair_order
  add column location_basis text not null default 'reported'
    check (location_basis in ('reported','matched','estimator')), -- how we know which shop it is
  add column customer_id uuid references customer(id),
  add column estimator_id uuid references source_person(id),
  add column claim_number text,
  add column scheduled_out_at timestamptz,     -- CCC's current target; first_promise_date stays ours
  add column production_start_at timestamptz,  -- first body, paint, frame or mechanical phase
  add column closed_on date,
  add column cancelled_at timestamptz,
  add column labor_hours numeric(8,2),
  add column cost_cents bigint,                -- job cost as CCC sees it
  add column gross_profit_cents bigint,
  add column current_phase text,
  add column last_batch_id uuid references import_batch(id);

create table ro_snapshot (                     -- the production schedule, kept every day
  repair_order_id uuid not null references repair_order(id),
  as_of date not null,
  current_phase text,
  scheduled_out_at timestamptz,
  days_in_shop int,
  parts_received_pct numeric(6,4),
  labor_assigned_pct numeric(7,4),
  labor_hours numeric(8,2),
  sales_cents bigint,
  primary key (repair_order_id, as_of)
);

create table repair_phase (
  id bigint generated always as identity primary key,
  repair_order_id uuid not null references repair_order(id),
  source_phase text not null,
  labor_hours numeric(8,2),
  target_start_at timestamptz,
  actual_start_at timestamptz,
  target_end_at timestamptz,
  actual_end_at timestamptz,
  target_hours numeric(9,2),
  actual_hours numeric(9,2),                   -- shop hours in the phase, not technician hours
  modified_at timestamptz,
  batch_id uuid references import_batch(id)
);
create index on repair_phase (repair_order_id);

-- ---------------------------------------------------------------- estimates
alter table estimate
  add column estimator_ref uuid references source_person(id),
  add column pay_type text,
  add column insurer text,
  add column amount_cents bigint,
  add column converted_at timestamptz,
  add column cancelled_at timestamptz,
  add column workfile_status text;
alter table estimate_version alter column committed_at drop not null; -- the export has no version dates
alter table estimate_version
  add column kind text not null default 'supplement' check (kind in ('original','supplement','total_loss')),
  add column source_locked boolean,            -- CCC "Lock Status": version committed, NOT our blueprint lock
  add column total_cents bigint,
  add column change_cents bigint;

-- ---------------------------------------------------------------- labor
create table labor_assignment (                -- one tech, one labor type, one RO
  id bigint generated always as identity primary key,
  repair_order_id uuid not null references repair_order(id),
  source_person_id uuid not null references source_person(id),
  labor_type text not null,
  pay_rate_cents int,
  sales_rate_cents int,
  sales_hours numeric(8,2),
  assigned_hours numeric(8,2),
  flagged_hours numeric(8,2),
  clocked_hours numeric(8,2),
  paid_hours numeric(8,2),
  gross_profit_cents bigint,
  batch_id uuid references import_batch(id),
  unique (repair_order_id, source_person_id, labor_type)
);
alter table time_entry
  add column source_person_id uuid references source_person(id),
  add column labor_type text,
  add column batch_id uuid references import_batch(id);
create table time_entry_revision (             -- hours changed after the fact: a trust signal
  id bigint generated always as identity primary key,
  time_entry_id bigint not null references time_entry(id),
  revised_at timestamptz not null,
  revised_by text,
  kind text not null,
  from_hours numeric(8,2),
  to_hours numeric(8,2)
);

-- ---------------------------------------------------------------- parts
alter table part_order
  add column line_no int,
  add column description text,
  add column part_type text,
  add column vendor text,
  add column po_number text,
  add column qty numeric(10,2),
  add column ordered_qty numeric(10,2),
  add column backorder_qty numeric(10,2),
  add column received_qty numeric(10,2),
  add column returned_qty numeric(10,2),
  add column required_by date,
  add column expected_on date,
  add column invoiced_on date,                 -- cost is only real once this is set
  add column credited_on date,
  add column batch_id uuid references import_batch(id);
alter table part_return                        -- the credit memo report; replaces vendor_credit for CCC
  add column repair_order_id uuid references repair_order(id),
  add column vendor text,
  add column part_number text,
  add column part_type text,
  add column qty numeric(10,2),
  add column invoice_number text,
  add column picked_up_on date,
  add column credit_number text,
  add column credited_on date,                 -- null = still owed to the shop
  add column batch_id uuid references import_batch(id);

-- ---------------------------------------------------------------- money
create table sales_posting (                   -- sales journal; corrections post as new rows
  id bigint generated always as identity primary key,
  repair_order_id uuid not null references repair_order(id),
  posted_on date not null,
  parts_cents bigint, labor_cents bigint, material_cents bigint, other_cents bigint,
  adjustment_cents bigint, subtotal_cents bigint, tax_cents bigint, total_cents bigint,
  batch_id uuid references import_batch(id)
);
create index on sales_posting (repair_order_id);
create table payment (
  id bigint generated always as identity primary key,
  repair_order_id uuid not null references repair_order(id),
  source_id text not null,                     -- CCC Payment ID
  received_on date not null,
  kind text not null check (kind in ('payment','write_off','refund','overpayment','transfer','fee','chargeback')),
  method text,
  from_insurer boolean,
  amount_cents bigint not null,
  voided_on date,
  batch_id uuid references import_batch(id)
);
create index on payment (repair_order_id);
create table ar_snapshot (                     -- receivables on the day the report was run
  repair_order_id uuid not null references repair_order(id),
  as_of date not null,
  due_cents bigint not null, received_cents bigint not null,
  adjusted_cents bigint not null, balance_cents bigint not null,
  primary key (repair_order_id, as_of)
);

-- ---------------------------------------------------------------- scans and contact
create table scan_event (
  id bigint generated always as identity primary key,
  repair_order_id uuid not null references repair_order(id),
  scanned_at timestamptz not null,
  provider text not null,
  kind text not null check (kind in ('scan','calibration','adas_report')),
  phase text not null check (phase in ('pre','post','unknown')),
  batch_id uuid references import_batch(id)
);
create index on scan_event (repair_order_id);
create table ro_note (
  id bigint generated always as identity primary key,
  repair_order_id uuid references repair_order(id),
  note_type text not null,
  at timestamptz,                              -- the export leaves this out; the API should not
  author text,
  first_seen date not null,
  batch_id uuid references import_batch(id)
);
create index on ro_note (repair_order_id);
