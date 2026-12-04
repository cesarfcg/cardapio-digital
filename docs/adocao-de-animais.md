# Projeto: Adoção de Animais

Um abrigo divulga os animais disponíveis e recebe pedidos de adoção. Os adotantes preenchem um formulário e acompanham o pedido. O **administrador** do abrigo cadastra os animais e analisa os pedidos.

## 1. Objetivo

Construir a API REST (Django REST Framework) e o app web (React) descritos neste documento. Os requisitos comuns a todos os projetos (autenticação, permissões, paginação, telas E1 a E4, erros) estão no `README.md`.

## 2. Perfis de usuário

| Perfil | Como é identificado | O que faz |
|--------|---------------------|-----------|
| Visitante | sem login | conhece os animais e as histórias de adoção |
| Adotante | usuário comum | envia e cancela pedidos de adoção; publica a história após adotar |
| Administrador | `is_staff` | gerencia os animais; analisa, aprova e recusa pedidos |

## 3. Modelos

### Animal

| Campo | Tipo | Regras |
|-------|------|--------|
| `nome` | texto (50) | obrigatório |
| `especie` | escolha | `cachorro`, `gato`, `outro` |
| `sexo` | escolha | `macho`, `femea` |
| `porte` | escolha | `pequeno`, `medio`, `grande` |
| `nascimento_aproximado` | data | obrigatório |
| `idade` | calculado (somente leitura) | texto, ex.: "2 anos" ou "5 meses" |
| `castrado`, `vacinado` | booleanos | padrão `false` |
| `temperamento` | texto (200) | opcional (ex.: "brincalhão, se dá bem com crianças") |
| `historia` | texto longo | obrigatório |
| `foto` | imagem | obrigatória |
| `status` | escolha | `disponivel`, `em_processo`, `adotado` (somente leitura, muda pelas ações do pedido) |
| `chegada` | data | data em que chegou ao abrigo |

### PedidoAdocao

| Campo | Tipo | Regras |
|-------|------|--------|
| `adotante` | FK → User | o usuário logado (somente leitura) |
| `animal` | FK → Animal | obrigatório |
| `telefone` | texto (20) | obrigatório |
| `tipo_moradia` | escolha | `casa_com_quintal`, `casa_sem_quintal`, `apartamento` |
| `outros_animais` | booleano | obrigatório |
| `todos_concordam` | booleano | todos na casa concordam; precisa ser `true` |
| `motivacao` | texto longo | obrigatório, mínimo 50 caracteres |
| `status` | escolha | `enviado`, `em_analise`, `aprovado`, `recusado`, `cancelado` (somente leitura) |
| `resposta` | texto longo | mensagem do abrigo ao aprovar ou recusar |
| `criado_em` | data e hora | automático |

### Historia

| Campo | Tipo | Regras |
|-------|------|--------|
| `pedido` | OneToOne → PedidoAdocao | pedido `aprovado` do próprio adotante |
| `texto` | texto longo | obrigatório |
| `foto` | imagem | obrigatória (o animal no novo lar) |
| `criada_em` | data e hora | automático |

## 4. Regras de negócio

- **Disponibilidade:** só animais `disponivel` ou `em_processo` recebem pedidos;
- **Um por animal:** o adotante tem no máximo um pedido ativo (`enviado` ou `em_analise`) por animal, e no máximo 3 ativos no total;
- **Em processo:** quando um pedido passa para `em_analise`, o animal vai para `em_processo`;
- **Aprovação:** aprovar um pedido deixa o animal `adotado` e recusa automaticamente os outros pedidos ativos dele, com a resposta "O animal foi adotado por outra família";
- **Volta:** se o pedido `em_analise` for recusado ou cancelado e não houver outro em análise, o animal volta para `disponivel`;
- **História:** uma por pedido aprovado, só pelo adotante.

## 5. Endpoints

| Método | Endpoint | Quem | Descrição |
|--------|----------|------|-----------|
| GET | `/animais/` | Público | lista animais (por padrão, `disponivel` e `em_processo`) |
| GET | `/animais/{id}/` | Público | detalhe |
| POST, PATCH, DELETE | `/animais/`, `/animais/{id}/` | Admin | gerencia animais (multipart para a foto) |
| GET | `/animais/estatisticas/` | Público | `{disponiveis, em_processo, adotados}` e adotados por mês nos últimos 6 meses |
| GET | `/pedidos/` | Logado | adotante: os seus; admin: todos |
| POST | `/pedidos/` | Adotante | cria com status `enviado` |
| GET | `/pedidos/{id}/` | Dono ou admin | detalhe com o animal aninhado |
| POST | `/pedidos/{id}/analisar/` | Admin | `enviado` → `em_analise` |
| POST | `/pedidos/{id}/aprovar/` | Admin | `{resposta}`: `em_analise` → `aprovado` |
| POST | `/pedidos/{id}/recusar/` | Admin | `{resposta}` obrigatória: `enviado` ou `em_analise` → `recusado` |
| POST | `/pedidos/{id}/cancelar/` | Dono | `enviado` ou `em_analise` → `cancelado` |
| GET | `/historias/` | Público | histórias de adoção, mais recentes primeiro |
| POST | `/historias/` | Adotante | `{pedido, texto, foto}` (multipart) |
| DELETE | `/historias/{id}/` | Admin | remove uma história |

### Filtros

| Endpoint | Filtros | Busca (`search`) | Ordenação (`ordering`) |
|----------|---------|------------------|------------------------|
| `/animais/` | `especie`, `sexo`, `porte`, `castrado`, `status` | `nome`, `temperamento` | `chegada`, `nascimento_aproximado` |
| `/pedidos/` | `status`, `animal` | nome do adotante (admin) | `criado_em` |

## 6. Ciclo de vida

```
enviado ──(admin analisa)──> em_analise ──(admin aprova)──> aprovado ──(adotante conta a história)
   │                            │
   ├────────────────────────────┴──> recusado (admin, com resposta)
   └────────────────────────────┴──> cancelado (adotante)
```

## 7. Telas

Telas identificadas por perfil: **V** (visitante e todos), **D** (adotante) e **A** (administrador). As telas E1 a E4 estão no `README.md`.

### Navegação

- **Visitante:** Início (V1), Animais (V2), Histórias (V4), Entrar (E2), Criar conta (E1);
- **Adotante:** Animais (V2), Meus pedidos (D2), Histórias (V4), Perfil (E3);
- **Administrador:** Pedidos (A1), Animais (A3), Histórias (V4), Perfil (E3).

### Resumo

| ID | Tela | Perfil |
|----|------|--------|
| V1 | Início | Todos |
| V2 | Animais | Todos |
| V3 | Detalhe do animal | Todos |
| V4 | Histórias de adoção | Todos |
| D1 | Formulário de adoção | Adotante |
| D2 | Meus pedidos | Adotante |
| D3 | Detalhe do pedido | Adotante |
| D4 | Contar a história | Adotante |
| A1 | Pedidos (administrador) | Administrador |
| A2 | Analisar pedido | Administrador |
| A3 | Animais (administrador) | Administrador |
| A4 | Novo / editar animal | Administrador |

### V1. Início

- **Objetivo:** Apresentar o abrigo.
- **Mostra:** números do abrigo (disponíveis, em processo, adotados), gráfico simples de adoções por mês, 4 animais que estão há mais tempo no abrigo e a história mais recente
- **Endpoints:** `GET /animais/estatisticas/`; `GET /animais/?ordering=chegada`; `GET /historias/`
- **Ações:** "Ver todos os animais"; clicar em um animal abre o detalhe
- **Estados:** nenhum

### V2. Animais

- **Objetivo:** Encontrar um animal.
- **Mostra:** grade com foto, nome, idade, sexo, porte e selo "Em processo" quando for o caso
- **Endpoints:** `GET /animais/` com `especie`, `sexo`, `porte`, `castrado`, `search` e `page`
- **Ações:** filtrar; buscar; clicar abre o detalhe; carregar mais
- **Estados:** vazio: "Nenhum animal com esses filtros"

### V3. Detalhe do animal

- **Objetivo:** Conhecer o animal.
- **Mostra:** foto grande, nome, espécie, idade, sexo, porte, castrado, vacinado, temperamento, história e há quanto tempo está no abrigo
- **Endpoints:** `GET /animais/{id}/`
- **Ações:** "Quero adotar" (abre D1; visitante vê "Entre para adotar")
- **Estados:** em processo: aviso "Este animal já tem pedidos em análise, mas você ainda pode se candidatar"; adotado: sem botão

### V4. Histórias de adoção

- **Objetivo:** Mostrar os finais felizes.
- **Mostra:** cartões com a foto do animal no novo lar, nome do animal, primeiro nome do adotante e o texto
- **Endpoints:** `GET /historias/`, paginado
- **Ações:** carregar mais; admin vê "Remover"
- **Estados:** vazio: "As primeiras histórias aparecerão aqui"

### D1. Formulário de adoção

- **Objetivo:** Pedir para adotar.
- **Mostra:** resumo do animal; formulário com telefone, tipo de moradia, outros animais, todos concordam e motivação (com contador de caracteres)
- **Endpoints:** `POST /pedidos/`
- **Ações:** "Enviar pedido"
- **Estados:** **400** por campo; **400** geral: pedido repetido, limite de pedidos ou animal adotado

### D2. Meus pedidos

- **Objetivo:** Acompanhar os pedidos.
- **Mostra:** lista com foto do animal, nome, data e status (com cor)
- **Endpoints:** `GET /pedidos/?ordering=-criado_em`
- **Ações:** clicar abre o detalhe
- **Estados:** vazio: "Você ainda não fez pedidos"

### D3. Detalhe do pedido

- **Objetivo:** Ver o andamento.
- **Mostra:** animal, respostas do formulário, status em linha do tempo e a resposta do abrigo
- **Endpoints:** `GET /pedidos/{id}/`; `POST /pedidos/{id}/cancelar/`
- **Ações:** "Cancelar pedido" (em `enviado` ou `em_analise`); "Contar nossa história" (em `aprovado` sem história)
- **Estados:** **400** ao cancelar: status não permite

### D4. Contar a história

- **Objetivo:** Compartilhar a adoção.
- **Mostra:** campo de texto e foto com pré-visualização
- **Endpoints:** `POST /historias/` (multipart)
- **Ações:** "Publicar"
- **Estados:** **400**: história já publicada

### A1. Pedidos (administrador)

- **Objetivo:** Organizar a análise dos pedidos.
- **Mostra:** abas "Novos" (`enviado`), "Em análise" e "Finalizados"; cada item com animal, adotante, data e tipo de moradia
- **Endpoints:** `GET /pedidos/` com `status`, `animal` e `search`
- **Ações:** clicar abre a análise; filtrar por animal
- **Estados:** vazio por aba

### A2. Analisar pedido

- **Objetivo:** Decidir sobre o pedido.
- **Mostra:** dados do adotante (nome, e-mail, telefone), respostas do formulário, o animal e quantos outros pedidos ativos ele tem
- **Endpoints:** `GET /pedidos/{id}/`; `POST` em `/analisar/`, `/aprovar/` e `/recusar/`
- **Ações:** "Iniciar análise" (em `enviado`); "Aprovar" e "Recusar" (abrem campo de resposta; na aprovação, avisa que os outros pedidos serão recusados)
- **Estados:** **400**: transição inválida ou resposta vazia na recusa

### A3. Animais (administrador)

- **Objetivo:** Gerenciar os animais.
- **Mostra:** tabela com foto, nome, espécie, status e pedidos ativos, incluindo adotados
- **Endpoints:** `GET /animais/?status=...`
- **Ações:** "Novo animal"; filtrar por status; clicar abre o formulário
- **Estados:** vazio: "Cadastre o primeiro animal"

### A4. Novo / editar animal

- **Objetivo:** Cadastrar ou alterar um animal.
- **Mostra:** formulário com todos os campos e foto com pré-visualização
- **Endpoints:** `POST /animais/` ou `PATCH /animais/{id}/` (multipart); `DELETE /animais/{id}/`
- **Ações:** "Salvar"; "Excluir" (só sem pedidos)
- **Estados:** **400** por campo

## 8. Dados de exemplo

- 15 animais com fotos (cachorros, gatos e outros), em todos os status;
- Pedidos em todos os status, um animal com vários pedidos ao mesmo tempo, e 3 histórias de adoção.

## 9. Critérios de aceitação

### Serviço

- [ ] *Models*, endpoints e filtros desta especificação;
- [ ] Mudanças automáticas no status do animal conforme os pedidos;
- [ ] Aprovação que recusa os outros pedidos ativos (dentro de `transaction.atomic`);
- [ ] Endpoint de estatísticas com agregação por mês;
- [ ] Histórias só para pedidos aprovados do próprio adotante.

### Cliente

- [ ] Início com estatísticas e gráfico, animais com filtros e histórias, acessíveis sem login;
- [ ] Formulário de adoção com validação e mensagens da API;
- [ ] Acompanhamento do pedido em linha do tempo e publicação da história;
- [ ] Administrador: análise dos pedidos e cadastro dos animais com foto;
- [ ] Todas as telas do resumo e as telas comuns.
