-- Pilot pricing (Taylor, Dec 17): pilot shops get 2-3 free months, then the
-- pilot price. Kept on the subscription row so staff can set it per shop.
alter table subscription add column pilot boolean not null default false;
alter table subscription add column free_months int not null default 3 check (free_months between 1 and 12);
-- Every shop signed up so far is a pilot shop.
update subscription set pilot = true;
