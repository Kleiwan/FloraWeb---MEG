begin;

create table public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 1 and 60),
  bairro text not null default 'Potengi · Natal, RN'
    check (char_length(btrim(bairro)) between 1 and 80)
);

alter table public.perfis enable row level security;
revoke all on public.perfis from public, anon, authenticated;
grant select, update (nome, bairro) on public.perfis to authenticated;

create policy "Ler o próprio perfil" on public.perfis
  for select to authenticated using ((select auth.uid()) = id);

create policy "Editar o próprio perfil" on public.perfis
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create function public.criar_perfil_floraweb()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'nome'), 60), ''), 'Morador do Potengi'));
  return new;
end;
$$;

revoke all on function public.criar_perfil_floraweb() from public, anon, authenticated;

create trigger criar_perfil_apos_cadastro
  after insert on auth.users for each row execute function public.criar_perfil_floraweb();

insert into public.perfis (id, nome)
select id, coalesce(nullif(left(btrim(raw_user_meta_data ->> 'nome'), 60), ''), 'Morador do Potengi')
from auth.users on conflict (id) do nothing;

create table public.registros_mapa (
  id bigint generated always as identity primary key,
  autor_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 1 and 100),
  categoria text not null check (categoria in ('Área verde', 'Plantio', 'Manutenção')),
  observacao text not null check (char_length(btrim(observacao)) between 1 and 500),
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  situacao text not null default 'Publicado' check (situacao in ('Pendente', 'Publicado', 'Oculto')),
  criado_em timestamptz not null default now(),
  check ((latitude is null) = (longitude is null))
);

alter table public.registros_mapa enable row level security;
revoke all on public.registros_mapa from public, anon, authenticated;
grant select (id, nome, categoria, observacao, latitude, longitude, situacao, criado_em)
  on public.registros_mapa to anon, authenticated;
grant select (autor_id), insert (nome, categoria, observacao, latitude, longitude)
  on public.registros_mapa to authenticated;

create policy "Ver pontos publicados ou próprios" on public.registros_mapa
  for select to anon, authenticated
  using (situacao = 'Publicado' or autor_id = (select auth.uid()));

create policy "Cadastrar ponto próprio publicado" on public.registros_mapa
  for insert to authenticated
  with check (autor_id = (select auth.uid()) and situacao = 'Publicado');
create index registros_mapa_por_autor on public.registros_mapa (autor_id);
create index registros_mapa_por_situacao on public.registros_mapa (situacao);

alter table public.registros_mapa
  add column prioridade text not null default 'A definir'
    check (prioridade in ('A definir','Baixa','Média','Alta')),
  add column andamento text not null default 'Pendente'
    check (andamento in ('Pendente','Em avaliação','Em andamento','Concluído'));
grant select (prioridade, andamento) on public.registros_mapa to anon, authenticated;
grant update (nome, categoria, observacao, latitude, longitude, prioridade, andamento), delete
  on public.registros_mapa to authenticated;

create policy "Editar registros próprios" on public.registros_mapa
  for update to authenticated
  using (autor_id = (select auth.uid()))
  with check (autor_id = (select auth.uid()));

create policy "Excluir registros próprios" on public.registros_mapa
  for delete to authenticated
  using (autor_id = (select auth.uid()));

create table public.publicacoes (
  id bigint generated always as identity primary key,
  autor_id uuid not null default auth.uid() references auth.users on delete cascade,
  autor_nome text not null,
  categoria text not null check (categoria in ('Arborização','Dúvidas')),
  titulo text not null check (length(trim(titulo)) between 1 and 120),
  texto text not null check (length(trim(texto)) between 1 and 4000),
  criado_em timestamptz not null default now()
);

create table public.comentarios (
  id bigint generated always as identity primary key,
  publicacao_id bigint not null references public.publicacoes on delete cascade,
  autor_id uuid not null default auth.uid() references auth.users on delete cascade,
  autor_nome text not null,
  texto text not null check (length(trim(texto)) between 1 and 1000),
  criado_em timestamptz not null default now()
);
create table public.curtidas (
  publicacao_id bigint references public.publicacoes on delete cascade,
  autor_id uuid not null default auth.uid() references auth.users on delete cascade,
  primary key (publicacao_id, autor_id)
);

create function public.autoria_comunidade() returns trigger
language plpgsql set search_path = '' as $$
begin
  select nome into strict new.autor_nome from public.perfis where id = new.autor_id;
  return new;
end;
$$;
create trigger autoria_publicacao before insert on public.publicacoes
for each row execute function public.autoria_comunidade();
create trigger autoria_comentario before insert on public.comentarios
for each row execute function public.autoria_comunidade();

alter table public.publicacoes enable row level security;
alter table public.comentarios enable row level security;
alter table public.curtidas enable row level security;
revoke all on public.publicacoes, public.comentarios, public.curtidas from public, anon, authenticated;
grant select on public.publicacoes, public.comentarios, public.curtidas to anon, authenticated;
grant insert (titulo,texto,categoria) on public.publicacoes to authenticated;
grant insert (publicacao_id,texto) on public.comentarios to authenticated;
grant insert (publicacao_id), delete on public.curtidas to authenticated;

create policy leitura on public.publicacoes for select using (true);
create policy leitura on public.comentarios for select using (true);
create policy leitura on public.curtidas for select using (true);
create policy publicar on public.publicacoes for insert to authenticated with check (autor_id = (select auth.uid()));
create policy comentar on public.comentarios for insert to authenticated with check (autor_id = (select auth.uid()));
create policy curtir on public.curtidas for insert to authenticated with check (autor_id = (select auth.uid()));
create policy descurtir on public.curtidas for delete to authenticated using (autor_id = (select auth.uid()));
create index on public.publicacoes (autor_id);
create index on public.comentarios (publicacao_id, id);
create index on public.publicacoes (criado_em desc, id desc);
-- Editar e excluir publicações (somente o autor)
grant update (titulo, texto, categoria), delete on public.publicacoes to authenticated;
create policy editar_proprias on public.publicacoes for update to authenticated
  using (autor_id = (select auth.uid())) with check (autor_id = (select auth.uid()));
create policy excluir_proprias on public.publicacoes for delete to authenticated
  using (autor_id = (select auth.uid()));
commit;