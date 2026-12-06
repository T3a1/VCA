-- T249 : présence à une réunion en visio, enregistrée à la première entrée dans la salle.
create table reunion_presences (
  reunion_id uuid not null references reunions(id) on delete cascade,
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  rejoint_le timestamptz not null default now(),
  primary key (reunion_id, user_id)
);

alter table reunion_presences enable row level security;
create policy reunion_presences_read on reunion_presences for select
  using (exists (select 1 from reunions r where r.id = reunion_id and public.can_read_asso(r.asso_id)));
-- On n'enregistre que sa propre présence, dans une réunion que l'on peut lire.
create policy reunion_presences_insert on reunion_presences for insert
  with check (user_id = auth.uid() and exists (select 1 from reunions r where r.id = reunion_id and public.can_read_asso(r.asso_id)));
create policy reunion_presences_delete on reunion_presences for delete
  using (exists (select 1 from reunions r where r.id = reunion_id and public.is_bureau(r.asso_id)));
