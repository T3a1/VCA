-- Options d'affichage et d'accessibilité enregistrées dans le profil (retrouvées d'un appareil à l'autre).
alter table profiles add column if not exists options jsonb;
grant select (options) on profiles to authenticated;
grant update (options) on profiles to authenticated;
