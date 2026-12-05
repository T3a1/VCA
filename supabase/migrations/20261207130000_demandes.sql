-- T150 : demandes d'une asso à l'admin d'espace. Le bureau dépose, l'admin seul répond.
create table demandes (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  type text not null check (type in ('salle', 'subvention', 'autre')),
  objet text not null check (length(btrim(objet)) between 1 and 500),
  statut text not null default 'en_attente' check (statut in ('en_attente', 'acceptee', 'refusee')),
  reponse text check (length(reponse) <= 500),
  created_at timestamptz not null default now()
);
create index on demandes (asso_id);
alter table demandes enable row level security;
create policy demandes_read on demandes for select
  using (public.is_bureau(asso_id) or public.is_espace_admin(public.asso_espace(asso_id)));
create policy demandes_depot on demandes for insert
  with check (public.is_bureau(asso_id) and statut = 'en_attente' and reponse is null);
create policy demandes_reponse on demandes for update
  using (public.is_espace_admin(public.asso_espace(asso_id)))
  with check (public.is_espace_admin(public.asso_espace(asso_id)));
revoke update on demandes from anon, authenticated;
grant update (statut, reponse) on demandes to authenticated;
