\ir droits.sql
\ir ../migrations/20261205225000_assemblees.sql
set role authenticated;
set test.uid = '00000001-0000-0000-0000-000000000000';
insert into assemblees (asso_id, tenue_le, lieu, ordre_du_jour, inscrits) values ('a1000000-0000-0000-0000-000000000000', '2027-06-01', 'B12', 'Bilan', 40);
set test.uid = '00000002-0000-0000-0000-000000000000';
select t.vrai((select count(*) from assemblees) = 1, 'membre ne lit pas l AG');
select t.vrai(t.nb($q$update assemblees set presents = 40$q$) = 0, 'membre modifie l AG');
set test.uid = '00000004-0000-0000-0000-000000000000';
select t.vrai((select count(*) from assemblees) = 0, 'autre asso lit l AG');
reset role;
select 'OK assemblees';
