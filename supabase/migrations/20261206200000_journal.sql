-- T122 : journal d'activité (dépôts, suppressions, transferts d'accès).
-- Rempli uniquement par des déclencheurs ; lecture réservée au bureau, aucune écriture par les comptes.
create table journal (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  auteur_id uuid references profiles(id) on delete set null,  -- null = traitement serveur
  action text not null check (action in ('depot', 'suppression', 'transfert')),
  objet text not null,             -- titre du document ou nom du service, au moment de l'action
  cible_id uuid references profiles(id) on delete set null,   -- repreneur d'un accès
  created_at timestamptz not null default now()
);
create index on journal (asso_id, created_at desc);

alter table journal enable row level security;
create policy journal_read on journal for select using (public.is_bureau(asso_id));

create function public.journaliser_document() returns trigger
language plpgsql security definer set search_path = public as $$
declare d documents%rowtype;
begin
  if tg_op = 'DELETE' then d := old; else d := new; end if;
  -- Suppression en cascade d'une asso : elle n'existe déjà plus, rien à consigner.
  insert into journal (asso_id, auteur_id, action, objet)
  select d.asso_id,
         (select id from profiles where id = auth.uid()),
         case when tg_op = 'DELETE' then 'suppression' else 'depot' end,
         d.titre
  where exists (select 1 from assos where id = d.asso_id);
  return null;
end $$;

create trigger documents_journal after insert or delete on documents
  for each row execute function public.journaliser_document();

create function public.journaliser_transfert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into journal (asso_id, auteur_id, action, objet, cible_id)
  values (new.asso_id, (select id from profiles where id = auth.uid()), 'transfert', new.service, new.transfere_a);
  return null;
end $$;

create trigger acces_journal after update on acces
  for each row when (new.transfere_le is distinct from old.transfere_le and new.transfere_a is not null)
  execute function public.journaliser_transfert();
