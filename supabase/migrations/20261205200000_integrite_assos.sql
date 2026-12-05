-- T61 : intégrité inter-asso (restes de T53). Ne supprime aucune ligne.

-- ===== assos.discord_guild_id : unique quand non nul =====
-- Normalise : espaces retirés, chaîne vide = null
create or replace function public.normaliser_guild() returns trigger language plpgsql as $$
begin
  new.discord_guild_id := nullif(btrim(new.discord_guild_id), '');
  return new;
end $$;
create trigger assos_normaliser_guild before insert or update of discord_guild_id on assos
  for each row execute function public.normaliser_guild();

update assos set discord_guild_id = nullif(btrim(discord_guild_id), '')
  where discord_guild_id is distinct from nullif(btrim(discord_guild_id), '');
-- Doublons existants : le serveur reste à l'asso la plus ancienne, les autres sont déliées
update assos a set discord_guild_id = null
  from (select id, row_number() over (partition by discord_guild_id order by created_at, id) as rang
        from assos where discord_guild_id is not null) d
  where a.id = d.id and d.rang > 1;
create unique index assos_discord_guild_unique on assos (discord_guild_id) where discord_guild_id is not null;

-- ===== documents.dossier_id dans la même asso que le document =====
alter table dossiers add constraint dossiers_id_asso_unique unique (id, asso_id);
-- Lignes incohérentes : le document sort du dossier étranger (reste dans son asso)
update documents d set dossier_id = null
  from dossiers ds where ds.id = d.dossier_id and ds.asso_id <> d.asso_id;
-- Suppression du dossier : seul dossier_id passe à null, jamais asso_id
alter table documents add constraint documents_dossier_meme_asso
  foreign key (dossier_id, asso_id) references dossiers (id, asso_id) on delete set null (dossier_id);

-- ===== chunks.document_id dans la même asso que le chunk =====
alter table documents add constraint documents_id_asso_unique unique (id, asso_id);
-- Lignes incohérentes : le chunk suit l'asso de son document
update chunks c set asso_id = d.asso_id
  from documents d where d.id = c.document_id and d.asso_id <> c.asso_id;
-- Changement d'asso d'un document : ses chunks suivent
alter table chunks add constraint chunks_document_meme_asso
  foreign key (document_id, asso_id) references documents (id, asso_id) on delete cascade on update cascade;
