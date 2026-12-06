-- T230 : contacts clés. Proposés par l'IA depuis les documents (ou saisis), validés par le bureau avant d'être visibles de tous.
create table contacts_cles (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  nom text not null check (length(btrim(nom)) between 1 and 120),
  fonction text check (length(fonction) <= 160),
  email text check (length(email) <= 200),
  telephone text check (length(telephone) <= 40),
  document_id uuid references documents(id) on delete set null,
  statut text not null default 'propose' check (statut in ('propose', 'valide')),
  created_by uuid default auth.uid() references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on contacts_cles (asso_id, statut);

alter table contacts_cles enable row level security;
create policy contacts_cles_read on contacts_cles for select
  using (public.is_bureau(asso_id) or (statut = 'valide' and public.can_read_asso(asso_id)));
create policy contacts_cles_write on contacts_cles for all
  using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));

-- Les assos existantes gardent ce qu'elles voyaient : le nouveau module leur est installé.
insert into asso_modules (asso_id, module_id) select id, 'contacts' from assos on conflict do nothing;
