-- T277 : brouillons des agents IA et actions exécutées depuis l'assistant, avec historique privé à chaque membre.
create table agent_brouillons (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  evenement_id uuid references evenements(id) on delete cascade,
  source text not null check (source in ('agent', 'assistant')),
  action text not null check (action in ('subvention', 'billetterie', 'post', 'reunion', 'retroplanning', 'sponsoring', 'tache', 'annonce')),
  statut text not null default 'brouillon' check (statut in ('brouillon', 'confirme', 'annule')),
  contenu jsonb not null check (jsonb_typeof(contenu) = 'object' and pg_column_size(contenu) < 20000),
  resultat text check (length(resultat) <= 300),
  href text check (length(href) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on agent_brouillons (user_id, asso_id, created_at desc);
alter table agent_brouillons enable row level security;
-- Chacun ne voit et ne modifie que ses brouillons, dans une asso qu'il peut encore lire.
create policy agent_brouillons_own on agent_brouillons for all
  using (user_id = auth.uid() and public.can_read_asso(asso_id))
  with check (user_id = auth.uid() and public.can_read_asso(asso_id));
