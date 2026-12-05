-- T107 : résumé IA de chaque document importé (affiché dans le wiki et les sources)
alter table documents add column if not exists resume text;
