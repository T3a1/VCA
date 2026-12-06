-- T170 : corbeille. Un document supprimé est masqué (supprime_le) puis purgé après 30 jours.
-- Masqué pour tout le monde, bureau compris : seule la page Corbeille le lit (service role, rôle vérifié).
alter table documents add column supprime_le timestamptz;
create index on documents (asso_id, supprime_le) where supprime_le is not null;

drop policy documents_read on documents;
drop policy documents_write on documents;
create policy documents_read on documents for select using (
  supprime_le is null and (
    public.is_bureau(asso_id)
    or (public.can_read_asso(asso_id) and (dossier_id is null
        or exists (select 1 from dossiers d where d.id = dossier_id and public.my_role(asso_id) = any (d.roles_lecture))))
  )
);
create policy documents_insert on documents for insert with check (public.is_bureau(asso_id));
create policy documents_update on documents for update
  using (public.is_bureau(asso_id) and supprime_le is null) with check (public.is_bureau(asso_id));
create policy documents_delete on documents for delete using (public.is_bureau(asso_id) and supprime_le is null);

-- La recherche de la mémoire ignore la corbeille.
create or replace function public.match_chunks(
  query_embedding vector(1024),
  p_asso_id uuid,
  match_count int default 8,
  p_role member_role default 'membre'
)
returns table (id uuid, document_id uuid, titre text, contenu text, similarity float)
language sql stable as $$
  select c.id, c.document_id, d.titre, c.contenu, 1 - (c.embedding <=> query_embedding) as similarity
  from chunks c
  join documents d on d.id = c.document_id
  left join dossiers ds on ds.id = d.dossier_id
  where c.asso_id = p_asso_id and c.embedding is not null and d.supprime_le is null
    and (p_role = 'bureau' or d.dossier_id is null or p_role = any (ds.roles_lecture))
  order by c.embedding <=> query_embedding
  limit match_count
$$;
