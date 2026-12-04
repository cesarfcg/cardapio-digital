# Projeto: Cineclube

Os sócios do cineclube consultam a programação e reservam lugares nas sessões. O **administrador** cadastra filmes, salas e sessões e valida as reservas na entrada.

## 1. Objetivo

Construir a API REST (Django REST Framework) e o app web (React) descritos neste documento. Os requisitos comuns a todos os projetos (autenticação, permissões, paginação, telas E1 a E4, erros) estão no `README.md`.

## 2. Perfis de usuário

| Perfil | Como é identificado | O que faz |
|--------|---------------------|-----------|
| Visitante | sem login | consulta filmes e sessões |
| Sócio | usuário comum | reserva, cancela e avalia filmes |
| Administrador | `is_staff` | gerencia filmes, salas e sessões; valida reservas |

## 3. Modelos

### Filme

| Campo | Tipo | Regras |
|-------|------|--------|
| `titulo` | texto (200) | obrigatório |
| `sinopse` | texto longo | obrigatório |
| `diretor` | texto (100) | obrigatório |
| `ano` | inteiro | entre 1888 e o ano atual |
| `duracao` | inteiro | minutos, mínimo 1 |
| `genero` | escolha | `drama`, `comedia`, `acao`, `terror`, `animacao`, `documentario`, `ficcao_cientifica`, `outro` |
| `classificacao` | escolha | `L`, `10`, `12`, `14`, `16`, `18` |
| `cartaz` | imagem | opcional |
| `nota_media` | calculado (somente leitura) | média das avaliações |

### Sala

| Campo | Tipo | Regras |
|-------|------|--------|
| `nome` | texto (50) | obrigatório, único |
| `capacidade` | inteiro | mínimo 1 |

### Sessao

| Campo | Tipo | Regras |
|-------|------|--------|
| `filme` | FK → Filme | obrigatório |
| `sala` | FK → Sala | obrigatório |
| `inicio` | data e hora | obrigatório |
| `fim` | calculado (somente leitura) | `inicio` + `duracao` do filme + 20 minutos de intervalo |
| `preco` | decimal (6, 2) | zero ou mais (zero = gratuita) |
| `legendado` | booleano | padrão `true` |
| `lugares_restantes` | calculado (somente leitura) | `capacidade` da sala menos a soma de `quantidade` das reservas `reservada` ou `utilizada` |

### Reserva

| Campo | Tipo | Regras |
|-------|------|--------|
| `socio` | FK → User | o usuário logado (somente leitura) |
| `sessao` | FK → Sessao | obrigatório |
| `quantidade` | inteiro | 1 a 4 |
| `codigo` | texto (8) | gerado pela API, único (ex.: `K7P2QX9A`) |
| `status` | escolha | `reservada`, `utilizada`, `cancelada` (somente leitura) |
| `valor_total` | calculado (somente leitura) | `quantidade × preco` da sessão |
| `criada_em` | data e hora | automático |

### Avaliacao

| Campo | Tipo | Regras |
|-------|------|--------|
| `filme` | FK → Filme | definido pela URL |
| `socio` | FK → User | o usuário logado |
| `nota` | inteiro | 1 a 5 |
| `comentario` | texto longo | opcional |

Única por `filme` e `socio`.

## 4. Regras de negócio

- **Lotação:** a `quantidade` pedida não pode passar de `lugares_restantes`;
- **Conflito de sala:** duas sessões na mesma sala não podem se sobrepor (de `inicio` até `fim`). Validado ao criar e editar sessões;
- **Prazo:** reservas só para sessões futuras; o cancelamento só até 1 hora antes do `inicio`;
- **Uma por sessão:** o sócio tem no máximo uma reserva `reservada` por sessão;
- **Validação:** o administrador marca a reserva como `utilizada` pelo `codigo`, só no dia da sessão;
- **Avaliação:** o sócio só avalia um filme se tiver uma reserva `utilizada` de alguma sessão dele.

## 5. Endpoints

| Método | Endpoint | Quem | Descrição |
|--------|----------|------|-----------|
| GET | `/filmes/` | Público | lista filmes |
| GET | `/filmes/{id}/` | Público | detalhe com as próximas sessões aninhadas |
| POST, PATCH, DELETE | `/filmes/`, `/filmes/{id}/` | Admin | gerencia filmes (multipart para o cartaz) |
| GET, POST | `/filmes/{id}/avaliacoes/` | Público (GET), Sócio (POST) | avaliações do filme |
| GET | `/salas/` | Público | lista salas |
| POST, PATCH, DELETE | `/salas/`, `/salas/{id}/` | Admin | gerencia salas |
| GET | `/sessoes/` | Público | lista sessões (por padrão, só as futuras) |
| GET | `/sessoes/{id}/` | Público | detalhe com filme e sala aninhados |
| POST, PATCH, DELETE | `/sessoes/`, `/sessoes/{id}/` | Admin | gerencia sessões |
| GET | `/sessoes/{id}/reservas/` | Admin | reservas da sessão |
| GET | `/reservas/` | Logado | sócio: as suas; admin: todas |
| POST | `/reservas/` | Sócio | `{sessao, quantidade}`: cria `reservada` com `codigo` |
| GET | `/reservas/{id}/` | Dono ou admin | detalhe |
| POST | `/reservas/{id}/cancelar/` | Dono ou admin | `reservada` → `cancelada` |
| POST | `/reservas/validar/` | Admin | `{codigo}`: `reservada` → `utilizada`; retorna a reserva |

### Filtros

| Endpoint | Filtros | Busca (`search`) | Ordenação (`ordering`) |
|----------|---------|------------------|------------------------|
| `/filmes/` | `genero`, `classificacao`, `em_cartaz=true` (com sessão futura) | `titulo`, `diretor` | `titulo`, `ano`, `nota_media` |
| `/sessoes/` | `filme`, `sala`, `data`, `passadas=true` (admin) | título do filme | `inicio` |
| `/reservas/` | `status`, `sessao` | `codigo` | `criada_em` |

## 6. Ciclo de vida

```
reservada ──(admin valida o código)──> utilizada ──(sócio pode avaliar o filme)
    │
    └──(sócio até 1h antes, ou admin)──> cancelada
```

## 7. Telas

Telas identificadas por perfil: **V** (visitante e todos), **S** (sócio) e **A** (administrador). As telas E1 a E4 estão no `README.md`.

### Navegação

- **Visitante:** Em cartaz (V1), Programação (V3), Entrar (E2), Criar conta (E1);
- **Sócio:** Em cartaz (V1), Programação (V3), Meus ingressos (S2), Perfil (E3);
- **Administrador:** Validar ingresso (A1), Sessões (A2), Filmes (A4), Salas (A6), Perfil (E3).

### Resumo

| ID | Tela | Perfil |
|----|------|--------|
| V1 | Em cartaz | Todos |
| V2 | Detalhe do filme | Todos |
| V3 | Programação | Todos |
| S1 | Reservar | Sócio |
| S2 | Meus ingressos | Sócio |
| S3 | Ingresso | Sócio |
| A1 | Validar ingresso | Administrador |
| A2 | Sessões (administrador) | Administrador |
| A3 | Nova / editar sessão | Administrador |
| A4 | Filmes (administrador) | Administrador |
| A5 | Novo / editar filme | Administrador |
| A6 | Salas | Administrador |

### V1. Em cartaz

- **Objetivo:** Ver os filmes com sessões.
- **Mostra:** grade de cartazes com título, gênero, classificação (selo colorido) e nota média
- **Endpoints:** `GET /filmes/?em_cartaz=true` com `genero` e `search`
- **Ações:** filtrar por gênero; buscar; clicar abre o detalhe
- **Estados:** vazio: "Nenhum filme em cartaz"

### V2. Detalhe do filme

- **Objetivo:** Conhecer o filme e escolher a sessão.
- **Mostra:** cartaz, título, ano, diretor, duração, classificação, sinopse; próximas sessões (dia, hora, sala, preço, legendado, lugares restantes); avaliações
- **Endpoints:** `GET /filmes/{id}/`; `GET` e `POST /filmes/{id}/avaliacoes/`
- **Ações:** clicar em uma sessão abre a reserva; "Avaliar" (sócio que já assistiu)
- **Estados:** sessão esgotada: desabilitada; **400** ao avaliar: não assistiu ou já avaliou

### V3. Programação

- **Objetivo:** Ver tudo o que passa em um dia.
- **Mostra:** seletor de dia (próximos 7 dias); sessões do dia em ordem de horário, com filme, sala e lugares restantes
- **Endpoints:** `GET /sessoes/?data=<dia>&ordering=inicio`
- **Ações:** trocar o dia; clicar abre a reserva
- **Estados:** vazio: "Nenhuma sessão neste dia"

### S1. Reservar

- **Objetivo:** Garantir os lugares.
- **Mostra:** filme, dia, hora, sala, preço; seletor de quantidade (1 a 4, limitado aos lugares restantes); valor total
- **Endpoints:** `GET /sessoes/{id}/`; `POST /reservas/`
- **Ações:** "Reservar" (vai para o ingresso); visitante vê "Entre para reservar"
- **Estados:** **400**: lotação, sessão passada ou reserva repetida

### S2. Meus ingressos

- **Objetivo:** Ver as reservas.
- **Mostra:** abas "Próximos" e "Anteriores"; cada item com cartaz, filme, dia, hora, quantidade e status
- **Endpoints:** `GET /reservas/` com `status`, paginado
- **Ações:** clicar abre o ingresso
- **Estados:** vazio por aba

### S3. Ingresso

- **Objetivo:** Mostrar na entrada.
- **Mostra:** código em destaque (e um QR Code gerado no app com uma biblioteca como `qrcode.react`), filme, sessão, sala, quantidade, valor e status
- **Endpoints:** `GET /reservas/{id}/`; `POST /reservas/{id}/cancelar/`
- **Ações:** "Cancelar reserva" (até 1h antes, pede confirmação)
- **Estados:** **400** ao cancelar fora do prazo

### A1. Validar ingresso

- **Objetivo:** Liberar a entrada.
- **Mostra:** campo para digitar o código; ao validar, o filme, a sessão e a quantidade de pessoas em destaque
- **Endpoints:** `POST /reservas/validar/`
- **Ações:** "Validar"
- **Estados:** **400**: código inexistente, já utilizado, cancelado ou de outro dia (mensagem em vermelho)

### A2. Sessões (administrador)

- **Objetivo:** Gerenciar a programação.
- **Mostra:** sessões por dia, com filme, sala, horário, preço e ocupação (ex.: "32/80")
- **Endpoints:** `GET /sessoes/` com `data` e `passadas`; `GET /sessoes/{id}/reservas/`
- **Ações:** "Nova sessão"; editar; ver as reservas da sessão
- **Estados:** vazio: "Nenhuma sessão neste dia"

### A3. Nova / editar sessão

- **Objetivo:** Cadastrar ou alterar uma sessão.
- **Mostra:** formulário com filme, sala, data e hora, preço e legendado; mostra o `fim` calculado
- **Endpoints:** `POST /sessoes/` ou `PATCH /sessoes/{id}/`; `GET /filmes/` e `GET /salas/`
- **Ações:** "Salvar"; "Excluir" (só sem reservas)
- **Estados:** **400**: conflito com outra sessão na sala (mostra qual)

### A4. Filmes (administrador)

- **Objetivo:** Gerenciar o catálogo.
- **Mostra:** lista com cartaz, título, ano e número de sessões futuras
- **Endpoints:** `GET /filmes/`
- **Ações:** "Novo filme"; clicar abre o formulário
- **Estados:** vazio: "Cadastre o primeiro filme"

### A5. Novo / editar filme

- **Objetivo:** Cadastrar ou alterar um filme.
- **Mostra:** formulário com título, sinopse, diretor, ano, duração, gênero, classificação e cartaz
- **Endpoints:** `POST /filmes/` ou `PATCH /filmes/{id}/` (multipart); `DELETE /filmes/{id}/`
- **Ações:** "Salvar"; "Excluir" (só sem sessões)
- **Estados:** **400** por campo

### A6. Salas

- **Objetivo:** Gerenciar as salas.
- **Mostra:** lista com nome e capacidade
- **Endpoints:** `GET`, `POST`, `PATCH` e `DELETE` em `/salas/`
- **Ações:** criar, editar, excluir (só sem sessões)
- **Estados:** **400** por campo

## 8. Dados de exemplo

- 8 filmes com cartazes, 2 salas (80 e 40 lugares) e sessões nos próximos 7 dias, uma esgotada;
- Reservas em todos os status, incluindo sessões passadas com reservas utilizadas e avaliações.

## 9. Critérios de aceitação

### Serviço

- [ ] *Models*, endpoints e filtros desta especificação;
- [ ] `fim`, `lugares_restantes`, `valor_total` e `codigo` gerados pela API;
- [ ] Regras de lotação, conflito de sala, prazo de cancelamento e avaliação só de quem assistiu;
- [ ] Ações `cancelar` e `validar` (pelo código);
- [ ] Sócio só vê as próprias reservas.

### Cliente

- [ ] Filmes em cartaz e programação por dia acessíveis sem login;
- [ ] Reserva com quantidade limitada aos lugares restantes e valor total;
- [ ] Ingresso com código e QR Code, cancelamento no prazo;
- [ ] Administrador: validação de ingresso, sessões (com o erro de conflito), filmes e salas;
- [ ] Todas as telas do resumo e as telas comuns.
