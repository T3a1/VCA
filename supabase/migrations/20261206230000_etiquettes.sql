-- T134 : étiquettes libres sur les documents (les droits restent ceux de documents).
alter table documents add column etiquettes text[] not null default '{}'
  check (cardinality(etiquettes) <= 10);
