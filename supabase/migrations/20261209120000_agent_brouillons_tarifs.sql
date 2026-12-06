-- T281 : l'historique des agents accepte aussi l'action « tarifs » (sans effet si agent_brouillons n'existe pas encore).
do $$
begin
  if to_regclass('public.agent_brouillons') is not null then
    alter table agent_brouillons drop constraint if exists agent_brouillons_action_check;
    alter table agent_brouillons add constraint agent_brouillons_action_check
      check (action in ('subvention', 'billetterie', 'tarifs', 'post', 'reunion', 'retroplanning', 'sponsoring', 'tache', 'annonce'));
  end if;
end $$;
