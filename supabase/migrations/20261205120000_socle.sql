-- Passation : schéma socle (T02)
-- Espaces > assos > membres (rôles), cloud, mémoire (pgvector), wiki, événements,
-- obligations, passations, accès à transmettre. Jamais de mot de passe stocké.

create extension if not exists vector;

-- ===== Types =====
create type espace_type as enum ('ecole', 'ville', 'federation');
create type asso_type as enum ('etudiante', 'sportive', 'quartier', 'culturelle', 'caritative');
create type member_role as enum ('admin_espace', 'bureau', 'ancien', 'membre');
create type source_type as enum ('pdf', 'docx', 'md', 'txt', 'discord', 'whatsapp', 'note');
create type wiki_categorie as enum ('procedure', 'contact', 'partenaire', 'decision');
create type passation_statut as enum ('en_cours', 'terminee');

-- ===== Socle =====
create table espaces (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  slug text not null unique,
  type espace_type not null,
  description text,
  created_at timestamptz not null default now()
);

create table assos (
  id uuid primary key default gen_random_uuid(),
  espace_id uuid not null references espaces(id) on delete cascade,
  nom text not null,
  slug text not null,
  type asso_type not null,
  description text,
  logo_url text,
  discord_webhook_url text,       -- lu côté serveur uniquement
  discord_guild_id text,
  created_at timestamptz not null default now(),
  unique (espace_id, slug)
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nom text not null default '',
  email text,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- Un membre = un user dans une asso (asso_id null => admin de l'espace)
create table membres (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  espace_id uuid not null references espaces(id) on delete cascade,
  asso_id uuid references assos(id) on delete cascade,
  role member_role not null default 'membre',
  poste text,                      -- president, tresorier, secretaire, respo_event, ...
  mandat_debut date,
  mandat_fin date,
  created_at timestamptz not null default now(),
  check ((role = 'admin_espace') = (asso_id is null))
);
create unique index membres_unique on membres (user_id, espace_id, coalesce(asso_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index on membres (asso_id);

-- ===== Cloud de passation =====
create table dossiers (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  nom text not null,
  poste text,                      -- dossier lié à un poste (null = commun)
  roles_lecture member_role[] not null default '{bureau,ancien}',
  created_at timestamptz not null default now()
);

create table documents (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  dossier_id uuid references dossiers(id) on delete set null,
  titre text not null,
  source source_type not null,
  storage_path text,               -- bucket 'docs'
  contenu text,                    -- texte DÉJÀ masqué
  masked_count int not null default 0,
  date_doc date,
  uploaded_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on documents (asso_id);

create table chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  asso_id uuid not null references assos(id) on delete cascade,
  position int not null default 0,
  contenu text not null,
  embedding vector(1024)
);
create index on chunks (asso_id);
create index on chunks using hnsw (embedding vector_cosine_ops);

-- Accès à transmettre : service + détenteur, JAMAIS le secret
create table acces (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  service text not null,           -- ex: banque, Instagram, HelloAsso
  description text,
  url text,
  poste text,
  detenteur_id uuid references profiles(id) on delete set null,
  transfere_a uuid references profiles(id) on delete set null,
  transfere_le timestamptz,
  created_at timestamptz not null default now()
);

-- ===== Wiki =====
create table wiki_fiches (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  categorie wiki_categorie not null,
  titre text not null,
  contenu text not null default '',   -- markdown
  sources uuid[] not null default '{}', -- documents.id
  genere_par_ia boolean not null default true,
  updated_by uuid references profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index on wiki_fiches (asso_id, categorie);

-- ===== Événements =====
create table evenements (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  espace_id uuid not null references espaces(id) on delete cascade,
  titre text not null,
  description text,
  lieu text,
  debut timestamptz not null,
  fin timestamptz not null,
  discord_message_id text,
  discord_event_id text,
  publie_le timestamptz,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (fin > debut)
);
create index on evenements (espace_id, debut);

create table rappels (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references evenements(id) on delete cascade,
  delai text not null check (delai in ('J-7', 'J-1')),
  canal text not null check (canal in ('email', 'discord')),
  envoye_le timestamptz,
  unique (evenement_id, delai, canal)
);

-- ===== Obligations =====
create table obligations (
  id uuid primary key default gen_random_uuid(),
  type_asso asso_type,             -- null = toutes
  titre text not null,             -- AG, déclaration préfecture, assurance...
  description text,
  mois int check (mois between 1 and 12),
  recurrence text not null default 'annuelle'
);

create table obligations_asso (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  obligation_id uuid references obligations(id) on delete set null,
  titre text not null,
  echeance date not null,
  fait boolean not null default false,
  unique (asso_id, obligation_id, echeance)
);

-- ===== Passations =====
create table passations (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  poste text not null,
  sortant_id uuid references profiles(id) on delete set null,
  entrant_id uuid references profiles(id) on delete set null,
  statut passation_statut not null default 'en_cours',
  checklist jsonb not null default '[]',   -- [{label, fait}]
  entretien jsonb not null default '[]',   -- [{role:'assistant'|'user', content}]
  fiche_poste text,                        -- markdown
  infos_a_transmettre text,                -- markdown
  created_at timestamptz not null default now(),
  cloturee_le timestamptz
);
create index on passations (asso_id);

-- ===== Profil auto à l'inscription =====
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, nom)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'nom', split_part(new.email, '@', 1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===== Helpers RLS (security definer pour éviter la récursion) =====
create function public.my_role(p_asso uuid) returns member_role
language sql stable security definer set search_path = public as $$
  select role from membres where user_id = auth.uid() and asso_id = p_asso limit 1
$$;

create function public.in_espace(p_espace uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from membres where user_id = auth.uid() and espace_id = p_espace)
$$;

create function public.is_espace_admin(p_espace uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from membres where user_id = auth.uid() and espace_id = p_espace and role = 'admin_espace')
$$;

create function public.asso_espace(p_asso uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select espace_id from assos where id = p_asso
$$;

-- membre de l'asso (tout rôle) ou admin de son espace
create function public.can_read_asso(p_asso uuid) returns boolean
language sql stable as $$
  select public.my_role(p_asso) is not null or public.is_espace_admin(public.asso_espace(p_asso))
$$;

create function public.is_bureau(p_asso uuid) returns boolean
language sql stable as $$
  select public.my_role(p_asso) = 'bureau'
$$;

-- ===== RLS =====
alter table espaces enable row level security;
alter table assos enable row level security;
alter table profiles enable row level security;
alter table membres enable row level security;
alter table dossiers enable row level security;
alter table documents enable row level security;
alter table chunks enable row level security;
alter table acces enable row level security;
alter table wiki_fiches enable row level security;
alter table evenements enable row level security;
alter table rappels enable row level security;
alter table obligations enable row level security;
alter table obligations_asso enable row level security;
alter table passations enable row level security;

-- Espace : visible par ses membres (annuaire), géré par son admin
create policy espaces_read on espaces for select using (public.in_espace(id));
create policy espaces_admin on espaces for update using (public.is_espace_admin(id));

create policy assos_read on assos for select using (public.in_espace(espace_id));
create policy assos_admin on assos for all using (public.is_espace_admin(espace_id)) with check (public.is_espace_admin(espace_id));
create policy assos_bureau on assos for update using (public.is_bureau(id));

create policy profiles_read on profiles for select using (auth.uid() is not null);
create policy profiles_self on profiles for update using (id = auth.uid());

create policy membres_read on membres for select using (public.in_espace(espace_id));
create policy membres_bureau on membres for all
  using (public.is_bureau(asso_id) or public.is_espace_admin(espace_id))
  with check (public.is_bureau(asso_id) or public.is_espace_admin(espace_id));

-- Dossiers : lecture selon roles_lecture, écriture bureau
create policy dossiers_read on dossiers for select
  using (public.my_role(asso_id) = any (roles_lecture) or public.is_bureau(asso_id));
create policy dossiers_write on dossiers for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));

create policy documents_read on documents for select using (
  public.is_bureau(asso_id)
  or (public.can_read_asso(asso_id) and (dossier_id is null
      or exists (select 1 from dossiers d where d.id = dossier_id and public.my_role(asso_id) = any (d.roles_lecture))))
);
create policy documents_write on documents for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));

create policy chunks_read on chunks for select using (public.can_read_asso(asso_id));
create policy chunks_write on chunks for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));

create policy acces_read on acces for select using (public.my_role(asso_id) in ('bureau', 'ancien'));
create policy acces_write on acces for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));

create policy wiki_read on wiki_fiches for select using (public.can_read_asso(asso_id));
create policy wiki_write on wiki_fiches for all
  using (public.my_role(asso_id) in ('bureau', 'ancien'))
  with check (public.my_role(asso_id) in ('bureau', 'ancien'));

-- Événements : visibles dans tout l'espace (calendrier partagé), écrits par le bureau
create policy evenements_read on evenements for select using (public.in_espace(espace_id));
create policy evenements_write on evenements for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));

create policy rappels_read on rappels for select
  using (exists (select 1 from evenements e where e.id = evenement_id and public.can_read_asso(e.asso_id)));

create policy obligations_read on obligations for select using (auth.uid() is not null);

create policy obl_asso_read on obligations_asso for select using (public.can_read_asso(asso_id));
create policy obl_asso_write on obligations_asso for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));

create policy passations_read on passations for select
  using (public.my_role(asso_id) in ('bureau', 'ancien') or public.is_espace_admin(public.asso_espace(asso_id)));
create policy passations_write on passations for all
  using (public.my_role(asso_id) in ('bureau', 'ancien'))
  with check (public.my_role(asso_id) in ('bureau', 'ancien'));

-- ===== Recherche vectorielle (RAG) =====
create function public.match_chunks(query_embedding vector(1024), p_asso_id uuid, match_count int default 8)
returns table (id uuid, document_id uuid, titre text, contenu text, similarity float)
language sql stable as $$
  select c.id, c.document_id, d.titre, c.contenu, 1 - (c.embedding <=> query_embedding) as similarity
  from chunks c join documents d on d.id = c.document_id
  where c.asso_id = p_asso_id and c.embedding is not null
  order by c.embedding <=> query_embedding
  limit match_count
$$;

-- ===== Storage : bucket privé des documents (accès via service role côté serveur) =====
insert into storage.buckets (id, name, public) values ('docs', 'docs', false)
on conflict (id) do nothing;
