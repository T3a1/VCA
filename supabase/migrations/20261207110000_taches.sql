-- T135 : tâches de bureau assignées
create table taches (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  titre text not null check (length(btrim(titre)) between 1 and 200),
  responsable_id uuid references profiles(id) on delete set null,
  echeance date,
  statut text not null default 'a_faire' check (statut in ('a_faire', 'en_cours', 'fait')),
  created_by uuid default auth.uid() references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on taches (asso_id, echeance);
create index on taches (responsable_id);

alter table taches enable row level security;

create policy taches_read on taches for select using (public.can_read_asso(asso_id));
create policy taches_write on taches for all
  using (public.is_bureau(asso_id))
  with check (public.is_bureau(asso_id)
    and (responsable_id is null
         or exists (select 1 from membres m where m.user_id = responsable_id and m.asso_id = taches.asso_id)));

-- Le responsable avance sa tâche sans pouvoir en modifier le reste.
create function public.changer_statut_tache(p_tache uuid, p_statut text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update taches set statut = p_statut
  where id = p_tache
    and (public.is_bureau(asso_id)
         or (responsable_id = auth.uid()
             and exists (select 1 from membres m where m.user_id = auth.uid() and m.asso_id = taches.asso_id)));
  return found;
end;
$$;
revoke execute on function public.changer_statut_tache(uuid, text) from public, anon;
grant execute on function public.changer_statut_tache(uuid, text) to authenticated;
