-- T188 : suivi des demandes de subvention (bureau en écriture, anciens en lecture, comme la trésorerie).
create table subventions (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  titre text not null check (btrim(titre) <> '' and length(titre) <= 200),
  organisme text not null default '' check (length(organisme) <= 200),
  evenement_id uuid references evenements(id) on delete set null,
  statut text not null default 'brouillon'
    check (statut in ('brouillon', 'prete', 'envoyee', 'acceptee', 'refusee', 'cloturee')),
  montant_demande numeric(12, 2) not null default 0 check (montant_demande >= 0),
  montant_accorde numeric(12, 2) check (montant_accorde >= 0),
  date_envoi date,
  date_reponse date,
  echeance_compte_rendu date,
  notes text not null default '' check (length(notes) <= 2000),
  created_at timestamptz not null default now()
);
create index on subventions (asso_id, created_at);

create table subvention_pieces (
  id uuid primary key default gen_random_uuid(),
  subvention_id uuid not null references subventions(id) on delete cascade,
  nom text not null check (length(nom) <= 120),
  chemin text not null check (chemin not like '%..%'),   -- bucket 'docs', <asso_id>/subventions/…
  created_at timestamptz not null default now()
);
create index on subvention_pieces (subvention_id);

alter table subventions enable row level security;
alter table subvention_pieces enable row level security;
create policy subventions_read on subventions for select using (public.my_role(asso_id) in ('bureau', 'ancien'));
create policy subventions_write on subventions for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));
create policy subvention_pieces_read on subvention_pieces for select
  using (exists (select 1 from subventions s where s.id = subvention_id and public.my_role(s.asso_id) in ('bureau', 'ancien')));
create policy subvention_pieces_write on subvention_pieces for all
  using (exists (select 1 from subventions s where s.id = subvention_id and public.is_bureau(s.asso_id)))
  with check (exists (select 1 from subventions s where s.id = subvention_id and public.is_bureau(s.asso_id)));

insert into asso_modules (asso_id, module_id) select asso_id, 'subventions' from asso_modules where module_id = 'tresorerie' on conflict do nothing;
