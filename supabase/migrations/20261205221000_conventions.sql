-- T103 : conventions d'un partenaire (contreparties, échéance, relance).
create table conventions (
  id uuid primary key default gen_random_uuid(),
  partenaire_id uuid not null,
  asso_id uuid not null,
  titre text not null,
  contreparties text,
  echeance date not null,
  relance_le date,
  honoree boolean not null default false,
  foreign key (partenaire_id, asso_id) references partenaires (id, asso_id) on delete cascade
);
alter table conventions enable row level security;
create policy conventions_read on conventions for select using (public.my_role(asso_id) in ('bureau', 'ancien'));
create policy conventions_write on conventions for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));
