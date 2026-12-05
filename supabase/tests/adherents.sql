\ir droits.sql
\ir ../migrations/20261205230000_adherents.sql
set role authenticated;
set test.uid = '00000001-0000-0000-0000-000000000000';
insert into adherents (asso_id, nom, email) values ('a1000000-0000-0000-0000-000000000000', 'X', 'x@example.org');
set test.uid = '00000002-0000-0000-0000-000000000000';
select t.vrai((select count(*) from adherents) = 0, 'membre lit les adherents');
set test.uid = '00000004-0000-0000-0000-000000000000';
select t.vrai((select count(*) from adherents) = 0, 'autre asso lit les adherents');
reset role;
select 'OK adherents';
