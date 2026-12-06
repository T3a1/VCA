-- T204 : index sur les clés étrangères filtrées par asso ou par dossier (docs/PERF.md P13), sans effet sur les données.
create index if not exists dossiers_asso_id_idx on dossiers (asso_id);
create index if not exists documents_dossier_id_idx on documents (dossier_id);
create index if not exists acces_asso_id_idx on acces (asso_id);
create index if not exists sondages_asso_id_idx on sondages (asso_id);
create index if not exists contrats_asso_id_idx on contrats (asso_id);
