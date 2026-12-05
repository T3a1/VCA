\ir droits.sql
\ir ../migrations/20261205231000_sondages.sql
set role authenticated;
set test.uid = '00000001-0000-0000-0000-000000000000';
insert into sondages (id, asso_id, question, options) values ('b3000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Date ?', '{lundi,mardi}');
set test.uid = '00000002-0000-0000-0000-000000000000';
insert into votes values ('b3000000-0000-0000-0000-000000000000', '00000002-0000-0000-0000-000000000000', 1);
select t.refuse($q$update votes set choix = 5$q$);
select t.refuse($q$insert into votes values ('b3000000-0000-0000-0000-000000000000', '00000001-0000-0000-0000-000000000000', 0)$q$);
set test.uid = '00000004-0000-0000-0000-000000000000';
select t.vrai((select count(*) from sondages) + (select count(*) from votes) = 0, 'autre asso lit le sondage');
select t.refuse($q$insert into votes values ('b3000000-0000-0000-0000-000000000000', '00000004-0000-0000-0000-000000000000', 0)$q$);
reset role;
select 'OK sondages';
