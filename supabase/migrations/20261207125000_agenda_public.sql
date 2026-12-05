-- T153 : événements rendus publics par le bureau (la présence d'une ligne vaut publication)
create table evenement_publics (
  evenement_id uuid primary key references evenements(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table evenement_publics enable row level security;

create policy evenement_publics_read on evenement_publics for select
  using (exists (select 1 from evenements e where e.id = evenement_id and public.can_read_asso(e.asso_id)));
create policy evenement_publics_write on evenement_publics for all
  using (exists (select 1 from evenements e where e.id = evenement_id and public.is_bureau(e.asso_id)))
  with check (exists (select 1 from evenements e where e.id = evenement_id and public.is_bureau(e.asso_id)));
