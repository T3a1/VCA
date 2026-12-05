-- T128 : versions de documents. Remplacer un fichier archive l'ancien ; seul le courant reste dans la mémoire.
create table document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null,
  asso_id uuid not null references assos(id) on delete cascade,
  titre text not null,
  storage_path text,
  contenu text,                    -- texte DÉJÀ masqué
  masked_count int not null default 0,
  depose_par uuid references profiles(id) on delete set null,
  depose_le timestamptz not null,
  remplace_le timestamptz not null default now(),
  foreign key (document_id) references documents(id) on delete cascade
);
create index on document_versions (document_id, remplace_le desc);

alter table document_versions enable row level security;
-- Mêmes droits que le document (sa propre RLS s'applique à la sous-requête). Aucune écriture par les comptes.
create policy document_versions_read on document_versions for select using (
  exists (select 1 from documents d where d.id = document_id and d.asso_id = document_versions.asso_id)
);

-- Archivage, mise à jour et nouveaux extraits en une transaction. Réservé au serveur (service role).
create function public.remplacer_document(
  p_document uuid, p_asso uuid, p_auteur uuid, p_titre text, p_source source_type,
  p_chemin text, p_contenu text, p_masques int, p_date date, p_chunks jsonb
) returns void language plpgsql set search_path = public, extensions as $$
declare d documents%rowtype;
begin
  select * into d from documents where id = p_document and asso_id = p_asso for update;
  if not found then raise exception 'document introuvable'; end if;

  insert into document_versions (document_id, asso_id, titre, storage_path, contenu, masked_count, depose_par, depose_le)
  values (d.id, d.asso_id, d.titre, d.storage_path, d.contenu, d.masked_count, d.uploaded_by,
          coalesce((select max(remplace_le) from document_versions where document_id = d.id), d.created_at));

  update documents set titre = p_titre, source = p_source, storage_path = p_chemin, contenu = p_contenu,
    masked_count = p_masques, date_doc = p_date, uploaded_by = p_auteur
  where id = d.id;

  delete from chunks where document_id = d.id;
  insert into chunks (document_id, asso_id, position, contenu, embedding)
  select d.id, d.asso_id, (c->>'position')::int, c->>'contenu', (c->>'embedding')::vector
  from jsonb_array_elements(p_chunks) c;
end $$;

revoke execute on function public.remplacer_document from public, anon, authenticated;
grant execute on function public.remplacer_document to service_role;
