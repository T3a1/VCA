-- T224 : droits par rôle et par asso des nouveaux modules. Lancé comme droits.sql ; "OK nouveaux modules" attendu.
\ir droits.sql
\ir ../migrations/20261205220000_partenaires.sql
\ir ../migrations/20261205221000_conventions.sql
\ir ../migrations/20261206160000_wiki_versions.sql
\ir ../migrations/20261206180000_inscriptions.sql
\ir ../migrations/20261206190000_tresorerie.sql
\ir ../migrations/20261206200000_evenements_checklist.sql
\ir ../migrations/20261206210000_reunions.sql
\ir ../migrations/20261206220000_journal.sql
\ir ../migrations/20261206240000_versions_documents.sql
\ir ../migrations/20261207100000_auteurs.sql
\o /dev/null
-- 5 = ancien A1
insert into auth.users (id, email) values ('00000005-0000-0000-0000-000000000000', 'u5@x.fr');
insert into membres (user_id, espace_id, asso_id, role) values ('00000005-0000-0000-0000-000000000000', 'e1000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'ancien');

set role authenticated;
-- Bureau de A1 crée une ligne dans chaque module
set test.uid = '00000001-0000-0000-0000-000000000000';
insert into partenaires (id, asso_id, nom) values ('b1000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'P');
insert into partenaire_echanges (partenaire_id, asso_id, resume) values ('b1000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'r');
insert into conventions (partenaire_id, asso_id, titre, echeance) values ('b1000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'c', '2027-01-01');
insert into budgets (asso_id, titre, montant_prevu) values ('a1000000-0000-0000-0000-000000000000', 'B', 10);
insert into depenses (asso_id, libelle, montant, created_by) values ('a1000000-0000-0000-0000-000000000000', 'd', 1, '00000002-0000-0000-0000-000000000000');
insert into evenements (id, asso_id, espace_id, titre, debut, fin) values ('b2000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'e1000000-0000-0000-0000-000000000000', 'E', now() + interval '1 day', now() + interval '2 days');
insert into inscription_reglages (evenement_id, ouvertes) values ('b2000000-0000-0000-0000-000000000000', true);
insert into evenement_actions (evenement_id, libelle) values ('b2000000-0000-0000-0000-000000000000', 'a');
insert into reunions (id, asso_id, titre, debut, created_by) values ('b3000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'R', now(), '00000002-0000-0000-0000-000000000000');
insert into reunion_points (reunion_id, titre) values ('b3000000-0000-0000-0000-000000000000', 'pt');
insert into wiki_fiches (id, asso_id, categorie, titre, contenu) values ('b4000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'procedure', 'W', 'v1');
update wiki_fiches set contenu = 'v2' where id = 'b4000000-0000-0000-0000-000000000000';
-- L'auteur enregistré est bien celui qui écrit, pas celui qu'il déclare
select t.vrai((select created_by from depenses) = auth.uid(), 'auteur de dépense usurpé');
select t.vrai((select created_by from reunions) = auth.uid(), 'auteur de réunion usurpé');
update depenses set created_by = '00000002-0000-0000-0000-000000000000';
select t.vrai((select created_by from depenses) = auth.uid(), 'auteur de dépense modifié');
select t.refuse($q$insert into journal (asso_id, action, objet) values ('a1000000-0000-0000-0000-000000000000', 'depot', 'faux')$q$);
select t.vrai(t.nb('delete from journal') = 0, 'bureau efface le journal');
select t.vrai(t.nb('delete from wiki_versions') = 0, 'bureau efface l historique du wiki');
select t.refuse($q$select inscrire('b2000000-0000-0000-0000-000000000000', 'x', 'x@x.fr')$q$);
reset role;
select inscrire('b2000000-0000-0000-0000-000000000000', 'Ext', 'ext@x.fr');
insert into document_versions (document_id, asso_id, titre, depose_le) select id, asso_id, 'ancienne', now() from documents where titre = 'Banque';
set role authenticated;
set test.uid = '00000001-0000-0000-0000-000000000000';
select t.vrai((select count(*) from inscriptions) = 1 and (select count(*) from document_versions) = 1, 'bureau ne lit pas');

-- Ancien : lit partenaires et trésorerie, n'écrit pas ; ni journal ni inscrits
set test.uid = '00000005-0000-0000-0000-000000000000';
select t.vrai((select count(*) from partenaires) = 1 and (select count(*) from depenses) = 1 and (select count(*) from reunions) = 1, 'ancien ne lit pas');
select t.vrai((select count(*) from journal) + (select count(*) from inscriptions) = 0, 'ancien lit journal ou inscrits');
select t.vrai(t.nb('delete from partenaires') + t.nb('delete from depenses') + t.nb('delete from reunions') + t.nb('delete from evenement_actions') = 0, 'ancien supprime');

-- Membre : réunions, wiki et actions en lecture seulement ; rien sur l'argent, les partenaires, les inscrits
set test.uid = '00000002-0000-0000-0000-000000000000';
select t.vrai((select count(*) from partenaires) + (select count(*) from partenaire_echanges) + (select count(*) from conventions) + (select count(*) from budgets) + (select count(*) from depenses) + (select count(*) from journal) + (select count(*) from inscriptions) = 0, 'membre lit un module réservé');
select t.vrai((select count(*) from reunions) = 1 and (select count(*) from reunion_points) = 1 and (select count(*) from wiki_versions) = 1, 'membre ne lit pas réunions ou versions');
select t.vrai((select count(*) from document_versions) = 0, 'membre lit les versions d un document réservé');
select t.vrai(t.nb($q$update reunions set titre = 'x'$q$) + t.nb($q$update evenement_actions set fait = true$q$) + t.nb($q$update inscription_reglages set ouvertes = false$q$) + t.nb('delete from inscriptions') = 0, 'membre écrit');
select t.refuse($q$insert into reunion_points (reunion_id, titre) values ('b3000000-0000-0000-0000-000000000000', 'x')$q$);

-- Bureau d'une autre asso (autre espace) et admin d'espace : rien de réservé
set test.uid = '00000004-0000-0000-0000-000000000000';
select t.vrai((select count(*) from partenaires) + (select count(*) from budgets) + (select count(*) from depenses) + (select count(*) from journal) + (select count(*) from inscriptions) + (select count(*) from inscription_reglages) + (select count(*) from evenement_actions) + (select count(*) from reunions) + (select count(*) from reunion_points) + (select count(*) from wiki_versions) + (select count(*) from document_versions) = 0, 'autre asso lit A1');
select t.refuse($q$insert into partenaires (asso_id, nom) values ('a1000000-0000-0000-0000-000000000000', 'x')$q$);
select t.refuse($q$insert into evenement_actions (evenement_id, libelle) values ('b2000000-0000-0000-0000-000000000000', 'x')$q$);
set test.uid = '00000003-0000-0000-0000-000000000000';
select t.vrai((select count(*) from partenaires) + (select count(*) from depenses) + (select count(*) from journal) + (select count(*) from inscriptions) = 0, 'admin d espace lit un module réservé');
reset role;
\o
select 'OK nouveaux modules';
