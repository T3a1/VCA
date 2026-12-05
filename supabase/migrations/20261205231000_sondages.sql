-- T166 : sondages internes (dont choix de date). Un vote par personne, modifiable.
create table sondages (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  question text not null,
  options text[] not null check (cardinality(options) between 2 and 10),
  created_at timestamptz not null default now()
);
create table votes (
  sondage_id uuid not null references sondages(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  choix int not null check (choix >= 0),
  primary key (sondage_id, user_id)
);
alter table sondages enable row level security;
alter table votes enable row level security;
create policy sondages_read on sondages for select using (public.my_role(asso_id) is not null);
create policy sondages_write on sondages for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));
create policy votes_read on votes for select using (exists (select 1 from sondages s where s.id = sondage_id));
create policy votes_soi on votes for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from sondages s where s.id = sondage_id and choix < cardinality(s.options)));
