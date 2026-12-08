-- Aplicar uma vez após floraweb-banco.sql. Não altera registros existentes.
begin;
create role floraweb_api login nosuperuser nocreatedb nocreaterole nobypassrls;
grant usage on schema public, auth to floraweb_api;
grant execute on function auth.uid() to floraweb_api;
grant select, update (nome, bairro) on public.perfis to floraweb_api;
grant select, insert (autor_id, nome, categoria, observacao, latitude, longitude),
      update (situacao, andamento, prioridade) on public.registros_mapa to floraweb_api;
grant select, insert (autor_id, autor_nome, titulo, texto, categoria) on public.publicacoes to floraweb_api;
grant select, insert (autor_id, autor_nome, publicacao_id, texto) on public.comentarios to floraweb_api;
grant select, insert (autor_id, publicacao_id), delete on public.curtidas to floraweb_api;
grant usage on sequence public.registros_mapa_id_seq, public.publicacoes_id_seq, public.comentarios_id_seq to floraweb_api;

create policy api_perfil_leitura on public.perfis for select to floraweb_api using (id = (select auth.uid()));
create policy api_perfil_edicao on public.perfis for update to floraweb_api
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy api_mapa_leitura on public.registros_mapa for select to floraweb_api
  using (situacao = 'Publicado' or autor_id = (select auth.uid()) or current_setting('flora.admin', true) = '1');
create policy api_mapa_criacao on public.registros_mapa for insert to floraweb_api
  with check (autor_id = (select auth.uid()) and situacao = 'Publicado');
create policy api_mapa_edicao on public.registros_mapa for update to floraweb_api
  using (current_setting('flora.admin', true) = '1') with check (current_setting('flora.admin', true) = '1');
-- As políticas de leitura pública das três tabelas da comunidade já estão no esquema base.
create policy api_publicar on public.publicacoes for insert to floraweb_api with check (autor_id = (select auth.uid()));
create policy api_comentar on public.comentarios for insert to floraweb_api with check (autor_id = (select auth.uid()));
create policy api_curtir on public.curtidas for insert to floraweb_api with check (autor_id = (select auth.uid()));
create policy api_descurtir on public.curtidas for delete to floraweb_api using (autor_id = (select auth.uid()));
commit;
