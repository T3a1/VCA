-- T108 : droits et intégrité de la trésorerie. Lancé comme droits.sql ; "OK tresorerie" attendu.
\ir droits.sql
\ir ../migrations/20261206190000_tresorerie.sql
\o /dev/null
set role authenticated;
-- Bureau de A1
set test.uid = '00000001-0000-0000-0000-000000000000';
insert into budgets (id, asso_id, titre, montant_prevu) values ('b1000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Gala', 1000);
insert into depenses (asso_id, budget_id, libelle, montant) values ('a1000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000', 'Traiteur', 400);
select t.vrai((select created_by from depenses) = auth.uid(), 'auteur de la dépense non renseigné');
select t.refuse($q$update depenses set montant = -1$q$);
select t.refuse($q$update depenses set justificatif_path = 'a2000000-0000-0000-0000-000000000000/justificatifs/x.pdf'$q$);
-- Membre de A1 : rien
set test.uid = '00000002-0000-0000-0000-000000000000';
select t.vrai((select count(*) from budgets) + (select count(*) from depenses) = 0, 'membre lit la trésorerie');
select t.refuse($q$insert into depenses (asso_id, libelle, montant) values ('a1000000-0000-0000-0000-000000000000', 'x', 1)$q$);
-- Bureau de A2 : rien, et pas de dépense accrochée au budget de A1
set test.uid = '00000004-0000-0000-0000-000000000000';
select t.vrai((select count(*) from budgets) + (select count(*) from depenses) = 0, 'autre asso lit la trésorerie');
select t.vrai(t.nb('delete from depenses') = 0, 'autre asso supprime une dépense');
select t.viole($q$insert into depenses (asso_id, budget_id, libelle, montant) values ('a2000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000', 'x', 1)$q$);
-- Supprimer le budget garde la dépense
set test.uid = '00000001-0000-0000-0000-000000000000';
delete from budgets;
select t.vrai((select count(*) from depenses where budget_id is null) = 1, 'dépense perdue avec son budget');
reset role;
\o
select 'OK tresorerie';
