\ir droits.sql
\ir ../migrations/20261205222000_materiel.sql
set role authenticated;
set test.uid = '00000001-0000-0000-0000-000000000000';
insert into materiels (id, asso_id, nom, quantite) values ('b2000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Barnum', 2);
insert into prets (materiel_id, asso_id, emprunteur_id, quantite, retour_prevu) values ('b2000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 2, '2027-01-01');
select t.refuse($q$insert into prets (materiel_id, asso_id, emprunteur_id, quantite, retour_prevu) values ('b2000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 1, '2027-01-01')$q$);
set test.uid = '00000004-0000-0000-0000-000000000000';
select t.vrai((select count(*) from materiels) = 0, 'autre espace voit le matériel');
reset role;
select 'OK materiel';
