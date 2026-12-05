-- T145 : historique des versions des fiches wiki (édition manuelle et régénération IA)
create table wiki_versions (
  id uuid primary key default gen_random_uuid(),
  fiche_id uuid not null references wiki_fiches(id) on delete cascade,
  asso_id uuid not null references assos(id) on delete cascade,
  titre text not null,
  contenu text not null,
  genere_par_ia boolean not null,
  auteur_id uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()   -- date à laquelle cette version a été remplacée
);
create index on wiki_versions (fiche_id, created_at desc);
alter table wiki_versions enable row level security;
create policy wiki_versions_read on wiki_versions for select using (public.can_read_asso(asso_id));

-- Avant chaque modification du titre ou du contenu, l'ancienne version est archivée.
create function public.archiver_version_wiki() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.titre is distinct from old.titre or new.contenu is distinct from old.contenu then
    insert into wiki_versions (fiche_id, asso_id, titre, contenu, genere_par_ia, auteur_id)
    values (old.id, old.asso_id, old.titre, old.contenu, old.genere_par_ia, old.updated_by);
  end if;
  return new;
end $$;
create trigger wiki_fiches_archiver before update on wiki_fiches
  for each row execute function public.archiver_version_wiki();
