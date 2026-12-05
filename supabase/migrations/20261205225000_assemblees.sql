-- T130 : assemblées générales (préparation, quorum, PV).
create table assemblees (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  tenue_le date not null,
  lieu text not null,
  ordre_du_jour text not null,
  inscrits int not null check (inscrits > 0),
  quorum_pct int not null default 25 check (quorum_pct between 0 and 100),
  presents int check (presents >= 0),
  decisions text,
  faits text[] not null default '{}'
);
alter table assemblees enable row level security;
create policy assemblees_read on assemblees for select using (public.can_read_asso(asso_id));
create policy assemblees_write on assemblees for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));
