# Projeto: Livro de Receitas

Os usuários publicam as próprias receitas, salvam as favoritas e avaliam as dos outros. Antes de aparecer para todos, cada receita passa pela moderação do **administrador**.

## 1. Objetivo

Construir a API REST (Django REST Framework) e o app web (React) descritos neste documento. Os requisitos comuns a todos os projetos (autenticação, permissões, paginação, telas E1 a E4, erros) estão no `README.md`.

## 2. Perfis de usuário

| Perfil | Como é identificado | O que faz |
|--------|---------------------|-----------|
| Visitante | sem login | consulta as receitas publicadas |
| Cozinheiro | usuário comum | escreve receitas, envia para moderação, favorita e avalia receitas de outros |
| Administrador | `is_staff` | gerencia categorias; publica ou rejeita receitas |

## 3. Modelos

### Categoria

| Campo | Tipo | Regras |
|-------|------|--------|
| `nome` | texto (50) | obrigatório, único (ex.: "Massas", "Doces", "Veganas") |

### Receita

| Campo | Tipo | Regras |
|-------|------|--------|
| `autor` | FK → User | o usuário logado (somente leitura) |
| `titulo` | texto (150) | obrigatório |
| `categoria` | FK → Categoria | obrigatório |
| `resumo` | texto (300) | obrigatório |
| `ingredientes` | texto longo | obrigatório, um ingrediente por linha |
| `modo_preparo` | texto longo | obrigatório |
| `tempo_preparo` | inteiro | minutos, mínimo 1 |
| `porcoes` | inteiro | mínimo 1 |
| `dificuldade` | escolha | `facil`, `media`, `dificil` |
| `foto` | imagem | obrigatória para enviar à moderação |
| `status` | escolha | `rascunho`, `em_analise`, `publicada`, `rejeitada` (somente leitura) |
| `motivo_rejeicao` | texto | preenchido pela ação `rejeitar` |
| `publicada_em` | data e hora | preenchido pela ação `publicar` |
| `nota_media`, `total_avaliacoes`, `total_favoritos` | calculados (somente leitura) | |
| `favoritada` | calculado (somente leitura) | `true` se o usuário logado favoritou |

### Avaliacao

| Campo | Tipo | Regras |
|-------|------|--------|
| `receita` | FK → Receita | definido pela URL |
| `usuario` | FK → User | o usuário logado |
| `nota` | inteiro | 1 a 5 |
| `comentario` | texto longo | opcional |
| `criada_em` | data e hora | automático |

Única por `receita` e `usuario` (`UniqueConstraint`).

### Favorito

| Campo | Tipo | Regras |
|-------|------|--------|
| `receita` | FK → Receita | |
| `usuario` | FK → User | |

Único por `receita` e `usuario`.

## 4. Regras de negócio

- **Visibilidade:** visitantes e outros usuários só veem receitas `publicada`; o autor vê também as suas em qualquer status; o administrador vê todas;
- **Edição:** só o autor edita, e só em `rascunho` ou `rejeitada`. Editar uma receita `rejeitada` volta o status para `rascunho`;
- **Envio:** só com foto; `rascunho` → `em_analise`;
- **Moderação:** o administrador publica ou rejeita (com motivo obrigatório) receitas `em_analise`;
- **Avaliação:** só em receitas `publicada`, uma por usuário, e nunca na própria receita;
- **Exclusão:** o autor exclui as suas em `rascunho` ou `rejeitada`; o administrador exclui qualquer uma.

## 5. Endpoints

| Método | Endpoint | Quem | Descrição |
|--------|----------|------|-----------|
| GET | `/categorias/` | Público | lista categorias |
| POST, PATCH, DELETE | `/categorias/`, `/categorias/{id}/` | Admin | gerencia categorias |
| GET | `/receitas/` | Público | lista conforme a regra de visibilidade |
| GET | `/receitas/{id}/` | Público | detalhe (mesma regra) |
| POST | `/receitas/` | Logado | cria em `rascunho` (multipart para a foto) |
| PATCH, DELETE | `/receitas/{id}/` | Autor (ou admin no `DELETE`) | conforme a regra de edição e exclusão |
| POST | `/receitas/{id}/enviar/` | Autor | `rascunho` → `em_analise` |
| POST | `/receitas/{id}/publicar/` | Admin | `em_analise` → `publicada` |
| POST | `/receitas/{id}/rejeitar/` | Admin | `{motivo}`: `em_analise` → `rejeitada` |
| POST | `/receitas/{id}/favoritar/` | Logado | adiciona aos favoritos (**204**) |
| DELETE | `/receitas/{id}/favoritar/` | Logado | remove dos favoritos (**204**) |
| GET | `/receitas/{id}/avaliacoes/` | Público | avaliações da receita (paginado) |
| POST | `/receitas/{id}/avaliacoes/` | Logado | `{nota, comentario}` |
| GET | `/receitas/minhas/` | Logado | receitas do usuário logado em todos os status |
| GET | `/receitas/favoritas/` | Logado | receitas favoritadas pelo usuário logado |

### Filtros

| Endpoint | Filtros | Busca (`search`) | Ordenação (`ordering`) |
|----------|---------|------------------|------------------------|
| `/receitas/` | `categoria`, `dificuldade`, `tempo_max`, `status` (admin), `autor` | `titulo`, `ingredientes` | `publicada_em`, `nota_media`, `tempo_preparo` |

A busca em `ingredientes` permite achar receitas pelo que se tem em casa (ex.: `?search=banana`).

## 6. Ciclo de vida

```
rascunho ──(autor envia)──> em_analise ──(admin publica)──> publicada
   ▲                            │
   │                            └──(admin rejeita, com motivo)──> rejeitada
   └────────────(autor edita)──────────────────────────────────────┘
```

## 7. Telas

Telas identificadas por perfil: **V** (visitante e todos), **U** (cozinheiro) e **A** (administrador). As telas E1 a E4 estão no `README.md`.

### Navegação

- **Visitante:** Receitas (V1), Entrar (E2), Criar conta (E1);
- **Cozinheiro:** Receitas (V1), Minhas receitas (U1), Favoritas (U3), Perfil (E3);
- **Administrador:** Moderação (A1), Receitas (V1), Categorias (A3), Perfil (E3).

### Resumo

| ID | Tela | Perfil |
|----|------|--------|
| V1 | Receitas | Todos |
| V2 | Detalhe da receita | Todos |
| V3 | Receitas do autor | Todos |
| U1 | Minhas receitas | Cozinheiro |
| U2 | Nova / editar receita | Cozinheiro |
| U3 | Favoritas | Cozinheiro |
| A1 | Moderação | Administrador |
| A2 | Revisar receita | Administrador |
| A3 | Categorias | Administrador |

### V1. Receitas

- **Objetivo:** Encontrar uma receita.
- **Mostra:** grade de cartões com foto, título, categoria, tempo, dificuldade e nota média; chips de categoria no topo
- **Endpoints:** `GET /receitas/` com `search`, `categoria`, `dificuldade`, `tempo_max`, `ordering` e `page`
- **Ações:** buscar por nome ou ingrediente; filtrar; ordenar por "Mais recentes", "Mais bem avaliadas" ou "Mais rápidas"; carregar mais
- **Estados:** vazio: "Nenhuma receita encontrada"

### V2. Detalhe da receita

- **Objetivo:** Preparar a receita.
- **Mostra:** foto, título, autor (link), tempo, porções, dificuldade, ingredientes como lista de marcar (só no app) e modo de preparo; avaliações com nota e comentário
- **Endpoints:** `GET /receitas/{id}/`; `GET` e `POST /receitas/{id}/avaliacoes/`; `POST` e `DELETE /receitas/{id}/favoritar/`
- **Ações:** favoritar (coração); avaliar (logado, não autor, ainda sem avaliação); "Editar" (autor, quando permitido)
- **Estados:** **400** ao avaliar: já avaliou ou receita própria

### V3. Receitas do autor

- **Objetivo:** Ver tudo o que um autor publicou.
- **Mostra:** nome do autor e as receitas publicadas dele
- **Endpoints:** `GET /receitas/?autor=<id>`
- **Ações:** clicar abre o detalhe
- **Estados:** vazio: "Nenhuma receita publicada"

### U1. Minhas receitas

- **Objetivo:** Acompanhar as próprias receitas.
- **Mostra:** abas por status; cada item com foto, título e status; nas rejeitadas, o motivo
- **Endpoints:** `GET /receitas/minhas/` com `status`; `POST /receitas/{id}/enviar/`; `DELETE /receitas/{id}/`
- **Ações:** "Nova receita"; "Editar"; "Enviar para análise" (em `rascunho`); "Excluir" (pede confirmação)
- **Estados:** vazio: "Você ainda não escreveu receitas"; **400** ao enviar sem foto

### U2. Nova / editar receita

- **Objetivo:** Escrever a receita.
- **Mostra:** formulário com título, categoria, resumo, ingredientes (um campo por ingrediente, com "+ ingrediente", juntados em linhas ao enviar), modo de preparo, tempo, porções, dificuldade e foto com pré-visualização
- **Endpoints:** `POST /receitas/` ou `PATCH /receitas/{id}/` (multipart); `GET /categorias/`
- **Ações:** "Salvar rascunho"; "Salvar e enviar" (salva e chama `/enviar/`)
- **Estados:** **400** por campo; **403** ao editar receita em análise ou publicada

### U3. Favoritas

- **Objetivo:** Rever as receitas salvas.
- **Mostra:** grade igual à de V1
- **Endpoints:** `GET /receitas/favoritas/`; `DELETE /receitas/{id}/favoritar/`
- **Ações:** desfavoritar; clicar abre o detalhe
- **Estados:** vazio: "Toque no coração de uma receita para salvá-la aqui"

### A1. Moderação

- **Objetivo:** Revisar as receitas enviadas.
- **Mostra:** receitas `em_analise`, das mais antigas para as mais novas, com autor e data de envio; contador no menu
- **Endpoints:** `GET /receitas/?status=em_analise`
- **Ações:** clicar abre a revisão
- **Estados:** vazio: "Nenhuma receita aguardando"

### A2. Revisar receita

- **Objetivo:** Publicar ou rejeitar.
- **Mostra:** a receita completa como ficaria publicada
- **Endpoints:** `GET /receitas/{id}/`; `POST /receitas/{id}/publicar/`; `POST /receitas/{id}/rejeitar/`
- **Ações:** "Publicar"; "Rejeitar" (abre campo de motivo, obrigatório); "Excluir"
- **Estados:** **400**: motivo vazio ou receita não está mais em análise

### A3. Categorias

- **Objetivo:** Organizar as receitas.
- **Mostra:** lista de categorias com o número de receitas publicadas
- **Endpoints:** `GET`, `POST`, `PATCH` e `DELETE` em `/categorias/`
- **Ações:** criar, renomear, excluir
- **Estados:** **400** ao excluir categoria com receitas

## 8. Dados de exemplo

- 6 categorias e 15 receitas com fotos, de pelo menos 3 autores, em todos os status (uma rejeitada com motivo);
- Avaliações e favoritos em várias receitas.

## 9. Critérios de aceitação

### Serviço

- [ ] *Models*, endpoints e filtros desta especificação;
- [ ] Regras de visibilidade por status e por autor no `get_queryset`;
- [ ] Permissão de objeto: só o autor edita, e só nos status permitidos;
- [ ] Moderação com `enviar`, `publicar` e `rejeitar`; favoritos com `POST` e `DELETE` na mesma ação;
- [ ] Avaliações aninhadas na receita, únicas por usuário, com `nota_media` calculada.

### Cliente

- [ ] Busca por nome e ingrediente, filtros e ordenação, acessíveis sem login;
- [ ] Formulário de receita com lista dinâmica de ingredientes e pré-visualização da foto;
- [ ] Minhas receitas por status, com o motivo da rejeição;
- [ ] Favoritos e avaliações;
- [ ] Administrador: moderação e categorias;
- [ ] Todas as telas do resumo e as telas comuns.
