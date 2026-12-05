-- T190 : assurances et contrats, avec préavis de résiliation / renouvellement.
create table contrats (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  intitule text not null,
  fournisseur text,
  echeance date not null,
  preavis_jours int not null default 60 check (preavis_jours between 0 and 365)
);
alter table contrats enable row level security;
create policy contrats_read on contrats for select using (public.my_role(asso_id) in ('bureau', 'ancien'));
create policy contrats_write on contrats for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));
