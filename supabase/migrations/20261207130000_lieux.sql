-- T162 : salles et lieux partagés d'un espace, réservations sans chevauchement
create extension if not exists btree_gist;

create table lieux (
  id uuid primary key default gen_random_uuid(),
  espace_id uuid not null references espaces(id) on delete cascade,
  nom text not null check (length(btrim(nom)) between 1 and 100),
  capacite int check (capacite > 0),
  unique (espace_id, nom)
);

create table reservations (
  id uuid primary key default gen_random_uuid(),
  lieu_id uuid not null references lieux(id) on delete cascade,
  asso_id uuid not null references assos(id) on delete cascade,
  motif text not null check (length(btrim(motif)) between 1 and 200),
  debut timestamptz not null,
  fin timestamptz not null check (fin > debut),
  created_by uuid default auth.uid() references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  -- Garde-fou contre deux demandes simultanées sur le même créneau.
  exclude using gist (lieu_id with =, tstzrange(debut, fin) with &&)
);
create index on reservations (asso_id);

alter table lieux enable row level security;
alter table reservations enable row level security;

create policy lieux_read on lieux for select using (public.in_espace(espace_id));
create policy lieux_write on lieux for all
  using (public.is_espace_admin(espace_id)
    or exists (select 1 from membres m where m.user_id = auth.uid() and m.espace_id = lieux.espace_id and m.role = 'bureau'))
  with check (public.is_espace_admin(espace_id)
    or exists (select 1 from membres m where m.user_id = auth.uid() and m.espace_id = lieux.espace_id and m.role = 'bureau'));

create policy reservations_read on reservations for select
  using (exists (select 1 from lieux l where l.id = lieu_id and public.in_espace(l.espace_id)));
create policy reservations_write on reservations for all
  using (public.is_bureau(asso_id) or public.is_espace_admin(public.asso_espace(asso_id)))
  with check ((public.is_bureau(asso_id) or public.is_espace_admin(public.asso_espace(asso_id)))
    and exists (select 1 from lieux l where l.id = lieu_id and l.espace_id = public.asso_espace(asso_id)));
