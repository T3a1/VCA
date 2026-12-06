-- T250 : compte rendu partagé en direct pendant la réunion. Une ligne = une note, une décision ou une action.
create table reunion_notes_live (
  id uuid primary key default gen_random_uuid(),
  reunion_id uuid not null references reunions(id) on delete cascade,
  auteur_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  genre text not null default 'note' check (genre in ('note', 'decision', 'action')),
  contenu text not null check (length(btrim(contenu)) between 1 and 1000),
  created_at timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
create index on reunion_notes_live (reunion_id, created_at);

alter table reunion_notes_live enable row level security;
create policy reunion_notes_live_read on reunion_notes_live for select
  using (exists (select 1 from reunions r where r.id = reunion_id and public.can_read_asso(r.asso_id)));
create policy reunion_notes_live_insert on reunion_notes_live for insert
  with check (auteur_id = auth.uid() and exists (select 1 from reunions r where r.id = reunion_id and public.can_read_asso(r.asso_id)));
-- Chacun corrige ses lignes ; le bureau peut corriger ou retirer toutes les lignes.
create policy reunion_notes_live_update on reunion_notes_live for update
  using (auteur_id = auth.uid() or exists (select 1 from reunions r where r.id = reunion_id and public.is_bureau(r.asso_id)))
  with check (exists (select 1 from reunions r where r.id = reunion_id and public.can_read_asso(r.asso_id)));
create policy reunion_notes_live_delete on reunion_notes_live for delete
  using (auteur_id = auth.uid() or exists (select 1 from reunions r where r.id = reunion_id and public.is_bureau(r.asso_id)));
