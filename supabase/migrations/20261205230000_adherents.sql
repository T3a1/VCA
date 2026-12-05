-- T157 : adhérents et cotisations déclarées. Données personnelles : bureau seulement.
create table adherents (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  nom text not null,
  email text not null,
  cotisation numeric(8,2) not null default 0 check (cotisation >= 0),
  payee boolean not null default false,
  unique (asso_id, email)
);
alter table adherents enable row level security;
create policy adherents_bureau on adherents for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));
