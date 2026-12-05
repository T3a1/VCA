-- T133 : retours « utile / inutile » et questions restées sans réponse de l'assistant
create table assistant_retours (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  user_id uuid references profiles(id) on delete set null,
  question text not null,
  reponse text not null default '',
  trouve boolean not null default true,   -- false : aucun extrait pertinent (question sans réponse)
  utile boolean,                           -- retour de l'utilisateur
  created_at timestamptz not null default now()
);
create index on assistant_retours (asso_id, created_at desc);
alter table assistant_retours enable row level security;
-- Écritures par le serveur (service role) après vérification ; lecture réservée au bureau et aux anciens.
create policy assistant_retours_read on assistant_retours for select
  using (public.my_role(asso_id) in ('bureau', 'ancien'));
