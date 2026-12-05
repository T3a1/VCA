-- T118 : mandats (qui a tenu quel poste, quand) et date de la prochaine élection.
create table mandats (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  poste text not null,
  personne text not null,
  debut date not null,
  fin date check (fin >= debut)
);
create table elections (
  asso_id uuid primary key references assos(id) on delete cascade,
  prevue_le date not null
);
alter table mandats enable row level security;
alter table elections enable row level security;
create policy mandats_read on mandats for select using (public.can_read_asso(asso_id));
create policy mandats_write on mandats for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));
create policy elections_read on elections for select using (public.can_read_asso(asso_id));
create policy elections_write on elections for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));
