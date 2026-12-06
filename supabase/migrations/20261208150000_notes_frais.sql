-- T182 : notes de frais. Un membre dépose, le bureau valide (la dépense est alors créée) ou refuse.
create table notes_frais (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  demandeur_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  libelle text not null check (btrim(libelle) <> '' and length(libelle) <= 200),
  montant numeric(12, 2) not null check (montant > 0),
  date_depense date not null default current_date,
  justificatif_path text,          -- bucket 'docs', <asso_id>/frais/…
  justificatif_nom text,
  statut text not null default 'en_attente' check (statut in ('en_attente', 'validee', 'refusee')),
  motif_refus text check (length(motif_refus) <= 300),
  traite_par uuid references profiles(id) on delete set null,
  traite_le timestamptz,
  depense_id uuid references depenses(id) on delete set null,
  created_at timestamptz not null default now(),
  check (justificatif_path is null
    or (justificatif_path like asso_id::text || '/frais/%' and justificatif_path not like '%..%'))
);
create index on notes_frais (asso_id, statut, created_at);

alter table notes_frais enable row level security;
-- Chacun voit ses notes ; le bureau voit toutes celles de son asso.
create policy notes_frais_read on notes_frais for select
  using (demandeur_id = auth.uid() or public.is_bureau(asso_id));
-- Dépôt : à son nom, dans une asso dont on est membre, toujours « en attente ».
create policy notes_frais_insert on notes_frais for insert
  with check (demandeur_id = auth.uid() and public.can_read_asso(asso_id) and statut = 'en_attente');
-- Le bureau traite ; le demandeur peut retirer sa note tant qu'elle est en attente.
create policy notes_frais_update on notes_frais for update
  using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));
create policy notes_frais_delete on notes_frais for delete
  using (public.is_bureau(asso_id) or (demandeur_id = auth.uid() and statut = 'en_attente'));

-- Module « Notes de frais » : installé là où la trésorerie l'est déjà.
insert into asso_modules (asso_id, module_id) select asso_id, 'frais' from asso_modules where module_id = 'tresorerie' on conflict do nothing;
