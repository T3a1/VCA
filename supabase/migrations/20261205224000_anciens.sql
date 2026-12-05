-- T124 : annuaire des anciens. Chacun publie lui-même le contact qu'il accepte de partager (les e-mails de compte restent cachés).
create table contacts_anciens (
  user_id uuid not null references profiles(id) on delete cascade,
  asso_id uuid not null references assos(id) on delete cascade,
  contact text not null,
  message text,
  primary key (user_id, asso_id)
);
alter table contacts_anciens enable row level security;
create policy contacts_read on contacts_anciens for select using (public.can_read_asso(asso_id));
create policy contacts_soi on contacts_anciens for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.my_role(asso_id) in ('ancien', 'bureau'));
