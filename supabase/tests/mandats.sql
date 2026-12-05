\ir droits.sql
\ir ../migrations/20261205223000_mandats.sql
set role authenticated;
set test.uid = '00000001-0000-0000-0000-000000000000';
insert into mandats (asso_id, poste, personne, debut) values ('a1000000-0000-0000-0000-000000000000', 'president', 'X', '2026-09-01');
set test.uid = '00000002-0000-0000-0000-000000000000';
select t.vrai((select count(*) from mandats) = 1, 'membre ne lit pas les mandats');
select t.refuse($q$insert into mandats (asso_id, poste, personne, debut) values ('a1000000-0000-0000-0000-000000000000', 'p', 'Y', '2026-09-01')$q$);
set test.uid = '00000004-0000-0000-0000-000000000000';
select t.vrai((select count(*) from mandats) = 0, 'autre asso lit les mandats');
reset role;
select 'OK mandats';
