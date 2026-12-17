-- Dashboard and role views (Dec 2026).
--   membership.grants : extra access the owner switched on for one person, on top of
--                       what their role gives (see lib/access.ts for the ids).
--   plan_item.done_*  : who ticked a step off, and when (target steps, data fixes, help asks).
alter table membership add column grants text[] not null default '{}';
alter table plan_item add column done_at timestamptz;
alter table plan_item add column done_by uuid references person(id);
create index on plan_item (location_id, ref_id);
create index on membership (org_id);
