
# Flora Web
## Executar o Flora Web

Abra a pasta do projeto no VS Code e inicie o Live Preview pelo arquivo `index.html`. Outra opção, com Python instalado, é executar na raiz:

```sh
python -m http.server 8000
```

Abra http://localhost:8000/ e mantenha o terminal aberto. Para publicar, sirva os arquivos da raiz como site estático via HTTPS. O navegador acessa o Supabase diretamente e precisa de internet para carregar as bibliotecas e o mapa.

### Configurar outro projeto Supabase

1. Em um projeto novo, execute `banco/floraweb-banco.sql` no SQL Editor. Ele cria as tabelas, os gatilhos e as políticas de acesso. Em um banco já utilizado, confira o esquema e aplique somente as alterações necessárias.
2. Em `assets/js/sessao.js`, configure `url` com a URL do projeto e `chave` com a chave pública (publishable). Esse arquivo é entregue ao navegador.
3. Habilite o login por e-mail no Supabase Auth. Configure a Site URL e autorize o retorno para `perfil.html` no endereço utilizado, por exemplo `http://localhost:8000/perfil.html`. Confirme o e-mail após o cadastro se essa opção estiver ativa.

### Verificar

Na raiz, execute `node scripts/validar-templates.mjs` para verificar as interpolações Vue. Para conferir a integração, entre com uma conta, registre um ponto no mapa e recarregue a página Gestão em outro navegador. O registro público deve aparecer na lista.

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
