-- T241 : extensions (services externes) branchées par asso.
-- Réglages visibles des membres dans asso_extensions ; secrets (webhooks, jetons) dans une table
-- sans aucune politique : seul le serveur (service role) y accède, jamais le navigateur.
create table asso_extensions (
  asso_id uuid not null references assos(id) on delete cascade,
  extension_id text not null check (extension_id ~ '^[a-z][a-z0-9-]{0,39}$'),
  actif boolean not null default true,
  config jsonb not null default '{}',
  secrets_definis text[] not null default '{}',   -- noms des secrets enregistrés, jamais leur valeur
  maj_le timestamptz not null default now(),
  maj_par uuid default auth.uid() references profiles(id) on delete set null,
  primary key (asso_id, extension_id)
);

alter table asso_extensions enable row level security;
create policy asso_extensions_read on asso_extensions for select using (public.can_read_asso(asso_id));
create policy asso_extensions_write on asso_extensions for all
  using (public.is_bureau(asso_id) or public.is_espace_admin(public.asso_espace(asso_id)))
  with check (public.is_bureau(asso_id) or public.is_espace_admin(public.asso_espace(asso_id)));

create table asso_extension_secrets (
  asso_id uuid not null,
  extension_id text not null,
  secrets jsonb not null default '{}',
  primary key (asso_id, extension_id),
  foreign key (asso_id, extension_id) references asso_extensions (asso_id, extension_id) on delete cascade
);
-- RLS activée sans politique : refus pour anon et authenticated, le service role la contourne.
alter table asso_extension_secrets enable row level security;
revoke all on asso_extension_secrets from anon, authenticated;
