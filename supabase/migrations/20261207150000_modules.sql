-- T234 : modules installés par asso. Une ligne = module installé ; le socle n'est jamais listé.
-- Nouvelle asso : aucune ligne (base vide). Assos existantes : tout est installé ci-dessous.
create table asso_modules (
  asso_id uuid not null references assos(id) on delete cascade,
  module_id text not null check (module_id ~ '^[a-z][a-z0-9-]{0,39}$'),
  installe_le timestamptz not null default now(),
  installe_par uuid default auth.uid() references profiles(id) on delete set null,
  primary key (asso_id, module_id)
);

alter table asso_modules enable row level security;
create policy asso_modules_read on asso_modules for select using (public.can_read_asso(asso_id));
create policy asso_modules_write on asso_modules for all
  using (public.is_bureau(asso_id) or public.is_espace_admin(public.asso_espace(asso_id)))
  with check (public.is_bureau(asso_id) or public.is_espace_admin(public.asso_espace(asso_id)));

insert into asso_modules (asso_id, module_id)
select a.id, m
from assos a
cross join unnest(array[
  'assistant', 'wiki', 'passation', 'journal', 'evenements', 'calendrier', 'reunions', 'taches',
  'materiel', 'tresorerie', 'adhesions', 'contrats', 'partenaires', 'entraide', 'demandes'
]) as m;
