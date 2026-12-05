-- T93 : checklist d'organisation par événement (responsables et échéances)
create table evenement_actions (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references evenements(id) on delete cascade,
  libelle text not null check (length(libelle) between 1 and 200),
  responsable_id uuid references profiles(id) on delete set null,
  echeance date,
  fait boolean not null default false,
  created_at timestamptz not null default now()
);
create index on evenement_actions (evenement_id, echeance);

alter table evenement_actions enable row level security;

create policy evenement_actions_read on evenement_actions for select
  using (exists (select 1 from evenements e where e.id = evenement_id and public.can_read_asso(e.asso_id)));

-- Écriture réservée au bureau ; le responsable doit appartenir à l'asso de l'événement.
create policy evenement_actions_write on evenement_actions for all
  using (exists (select 1 from evenements e where e.id = evenement_id and public.is_bureau(e.asso_id)))
  with check (exists (
    select 1 from evenements e
    where e.id = evenement_id
      and public.is_bureau(e.asso_id)
      and (responsable_id is null
           or exists (select 1 from membres m where m.user_id = responsable_id and m.asso_id = e.asso_id))
  ));
