-- T113 : inventaire visible dans l'espace (pour emprunter), prêts entre assos. Écriture : bureau propriétaire.
create table materiels (
  id uuid primary key default gen_random_uuid(),
  asso_id uuid not null references assos(id) on delete cascade,
  nom text not null,
  quantite int not null check (quantite > 0),
  unique (id, asso_id)
);
create table prets (
  id uuid primary key default gen_random_uuid(),
  materiel_id uuid not null,
  asso_id uuid not null,
  emprunteur_id uuid not null references assos(id) on delete cascade,
  quantite int not null check (quantite > 0),
  retour_prevu date not null,
  rendu_le date,
  foreign key (materiel_id, asso_id) references materiels (id, asso_id) on delete cascade
);
create function public.controler_pret() returns trigger language plpgsql security definer set search_path = public as $$
declare stock int; sorti int;
begin
  if new.rendu_le is not null then return new; end if;
  select quantite into stock from materiels where id = new.materiel_id for update;
  select coalesce(sum(quantite), 0) into sorti from prets where materiel_id = new.materiel_id and rendu_le is null and id <> new.id;
  if sorti + new.quantite > stock then raise check_violation using message = 'stock insuffisant'; end if;
  if public.asso_espace(new.emprunteur_id) is distinct from public.asso_espace(new.asso_id) then
    raise check_violation using message = 'emprunteur hors espace';
  end if;
  return new;
end $$;
create trigger prets_controle before insert or update on prets for each row execute function public.controler_pret();
alter table materiels enable row level security;
alter table prets enable row level security;
create policy materiels_read on materiels for select using (public.in_espace(public.asso_espace(asso_id)));
create policy materiels_write on materiels for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));
create policy prets_read on prets for select using (public.can_read_asso(asso_id) or public.can_read_asso(emprunteur_id));
create policy prets_write on prets for all using (public.is_bureau(asso_id)) with check (public.is_bureau(asso_id));
