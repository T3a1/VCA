-- T195 : catégories de notifications que chaque membre ne veut pas voir
create table preferences_notification (
  user_id uuid primary key references profiles(id) on delete cascade,
  masquees text[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table preferences_notification enable row level security;
create policy preferences_notification_own on preferences_notification for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
