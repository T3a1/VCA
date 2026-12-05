-- T108 : trésorerie. Budgets (éventuellement liés à un événement) et dépenses avec justificatif.
-- Lecture : bureau et anciens. Écriture : bureau.
alter table evenements add constraint evenements_id_asso_unique unique (id, asso_id);

create table budgets (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  evenement_id uuid,               -- null = budget hors événement
  titre text not null check (btrim(titre) <> ''),
  montant_prevu numeric(12, 2) not null check (montant_prevu >= 0),
  created_at timestamptz not null default now(),
  unique (id, asso_id),
  -- L'événement doit être de la même asso ; le supprimer garde le budget.
  foreign key (evenement_id, asso_id) references evenements (id, asso_id) on delete set null (evenement_id)
);
create index on budgets (asso_id);

create table depenses (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  budget_id uuid,                  -- null = dépense hors budget
  libelle text not null check (btrim(libelle) <> ''),
  montant numeric(12, 2) not null check (montant > 0),
  date_depense date not null default current_date,
  justificatif_path text,          -- bucket 'docs', <asso_id>/justificatifs/…
  justificatif_nom text,
  created_by uuid default auth.uid() references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (budget_id, asso_id) references budgets (id, asso_id) on delete set null (budget_id),
  -- Le chemin reste dans le dossier de l'asso : sinon un bureau ferait signer le fichier d'une autre.
  check (justificatif_path is null
    or (justificatif_path like asso_id::text || '/justificatifs/%' and justificatif_path not like '%..%'))
);
create index on depenses (asso_id, date_depense);
create index on depenses (budget_id);

alter table budgets enable row level security;
alter table depenses enable row level security;
create policy budgets_read on budgets for select using (public.my_role(asso_id) in ('bureau', 'ancien'));
create policy budgets_write on budgets for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));
create policy depenses_read on depenses for select using (public.my_role(asso_id) in ('bureau', 'ancien'));
create policy depenses_write on depenses for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));
