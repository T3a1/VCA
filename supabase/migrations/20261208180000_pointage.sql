-- T171 : billet à QR code par inscription et pointage à l'entrée
alter table inscriptions
  add column code uuid not null default gen_random_uuid(),
  add column present_at timestamptz;
create unique index on inscriptions (code);

-- Le bureau pointe : seule la mise à jour de la présence est utile, mais la politique couvre la ligne de son événement.
create policy inscriptions_update on inscriptions for update
  using (exists (select 1 from evenements e where e.id = evenement_id and public.is_bureau(e.asso_id)))
  with check (exists (select 1 from evenements e where e.id = evenement_id and public.is_bureau(e.asso_id)));
