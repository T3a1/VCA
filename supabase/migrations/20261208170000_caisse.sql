-- T253 : comptages de caisse (espèces). Le total est recalculé côté serveur à partir du détail.
create table caisse_comptages (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  compte_par uuid not null default auth.uid() references profiles(id) on delete cascade,
  detail jsonb not null default '{}',               -- { "500": 2, "2000": 1 } : valeur en centimes -> quantité
  total numeric(12, 2) not null check (total >= 0),
  ecart numeric(12, 2),                              -- total - total du comptage précédent (null au premier)
  motif text not null default '' check (length(motif) <= 200),
  note text not null default '' check (length(note) <= 1000),
  created_at timestamptz not null default now()
);
create index on caisse_comptages (asso_id, created_at desc);

alter table caisse_comptages enable row level security;
create policy caisse_read on caisse_comptages for select using (public.my_role(asso_id) in ('bureau', 'ancien'));
create policy caisse_insert on caisse_comptages for insert with check (public.is_bureau(asso_id) and compte_par = auth.uid());
create policy caisse_delete on caisse_comptages for delete using (public.is_bureau(asso_id));

insert into asso_modules (asso_id, module_id) select asso_id, 'caisse' from asso_modules where module_id = 'tresorerie' on conflict do nothing;
