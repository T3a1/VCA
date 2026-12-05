-- T144 : offres et demandes d'entraide, visibles dans l'espace. Écriture : bureau de l'asso auteur.
create table entraides (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  type text not null check (type in ('offre', 'demande')),
  titre text not null check (length(btrim(titre)) between 1 and 200),
  contact text not null check (length(btrim(contact)) between 1 and 200),
  created_at timestamptz not null default now()
);
create index on entraides (asso_id);
alter table entraides enable row level security;
create policy entraides_read on entraides for select using (public.in_espace(public.asso_espace(asso_id)));
create policy entraides_write on entraides for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));
