\ir droits.sql
\ir ../migrations/20261205224000_anciens.sql
set role authenticated;
set test.uid = '00000001-0000-0000-0000-000000000000';
insert into contacts_anciens values ('00000001-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'x@example.org');
select t.refuse($q$insert into contacts_anciens values ('00000002-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'usurpation')$q$);
set test.uid = '00000002-0000-0000-0000-000000000000';
select t.vrai((select count(*) from contacts_anciens) = 1, 'membre ne voit pas le contact publié');
select t.refuse($q$insert into contacts_anciens values ('00000002-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'm')$q$);
set test.uid = '00000004-0000-0000-0000-000000000000';
select t.vrai((select count(*) from contacts_anciens) = 0, 'autre asso lit les contacts');
reset role;
select 'OK anciens';
