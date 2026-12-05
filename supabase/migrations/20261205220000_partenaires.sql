-- T100 : annuaire des partenaires et historique des échanges. Lecture bureau/anciens, écriture bureau.
create table partenaires (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  nom text not null,
  categorie text,
  contact_nom text,
  email text,
  telephone text,
  created_at timestamptz not null default now(),
  unique (id, asso_id)
);
create table partenaire_echanges (
  id uuid primary key default gen_random_uuid(),
  partenaire_id uuid not null,
  asso_id uuid not null,
  jour date not null default current_date,
  resume text not null,
  created_at timestamptz not null default now(),
  foreign key (partenaire_id, asso_id) references partenaires (id, asso_id) on delete cascade
);
alter table partenaires enable row level security;
alter table partenaire_echanges enable row level security;
create policy partenaires_read on partenaires for select using (public.my_role(asso_id) in ('bureau', 'ancien'));
create policy partenaires_write on partenaires for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));
create policy echanges_read on partenaire_echanges for select using (public.my_role(asso_id) in ('bureau', 'ancien'));
create policy echanges_write on partenaire_echanges for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));
