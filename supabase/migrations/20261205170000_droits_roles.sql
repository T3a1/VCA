-- T53 : verrouillage des droits par rôle (audit RLS)

-- 1. assos : le webhook Discord n'est lisible que côté serveur (service role),
--    et personne ne peut déplacer une asso dans un autre espace via l'API.
revoke select, update on assos from anon, authenticated;
grant select (id, espace_id, nom, slug, type, description, logo_url, discord_guild_id, created_at)
  on assos to authenticated;
grant update (nom, slug, type, description, logo_url, discord_webhook_url, discord_guild_id)
  on assos to authenticated;

-- 2. profiles : visibles seulement par soi et les membres d'un même espace ; email non exposé
--    ni modifiable (il sert aux rappels, lu par la service role).
create function public.partage_espace(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from membres a join membres b on b.espace_id = a.espace_id
    where a.user_id = auth.uid() and b.user_id = p_user
  )
$$;
drop policy if exists profiles_read on profiles;
create policy profiles_read on profiles for select
  using (id = auth.uid() or public.partage_espace(id));
drop policy if exists profiles_self on profiles;
create policy profiles_self on profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke select, update on profiles from anon, authenticated;
grant select (id, nom, avatar_url, created_at) on profiles to authenticated;
grant update (nom, avatar_url) on profiles to authenticated;

-- 3. membres : l'espace d'une appartenance doit être celui de son asso
--    (sinon un admin d'espace se donne le rôle bureau dans une asso d'un autre espace,
--    ou un bureau s'inscrit dans un espace étranger pour en lire l'annuaire).
drop policy if exists membres_bureau on membres;
create policy membres_bureau on membres for all
  using (public.is_bureau(asso_id) or public.is_espace_admin(espace_id))
  with check (
    (public.is_bureau(asso_id) or public.is_espace_admin(espace_id))
    and (asso_id is null or espace_id = public.asso_espace(asso_id))
  );

-- 4. evenements : un bureau ne publie pas dans le calendrier d'un autre espace
drop policy if exists evenements_write on evenements;
create policy evenements_write on evenements for all
  using (public.is_bureau(asso_id))
  with check (public.is_bureau(asso_id) and espace_id = public.asso_espace(asso_id));
