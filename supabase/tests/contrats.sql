\ir droits.sql
\ir ../migrations/20261205232000_contrats.sql
set role authenticated;
set test.uid = '00000001-0000-0000-0000-000000000000';
insert into contrats (asso_id, intitule, echeance) values ('a1000000-0000-0000-0000-000000000000', 'RC', '2027-08-31');
set test.uid = '00000002-0000-0000-0000-000000000000';
select t.vrai((select count(*) from contrats) = 0, 'membre lit les contrats');
set test.uid = '00000004-0000-0000-0000-000000000000';
select t.vrai((select count(*) from contrats) = 0, 'autre asso lit les contrats');
reset role;
select 'OK contrats';
