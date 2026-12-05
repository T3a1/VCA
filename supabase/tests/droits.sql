-- T53 : test des droits RLS sur une base Postgres vierge (pas Supabase).
-- docker run -d --rm --name rls -e POSTGRES_PASSWORD=x -v "$PWD/supabase:/s" pgvector/pgvector:pg17
-- docker exec rls psql -U postgres -v ON_ERROR_STOP=1 -q -f /s/tests/droits.sql   # "OK droits" attendu
-- docker stop rls
\set ON_ERROR_STOP 1

-- ===== Stub Supabase =====
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public bool);
grant usage on schema public, auth to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;

\ir ../migrations/20261205120000_socle.sql
\ir ../migrations/20261205150000_droits_chunks.sql
\ir ../migrations/20261205170000_droits_roles.sql

-- ===== Données : espaces E1/E2, assos A1 (E1) / A2 (E2) =====
insert into espaces values ('e1000000-0000-0000-0000-000000000000', 'E1', 'e1', 'ecole'), ('e2000000-0000-0000-0000-000000000000', 'E2', 'e2', 'ecole');
insert into assos (id, espace_id, nom, slug, type, discord_webhook_url) values
  ('a1000000-0000-0000-0000-000000000000', 'e1000000-0000-0000-0000-000000000000', 'A1', 'a1', 'etudiante', 'https://secret'),
  ('a2000000-0000-0000-0000-000000000000', 'e2000000-0000-0000-0000-000000000000', 'A2', 'a2', 'etudiante', 'https://secret');
-- 1 = bureau A1, 2 = membre A1, 3 = admin E1, 4 = bureau A2
insert into auth.users (id, email) select ('0000000' || n || '-0000-0000-0000-000000000000')::uuid, 'u' || n || '@x.fr' from generate_series(1, 4) n;
insert into membres (user_id, espace_id, asso_id, role) values
  ('00000001-0000-0000-0000-000000000000', 'e1000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'bureau'),
  ('00000002-0000-0000-0000-000000000000', 'e1000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'membre'),
  ('00000003-0000-0000-0000-000000000000', 'e1000000-0000-0000-0000-000000000000', null, 'admin_espace'),
  ('00000004-0000-0000-0000-000000000000', 'e2000000-0000-0000-0000-000000000000', 'a2000000-0000-0000-0000-000000000000', 'bureau');
insert into dossiers (id, asso_id, nom) values ('d1000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Tresorerie');
insert into documents (asso_id, dossier_id, titre, source) values ('a1000000-0000-0000-0000-000000000000', 'd1000000-0000-0000-0000-000000000000', 'Banque', 'note');
insert into acces (asso_id, service) values ('a1000000-0000-0000-0000-000000000000', 'Banque');

create schema t;
grant usage on schema t to authenticated;
-- Attend une erreur (droit refusé / RLS) pour la requête donnée
create function t.refuse(q text) returns void language plpgsql as $$
begin
  execute q;
  raise exception 'FAILLE : % a réussi', q;
exception when insufficient_privilege or check_violation then null;
end $$;
create function t.vrai(ok boolean, msg text) returns void language plpgsql as $$
begin if not coalesce(ok, false) then raise exception 'FAILLE : %', msg; end if; end $$;

-- Nombre de lignes modifiées par une requête update/delete
create function t.nb(q text) returns bigint language plpgsql as $$
declare n bigint;
begin execute 'with u as (' || q || ' returning 1) select count(*) from u' into n; return n; end $$;
\o /dev/null
set role authenticated;

-- Membre de A1
set test.uid = '00000002-0000-0000-0000-000000000000';
select t.vrai((select count(*) from documents) = 0, 'membre lit un dossier réservé');
select t.vrai((select count(*) from acces) = 0, 'membre lit les accès');
select t.vrai((select count(*) from assos) = 1, 'membre voit une asso d''un autre espace');
select t.vrai((select count(*) from profiles) = 3, 'profils hors espace visibles');
select t.refuse('select discord_webhook_url from assos');
select t.refuse('select email from profiles');
select t.refuse($q$update profiles set email = 'x@x.fr'$q$);
select t.vrai(t.nb($q$update membres set role = 'bureau'$q$) = 0, 'membre se promeut bureau');
select t.refuse($q$insert into dossiers (asso_id, nom) values ('a1000000-0000-0000-0000-000000000000', 'x')$q$);

-- Bureau de A1
set test.uid = '00000001-0000-0000-0000-000000000000';
select t.vrai((select count(*) from documents) = 1, 'bureau ne lit pas ses documents');
select t.refuse($q$update assos set espace_id = 'e2000000-0000-0000-0000-000000000000'$q$);
select t.refuse($q$insert into membres (user_id, espace_id, asso_id) values ('00000001-0000-0000-0000-000000000000', 'e2000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000')$q$);
select t.refuse($q$insert into evenements (asso_id, espace_id, titre, debut, fin) values ('a1000000-0000-0000-0000-000000000000', 'e2000000-0000-0000-0000-000000000000', 'x', now(), now() + interval '1h')$q$);
select t.refuse($q$insert into membres (user_id, espace_id, asso_id, role) values ('00000001-0000-0000-0000-000000000000', 'e2000000-0000-0000-0000-000000000000', 'a2000000-0000-0000-0000-000000000000', 'bureau')$q$);
update assos set nom = 'A1 bis' where id = 'a1000000-0000-0000-0000-000000000000';
select t.refuse($q$select match_chunks(array_fill(0, array[1024])::vector, 'a1000000-0000-0000-0000-000000000000', 8, 'bureau')$q$);

-- Admin de E1 : pas de prise de contrôle d'une asso de E2
set test.uid = '00000003-0000-0000-0000-000000000000';
select t.refuse($q$insert into membres (user_id, espace_id, asso_id, role) values ('00000003-0000-0000-0000-000000000000', 'e1000000-0000-0000-0000-000000000000', 'a2000000-0000-0000-0000-000000000000', 'bureau')$q$);
select t.refuse($q$insert into assos (espace_id, nom, slug, type) values ('e2000000-0000-0000-0000-000000000000', 'x', 'x', 'etudiante')$q$);
insert into assos (espace_id, nom, slug, type) values ('e1000000-0000-0000-0000-000000000000', 'A3', 'a3', 'etudiante');

-- Bureau de A2 (autre asso, autre espace)
set test.uid = '00000004-0000-0000-0000-000000000000';
select t.vrai((select count(*) from documents) + (select count(*) from acces) + (select count(*) from membres where asso_id = 'a1000000-0000-0000-0000-000000000000') = 0, 'autre asso lit A1');
select t.vrai(t.nb($q$update assos set nom = 'pirate' where id = 'a1000000-0000-0000-0000-000000000000'$q$) = 0, 'autre asso modifie A1');

reset role;
\o
select 'OK droits';
