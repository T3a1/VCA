-- T183 : co-organisation d'un événement par plusieurs assos de l'espace
create table evenement_coorganisateurs (
  evenement_id uuid not null references evenements(id) on delete cascade,
  asso_id uuid not null references assos(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (evenement_id, asso_id)
);
create index on evenement_coorganisateurs (asso_id);

-- Le bureau d'une asso co-organisatrice gère l'événement comme celui de l'asso porteuse.
create function public.gere_evenement(p_evenement uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from evenements e where e.id = p_evenement and public.is_bureau(e.asso_id))
      or exists (select 1 from evenement_coorganisateurs c where c.evenement_id = p_evenement and public.is_bureau(c.asso_id))
$$;

create function public.lit_evenement(p_evenement uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from evenements e where e.id = p_evenement and public.can_read_asso(e.asso_id))
      or exists (select 1 from evenement_coorganisateurs c where c.evenement_id = p_evenement and public.can_read_asso(c.asso_id))
$$;

-- Assos de l'événement (porteuse et co-organisatrices) : sert à vérifier un responsable.
create function public.asso_dans_evenement(p_evenement uuid, p_asso uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from evenements e where e.id = p_evenement and e.asso_id = p_asso)
      or exists (select 1 from evenement_coorganisateurs c where c.evenement_id = p_evenement and c.asso_id = p_asso)
$$;

alter table evenement_coorganisateurs enable row level security;
create policy coorganisateurs_read on evenement_coorganisateurs for select
  using (exists (select 1 from evenements e where e.id = evenement_id and public.in_espace(e.espace_id)));
-- Seule l'asso porteuse invite ou retire, et dans son propre espace.
create policy coorganisateurs_write on evenement_coorganisateurs for all
  using (exists (select 1 from evenements e where e.id = evenement_id and public.is_bureau(e.asso_id)))
  with check (exists (
    select 1 from evenements e
    where e.id = evenement_id and public.is_bureau(e.asso_id) and e.asso_id <> asso_id
      and e.espace_id = public.asso_espace(asso_id)));

-- Modifier l'événement (jamais le créer ni le supprimer).
create policy evenements_coorga_update on evenements for update
  using (public.gere_evenement(id))
  with check (public.gere_evenement(id) and espace_id = public.asso_espace(asso_id));

-- Checklist
drop policy evenement_actions_read on evenement_actions;
drop policy evenement_actions_write on evenement_actions;
create policy evenement_actions_read on evenement_actions for select using (public.lit_evenement(evenement_id));
create policy evenement_actions_write on evenement_actions for all
  using (public.gere_evenement(evenement_id))
  with check (public.gere_evenement(evenement_id) and (responsable_id is null or exists (
    select 1 from membres m where m.user_id = responsable_id and public.asso_dans_evenement(evenement_id, m.asso_id))));

-- Bénévoles
drop policy benevole_creneaux_read on benevole_creneaux;
drop policy benevole_creneaux_write on benevole_creneaux;
create policy benevole_creneaux_read on benevole_creneaux for select using (public.lit_evenement(evenement_id));
create policy benevole_creneaux_write on benevole_creneaux for all
  using (public.gere_evenement(evenement_id)) with check (public.gere_evenement(evenement_id));

create or replace function public.creneau_evenement(p_creneau uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select evenement_id from benevole_creneaux where id = p_creneau
$$;
drop policy benevoles_read on benevoles;
drop policy benevoles_delete on benevoles;
create policy benevoles_read on benevoles for select using (public.lit_evenement(public.creneau_evenement(creneau_id)));
create policy benevoles_delete on benevoles for delete
  using (user_id = auth.uid() or public.gere_evenement(public.creneau_evenement(creneau_id)));

create or replace function public.s_inscrire_benevole(p_creneau uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v_places int;
begin
  if not public.lit_evenement(public.creneau_evenement(p_creneau)) then return 'refus'; end if;
  select places into v_places from benevole_creneaux where id = p_creneau for update;
  if not found then return 'refus'; end if;
  if exists (select 1 from benevoles where creneau_id = p_creneau and user_id = auth.uid()) then return 'ok'; end if;
  if (select count(*) from benevoles where creneau_id = p_creneau) >= v_places then return 'complet'; end if;
  insert into benevoles (creneau_id, user_id) values (p_creneau, auth.uid());
  return 'ok';
end;
$$;

-- Inscriptions publiques, pointage et page publique
drop policy inscription_reglages_read on inscription_reglages;
drop policy inscription_reglages_write on inscription_reglages;
create policy inscription_reglages_read on inscription_reglages for select using (public.lit_evenement(evenement_id));
create policy inscription_reglages_write on inscription_reglages for all
  using (public.gere_evenement(evenement_id)) with check (public.gere_evenement(evenement_id));

drop policy inscriptions_read on inscriptions;
drop policy inscriptions_delete on inscriptions;
drop policy inscriptions_update on inscriptions;
create policy inscriptions_read on inscriptions for select using (public.gere_evenement(evenement_id));
create policy inscriptions_delete on inscriptions for delete using (public.gere_evenement(evenement_id));
create policy inscriptions_update on inscriptions for update
  using (public.gere_evenement(evenement_id)) with check (public.gere_evenement(evenement_id));

drop policy evenement_publics_read on evenement_publics;
drop policy evenement_publics_write on evenement_publics;
create policy evenement_publics_read on evenement_publics for select using (public.lit_evenement(evenement_id));
create policy evenement_publics_write on evenement_publics for all
  using (public.gere_evenement(evenement_id)) with check (public.gere_evenement(evenement_id));
