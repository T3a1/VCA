-- T224 : l'auteur d'une dépense ou d'une réunion est celui qui écrit ; on ne peut ni le déclarer ni le changer par l'API.
create function public.fixer_auteur() returns trigger language plpgsql as $$
begin
  -- Sans session (service role, seed), la valeur fournie est conservée.
  if auth.uid() is not null then
    if tg_op = 'INSERT' then new.created_by := auth.uid();
    else new.created_by := old.created_by;
    end if;
  end if;
  return new;
end $$;
create trigger depenses_auteur before insert or update of created_by on depenses
  for each row execute function public.fixer_auteur();
create trigger reunions_auteur before insert or update of created_by on reunions
  for each row execute function public.fixer_auteur();
