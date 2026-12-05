-- T156 : annonces de l'espace, lues par tous ses membres, publiées par l'admin d'espace.
create table annonces (
  id uuid primary key default gen_random_uuid(),
  espace_id uuid not null references espaces(id) on delete cascade,
  titre text not null check (length(btrim(titre)) between 1 and 200),
  message text not null check (length(btrim(message)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on annonces (espace_id, created_at desc);
alter table annonces enable row level security;
create policy annonces_read on annonces for select using (public.in_espace(espace_id));
create policy annonces_write on annonces for all
  using (public.is_espace_admin(espace_id))
  with check (public.is_espace_admin(espace_id));
