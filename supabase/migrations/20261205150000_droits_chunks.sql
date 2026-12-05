-- T45 : la recherche mémoire respecte les droits des dossiers (roles_lecture)

-- Chunks : mêmes droits que leur document
drop policy if exists chunks_read on chunks;
create policy chunks_read on chunks for select using (
  public.is_bureau(asso_id)
  or (public.can_read_asso(chunks.asso_id) and exists (
    select 1 from documents d
    left join dossiers ds on ds.id = d.dossier_id
    where d.id = chunks.document_id
      and (d.dossier_id is null or public.my_role(chunks.asso_id) = any (ds.roles_lecture))
  ))
);

-- match_chunks est appelée avec la service role (RLS ignorée) : le rôle du lecteur est passé
-- explicitement. 'bureau' voit tout, les autres seulement les documents hors dossier
-- ou dans un dossier dont roles_lecture contient leur rôle. Défaut : 'membre' (le plus restreint).
drop function if exists public.match_chunks(vector, uuid, int);
create function public.match_chunks(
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
  where c.asso_id = p_asso_id and c.embedding is not null
    and (p_role = 'bureau' or d.dossier_id is null or p_role = any (ds.roles_lecture))
  order by c.embedding <=> query_embedding
  limit match_count
$$;

-- Appelable seulement côté serveur (service role) : sinon un client pourrait forcer p_role = 'bureau'
revoke execute on function public.match_chunks(vector, uuid, int, member_role) from public, anon, authenticated;
