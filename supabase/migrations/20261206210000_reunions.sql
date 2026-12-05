-- T123 : réunions et ordre du jour (notes et compte_rendu servent à T129)
create table reunions (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  titre text not null check (length(btrim(titre)) between 1 and 200),
  debut timestamptz not null,
  lieu text check (length(lieu) <= 200),
  notes text,
  compte_rendu jsonb,
  created_by uuid default auth.uid() references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on reunions (asso_id, debut);

create table reunion_points (
  id uuid primary key default gen_random_uuid(),
  reunion_id uuid not null references reunions(id) on delete cascade,
  titre text not null check (length(btrim(titre)) between 1 and 200),
  minutes int check (minutes between 1 and 480),
  created_at timestamptz not null default now()
);
create index on reunion_points (reunion_id, created_at);

alter table reunions enable row level security;
alter table reunion_points enable row level security;

create policy reunions_read on reunions for select using (public.can_read_asso(asso_id));
create policy reunions_write on reunions for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));

create policy reunion_points_read on reunion_points for select
  using (exists (select 1 from reunions r where r.id = reunion_id and public.can_read_asso(r.asso_id)));
create policy reunion_points_write on reunion_points for all
  using (exists (select 1 from reunions r where r.id = reunion_id and public.is_bureau(r.asso_id)))
  with check (exists (select 1 from reunions r where r.id = reunion_id and public.is_bureau(r.asso_id)));
