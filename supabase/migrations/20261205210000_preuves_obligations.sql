-- T82 : preuve jointe à une obligation (fichier dans le bucket privé « docs »).
alter table obligations_asso add column preuve_path text, add column preuve_nom text;
-- Le chemin reste dans le dossier de l'asso : sinon un bureau ferait signer le fichier d'une autre.
alter table obligations_asso add constraint obligations_preuve_asso
  check (preuve_path is null or (preuve_path like asso_id::text || '/preuves/%' and preuve_path not like '%..%'));
