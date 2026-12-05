-- T165 : créneaux bénévoles par événement et inscriptions des membres
create table benevole_creneaux (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references evenements(id) on delete cascade,
  libelle text not null check (length(btrim(libelle)) between 1 and 200),
  debut timestamptz not null,
  fin timestamptz not null check (fin > debut),
  places int not null check (places between 1 and 500)
);
create index on benevole_creneaux (evenement_id, debut);

create table benevoles (
  creneau_id uuid not null references benevole_creneaux(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (creneau_id, user_id)
);

-- Asso de l'événement d'un créneau (security definer : sert dans les politiques des deux tables).
create function public.creneau_asso(p_creneau uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select e.asso_id from benevole_creneaux c join evenements e on e.id = c.evenement_id where c.id = p_creneau
$$;

alter table benevole_creneaux enable row level security;
alter table benevoles enable row level security;

create policy benevole_creneaux_read on benevole_creneaux for select
  using (exists (select 1 from evenements e where e.id = evenement_id and public.can_read_asso(e.asso_id)));
create policy benevole_creneaux_write on benevole_creneaux for all
  using (exists (select 1 from evenements e where e.id = evenement_id and public.is_bureau(e.asso_id)))
  with check (exists (select 1 from evenements e where e.id = evenement_id and public.is_bureau(e.asso_id)));

create policy benevoles_read on benevoles for select using (public.can_read_asso(public.creneau_asso(creneau_id)));
-- Pas d'ajout direct : l'inscription passe par la fonction, qui contrôle les places.
create policy benevoles_delete on benevoles for delete
  using (user_id = auth.uid() or public.is_bureau(public.creneau_asso(creneau_id)));

create function public.s_inscrire_benevole(p_creneau uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v_places int;
begin
  if not public.can_read_asso(public.creneau_asso(p_creneau)) then return 'refus'; end if;
  -- Verrou sur le créneau : deux inscriptions simultanées ne dépassent pas les places.
  select places into v_places from benevole_creneaux where id = p_creneau for update;
  if not found then return 'refus'; end if;
  if exists (select 1 from benevoles where creneau_id = p_creneau and user_id = auth.uid()) then return 'ok'; end if;
  if (select count(*) from benevoles where creneau_id = p_creneau) >= v_places then return 'complet'; end if;
  insert into benevoles (creneau_id, user_id) values (p_creneau, auth.uid());
  return 'ok';
end;
$$;
revoke execute on function public.s_inscrire_benevole(uuid) from public, anon;
grant execute on function public.s_inscrire_benevole(uuid) to authenticated;
