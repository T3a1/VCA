\ir partenaires.sql
\ir ../migrations/20261205221000_conventions.sql
set role authenticated;
set test.uid = '00000001-0000-0000-0000-000000000000';
insert into conventions (partenaire_id, asso_id, titre, echeance) values ('b1000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Sponsoring', '2027-06-30');
set test.uid = '00000002-0000-0000-0000-000000000000';
select t.vrai((select count(*) from conventions) = 0, 'membre lit les conventions');
reset role;
select 'OK conventions';
