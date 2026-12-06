-- T281 : tarifs de billetterie (nom, prix, places par tarif). Pas de paiement en ligne : le prix informe et sert aux recettes estimées.
create table billet_tarifs (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references evenements(id) on delete cascade,
  nom text not null check (length(btrim(nom)) between 1 and 80),
  prix numeric(8, 2) not null default 0 check (prix >= 0 and prix < 10000),
  places int check (places > 0 and places < 100000),   -- vide = pas de plafond propre au tarif
  created_at timestamptz not null default now()
);
create index on billet_tarifs (evenement_id, created_at);
alter table billet_tarifs enable row level security;
create policy billet_tarifs_read on billet_tarifs for select using (public.lit_evenement(evenement_id));
create policy billet_tarifs_write on billet_tarifs for all
  using (public.gere_evenement(evenement_id)) with check (public.gere_evenement(evenement_id));

alter table inscriptions add column tarif_id uuid references billet_tarifs(id) on delete set null;

-- Inscription avec tarif : mêmes garanties que inscrire(3 args), plus la place du tarif choisi.
create function public.inscrire(p_evenement uuid, p_nom text, p_email text, p_tarif uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  reglage inscription_reglages;
  tarif billet_tarifs;
begin
  select * into reglage from inscription_reglages where evenement_id = p_evenement for update;
  if not found or not reglage.ouvertes
     or not exists (select 1 from evenements where id = p_evenement and fin > now()) then
    return 'fermees';
  end if;
  if exists (select 1 from inscriptions where evenement_id = p_evenement and email = lower(p_email)) then
    return 'ok';
  end if;
  select * into tarif from billet_tarifs where id = p_tarif and evenement_id = p_evenement;
  if not found then
    return 'tarif';
  end if;
  if reglage.capacite is not null
     and (select count(*) from inscriptions where evenement_id = p_evenement) >= reglage.capacite then
    return 'complet';
  end if;
  if tarif.places is not null
     and (select count(*) from inscriptions where tarif_id = tarif.id) >= tarif.places then
    return 'tarif_complet';
  end if;
  insert into inscriptions (evenement_id, nom, email, tarif_id) values (p_evenement, p_nom, lower(p_email), tarif.id);
  return 'ok';
end
$$;
revoke execute on function public.inscrire(uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.inscrire(uuid, text, text, uuid) to service_role;
