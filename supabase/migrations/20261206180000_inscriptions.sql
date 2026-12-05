-- T109 : inscriptions publiques à un événement, avec capacité
create table inscription_reglages (
  evenement_id uuid primary key references evenements(id) on delete cascade,
  ouvertes boolean not null default false,
  capacite int check (capacite > 0)
);

create table inscriptions (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references evenements(id) on delete cascade,
  nom text not null check (length(nom) between 1 and 100),
  email text not null check (length(email) between 3 and 200),
  created_at timestamptz not null default now(),
  unique (evenement_id, email)
);

alter table inscription_reglages enable row level security;
alter table inscriptions enable row level security;

create policy inscription_reglages_read on inscription_reglages for select
  using (exists (select 1 from evenements e where e.id = evenement_id and public.can_read_asso(e.asso_id)));
create policy inscription_reglages_write on inscription_reglages for all
  using (exists (select 1 from evenements e where e.id = evenement_id and public.is_bureau(e.asso_id)))
  with check (exists (select 1 from evenements e where e.id = evenement_id and public.is_bureau(e.asso_id)));

-- Données personnelles : lecture et suppression réservées au bureau. Aucun ajout direct par l'API.
create policy inscriptions_read on inscriptions for select
  using (exists (select 1 from evenements e where e.id = evenement_id and public.is_bureau(e.asso_id)));
create policy inscriptions_delete on inscriptions for delete
  using (exists (select 1 from evenements e where e.id = evenement_id and public.is_bureau(e.asso_id)));

-- Inscription atomique (le verrou évite de dépasser la capacité), appelée par le serveur seulement.
create function public.inscrire(p_evenement uuid, p_nom text, p_email text) returns text
language plpgsql security definer set search_path = public as $$
declare
  reglage inscription_reglages;
begin
  select * into reglage from inscription_reglages where evenement_id = p_evenement for update;
  if not found or not reglage.ouvertes
     or not exists (select 1 from evenements where id = p_evenement and fin > now()) then
    return 'fermees';
  end if;
  if exists (select 1 from inscriptions where evenement_id = p_evenement and email = lower(p_email)) then
    return 'ok';
  end if;
  if reglage.capacite is not null
     and (select count(*) from inscriptions where evenement_id = p_evenement) >= reglage.capacite then
    return 'complet';
  end if;
  insert into inscriptions (evenement_id, nom, email) values (p_evenement, p_nom, lower(p_email));
  return 'ok';
end
$$;
revoke execute on function public.inscrire(uuid, text, text) from public, anon, authenticated;
grant execute on function public.inscrire(uuid, text, text) to service_role;
