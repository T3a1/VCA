-- Droits partenaires : droits.sh / psql -f /s/tests/partenaires.sql
\ir droits.sql
\ir ../migrations/20261205220000_partenaires.sql
set role authenticated;
set test.uid = '00000001-0000-0000-0000-000000000000'; -- bureau A1
insert into partenaires (id, asso_id, nom) values ('b1000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Traiteur');
select t.refuse($q$insert into partenaires (asso_id, nom) values ('a2000000-0000-0000-0000-000000000000', 'x')$q$);
set test.uid = '00000002-0000-0000-0000-000000000000'; -- membre A1
select t.vrai((select count(*) from partenaires) = 0, 'membre lit les partenaires');
set test.uid = '00000004-0000-0000-0000-000000000000'; -- bureau A2
select t.vrai((select count(*) from partenaires) = 0, 'autre asso lit les partenaires');
select t.viole($q$insert into partenaire_echanges (partenaire_id, asso_id, resume) values ('b1000000-0000-0000-0000-000000000000', 'a2000000-0000-0000-0000-000000000000', 'x')$q$);
reset role;
select 'OK partenaires';
