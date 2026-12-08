
# Flora Web
## Executar a versão com banco compartilhado

O servidor Node entrega as páginas e a API na mesma origem. Use Node 22.9 ou superior. Os scripts do navegador carregam somente a URL do projeto Supabase e sua chave pública. A conexão do PostgreSQL fica em `backend/.env`.

1. Em um projeto Supabase novo, execute `banco/floraweb-banco.sql` pelo SQL Editor. Se o banco já estiver em uso, confira se as cinco tabelas, colunas, índices, triggers e políticas do arquivo base já existem. Aplique somente as diferenças necessárias. Não reexecute o arquivo base sobre as tabelas existentes.
2. Aplique `banco/002-api.sql` uma vez. Ele cria o login restrito `floraweb_api` e suas permissões, sem alterar dados. Defina a senha desse login em uma conexão administrativa segura (em psql, use `\password floraweb_api`).
3. Copie `backend/.env.example` para `backend/.env`. Em `DATABASE_URL`, use o host do seu PostgreSQL e o login restrito com senha codificada para URL. Em `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`, configure a URL do mesmo projeto e a chave publicável (ou a chave legada anon). `PORT` tem valor padrão 3001.
4. No Supabase Auth, habilite o provedor de e-mail, defina a Site URL e permita a URL de retorno da página de perfil, por exemplo `http://localhost:3001/perfil.html`. O cadastro respeita a configuração de confirmação de e-mail do projeto.
5. No terminal, execute:

```sh
cd backend
npm install
npm run db:validar
npm run db:gerar
npm start
```

Abra **http://localhost:3001/**. Para acessar em outro dispositivo, utilize o mesmo site servido por HTTPS e configure o retorno de autenticação para essa origem. A Home, o fórum, o mapa e a gestão consultam a API ao abrir. O login pode manter a sessão entre visitas com “lembrar”. Os dados antigos do navegador ficam fora da importação.

A tabela `registros_mapa` guarda visibilidade em `situacao`, progresso em `andamento` e coordenadas em `latitude/longitude`. O cliente recebe `lat/lng`. Para moderação, `PATCH /api/locais/{id}` aceita `situacao`, `andamento` e `prioridade` somente quando o administrador do Supabase atribui `app_metadata.flora_admin = true` à conta. As rotas protegidas recebem `Authorization: Bearer <access_token>`. O perfil é acessível somente em `/api/perfil` para o próprio usuário. Os IDs numéricos são strings no JSON.

### Verificação

- Em `backend`, `npm test` exercita as regras das rotas com persistência simulada e o redirecionamento do perfil.
- Na raiz, `node scripts/validar-templates.mjs` verifica as interpolações Vue.
- Em homologação, inicie a API com o banco configurado e prepare duas contas confirmadas e distintas. Configure `FLORA_TEST_URL`, `FLORA_TEST_A_EMAIL`, `FLORA_TEST_A_SENHA`, `FLORA_TEST_B_EMAIL` e `FLORA_TEST_B_SENHA` no ambiente local do teste. Em `backend`, execute `npx playwright install chromium` e `npm run test:e2e`. O teste abre três contextos de navegador isolados e cria registros identificados como “Teste de integração” com data e hora. Execute-o somente em um banco de testes. O teste não apaga dados.

## Estudo de caso e modelagem conceitual de dados

### 1. Estudo de caso

O Flora Web é uma plataforma web voltada ao planejamento, monitoramento e incentivo à arborização urbana no bairro Potengi, localizado na Zona Norte de Natal/RN. Seu objetivo é identificar áreas que necessitam de intervenções ambientais, auxiliar na escolha de espécies adequadas e promover a participação comunitária.

Os usuários poderão realizar seu cadastro, manter um perfil individual e registrar locais com necessidades de arborização, como ausência de árvores, vegetação em condições inadequadas ou necessidade de manutenção. Cada local será identificado por coordenadas geográficas, logradouro e características ambientais. Um mesmo local poderá receber diversos registros de diferentes usuários.

A plataforma contará com um catálogo de espécies vegetais. Com base nas características dos locais e das espécies, poderão ser realizadas recomendações de plantio. Um local poderá receber recomendações de várias espécies, e uma espécie poderá ser recomendada para diversos locais.

As árvores existentes ou plantadas poderão ser cadastradas individualmente, associadas a uma espécie e a um local. Cada árvore poderá possuir um histórico de manutenções, como poda, irrigação e tratamento fitossanitário.

O fórum permitirá criar publicações, compartilhar experiências, apresentar sugestões e discutir problemas de arborização. As publicações serão organizadas por categorias e poderão receber comentários e curtidas.

O diagnóstico territorial apresentará indicadores obtidos a partir dos dados disponíveis, integrando o planejamento ambiental, a gestão da arborização e a participação comunitária.

### 2. Modelo conceitual

O DER utiliza a notação de Chen: retângulos representam entidades, elipses representam atributos, losangos representam relacionamentos e cardinalidades indicam a participação das entidades. Os atributos identificadores são tradicionalmente sublinhados. Não são definidos tipos de dados, chaves estrangeiras ou tabelas nesta etapa.

### 3. Entidades e atributos

**Usuário** — Participantes da plataforma. Atributos: Identificador, nome, e-mail, senha, foto de perfil, biografia, tipo de usuário, data de cadastro.

**Local** — Pontos geográficos do Potengi. Atributos: Identificador, nome, logradouro, latitude, longitude, tipo de ambiente, espaço disponível, presença de fiação, tipo de solo.

**Registro** — Problemas e necessidades identificados. Atributos: Identificador, título, descrição, tipo de problema, fotografia, prioridade, status, data do registro.

**Espécie** — Espécies vegetais do catálogo. Atributos: Identificador, nome popular, nome científico, descrição, origem, porte, tipo de raiz, necessidade hídrica, tipo de solo, imagem.

**Árvore** — Exemplares arbóreos individuais. Atributos: Identificador, data de plantio, altura, estado fitossanitário, fotografia, status.

**Manutenção** — Intervenções nas árvores. Atributos: Identificador, tipo de manutenção, descrição, data prevista, data de realização, status.

**Publicação** — Tópicos do fórum. Atributos: Identificador, título, conteúdo, imagem, data de publicação, status.

**Comentário** — Respostas às publicações. Atributos: Identificador, conteúdo, data do comentário.

**Categoria** — Organização dos assuntos do fórum. Atributos: Identificador, nome, descrição.

### 4. Relacionamentos e cardinalidades

| Entidade A | Relacionamento | Entidade B | Cardinalidade |
|---|---|---|---|
| Usuário | Realiza | Registro | 1:N |
| Local | Recebe | Registro | 1:N |
| Local | Possui | Árvore | 1:N |
| Espécie | Classifica | Árvore | 1:N |
| Local | Recomenda-se | Espécie | N:N |
| Árvore | Recebe | Manutenção | 1:N |
| Usuário | Cria | Publicação | 1:N |
| Categoria | Classifica | Publicação | 1:N |
| Usuário | Escreve | Comentário | 1:N |
| Publicação | Recebe | Comentário | 1:N |
| Usuário | Curte | Publicação | N:N |

### 5. Relacionamentos com atributos próprios

**Recomendação:** justificativa, nível de adequação e data da recomendação.

**Curtida:** data da curtida.


Essas interações são representadas como relacionamentos N:N com atributos próprios, pois não necessitam de identidade independente no escopo conceitual atual.

### 6. Decisões de modelagem

O mapa interativo, o diagnóstico territorial e o perfil não constituem entidades independentes, pois utilizam informações das entidades existentes. O modelo possui nove entidades e doze relacionamentos e permanece exclusivamente na etapa conceitual.


## Validação dos templates Vue

Na raiz do projeto, execute `node scripts/validar-templates.mjs` para verificar a sintaxe das interpolações `{{ ... }}`. Para executar a checagem automaticamente antes de cada commit, configure o clone uma vez com `git config core.hooksPath .githooks`. O hook verifica o conteúdo preparado para o commit.
