# Projeto: Chamados de TI

Os servidores do campus abrem chamados de suporte (computador que não liga, impressora, rede, acesso a sistemas) e acompanham o atendimento. Os **técnicos** (administradores) assumem, conversam com o solicitante e resolvem os chamados.

## 1. Objetivo

Construir a API REST (Django REST Framework) e o app web (React) descritos neste documento. Os requisitos comuns a todos os projetos (autenticação, permissões, paginação, telas E1 a E4, erros) estão no `README.md`.

## 2. Perfis de usuário

| Perfil | Como é identificado | O que faz |
|--------|---------------------|-----------|
| Solicitante | usuário comum | abre chamados, comenta, confirma a solução ou reabre, avalia |
| Técnico | `is_staff` | assume, comenta, resolve e cancela chamados; gerencia setores e categorias |

Este projeto não tem área pública: todas as telas exigem login.

## 3. Modelos

### Setor

| Campo | Tipo | Regras |
|-------|------|--------|
| `nome` | texto (100) | obrigatório, único (ex.: "Secretaria Acadêmica") |
| `bloco` | texto (50) | obrigatório (ex.: "Bloco A") |

### Categoria

| Campo | Tipo | Regras |
|-------|------|--------|
| `nome` | texto (50) | obrigatório, único (ex.: "Hardware", "Rede", "Impressora", "Sistemas") |
| `prazo_horas` | inteiro | prazo de atendimento esperado (SLA), mínimo 1 |

### Chamado

| Campo | Tipo | Regras |
|-------|------|--------|
| `solicitante` | FK → User | o usuário logado (somente leitura) |
| `setor` | FK → Setor | obrigatório |
| `categoria` | FK → Categoria | obrigatório |
| `titulo` | texto (120) | obrigatório |
| `descricao` | texto longo | obrigatório |
| `patrimonio` | texto (20) | opcional (número do tombamento do equipamento) |
| `prioridade` | escolha | `baixa`, `media`, `alta`, `urgente` (o técnico pode alterar) |
| `anexo` | imagem | opcional (foto do problema ou da tela de erro) |
| `status` | escolha | `aberto`, `em_atendimento`, `aguardando_solicitante`, `resolvido`, `fechado`, `cancelado` (somente leitura) |
| `tecnico` | FK → User | quem assumiu (somente leitura) |
| `criado_em` | data e hora | automático |
| `resolvido_em` | data e hora | preenchido pela ação `resolver` |
| `prazo` | calculado (somente leitura) | `criado_em` + `prazo_horas` da categoria |
| `atrasado` | calculado (somente leitura) | `true` se não está `resolvido`, `fechado` ou `cancelado` e já passou do `prazo` |
| `nota`, `comentario_avaliacao` | inteiro (1 a 5), texto | preenchidos pela ação `fechar` |

### Comentario

| Campo | Tipo | Regras |
|-------|------|--------|
| `chamado` | FK → Chamado | definido pela URL |
| `autor` | FK → User | o usuário logado |
| `texto` | texto longo | obrigatório |
| `interno` | booleano | padrão `false`; comentários internos só aparecem para técnicos |
| `criado_em` | data e hora | automático |

### Historico

Registro automático de cada mudança de status: `chamado`, `de`, `para`, `usuario` e `data`. Criado pelas ações, nunca pela API diretamente.

## 4. Regras de negócio

- **Visibilidade:** o solicitante vê só os próprios chamados; técnicos veem todos;
- **Assumir:** um técnico assume um chamado `aberto` e vira o `tecnico` dele; outro técnico pode "puxar" o chamado com a ação `assumir`, que troca o responsável;
- **Pedir informação:** o técnico responsável pode pedir mais informações (`aguardando_solicitante`); quando o solicitante comenta, o chamado volta sozinho para `em_atendimento`;
- **Resolver:** só o técnico responsável resolve, com um comentário de solução obrigatório;
- **Fechar ou reabrir:** o solicitante fecha o chamado `resolvido` com uma avaliação, ou reabre (volta para `em_atendimento`) informando o motivo. Chamados `resolvido` há mais de 3 dias são fechados sozinhos, sem nota, quando listados (ou por um comando `manage.py fechar_chamados`);
- **Cancelar:** o solicitante cancela só em `aberto`; o técnico cancela em qualquer status antes de `resolvido`, com motivo;
- **Comentários:** não há comentários em chamados `fechado` ou `cancelado`; o solicitante nunca cria comentário `interno`.

## 5. Endpoints

| Método | Endpoint | Quem | Descrição |
|--------|----------|------|-----------|
| GET | `/setores/`, `/categorias/` | Logado | listas para os formulários |
| POST, PATCH, DELETE | `/setores/`, `/categorias/` e `{id}/` | Técnico | gerencia setores e categorias |
| GET | `/chamados/` | Logado | conforme a visibilidade |
| POST | `/chamados/` | Logado | abre um chamado `aberto` (multipart para o anexo) |
| GET | `/chamados/{id}/` | Dono ou técnico | detalhe com setor, categoria e técnico aninhados |
| PATCH | `/chamados/{id}/` | Técnico | altera `prioridade` e `categoria` |
| POST | `/chamados/{id}/assumir/` | Técnico | `aberto` (ou de outro técnico) → `em_atendimento` com o técnico logado |
| POST | `/chamados/{id}/pedir-informacao/` | Técnico responsável | `{texto}`: cria o comentário e muda para `aguardando_solicitante` |
| POST | `/chamados/{id}/resolver/` | Técnico responsável | `{solucao}`: cria o comentário e muda para `resolvido` |
| POST | `/chamados/{id}/fechar/` | Solicitante | `{nota, comentario}`: `resolvido` → `fechado` |
| POST | `/chamados/{id}/reabrir/` | Solicitante | `{motivo}`: `resolvido` → `em_atendimento` |
| POST | `/chamados/{id}/cancelar/` | Solicitante ou técnico | `{motivo}` conforme a regra |
| GET, POST | `/chamados/{id}/comentarios/` | Dono ou técnico | conversa do chamado (internos só para técnicos) |
| GET | `/chamados/{id}/historico/` | Dono ou técnico | mudanças de status |
| GET | `/chamados/painel/` | Técnico | totais por status, atrasados, por categoria, por técnico e a nota média do mês |

### Filtros

| Endpoint | Filtros | Busca (`search`) | Ordenação (`ordering`) |
|----------|---------|------------------|------------------------|
| `/chamados/` | `status` (aceita vários: `?status=aberto&status=em_atendimento`), `categoria`, `setor`, `prioridade`, `tecnico`, `meus=true` (técnico: os que assumiu), `atrasado=true` | `titulo`, `descricao`, `patrimonio` | `criado_em`, `prioridade`, `prazo` |

## 6. Ciclo de vida

```
aberto ──(técnico assume)──> em_atendimento ──(técnico resolve)──> resolvido ──(solicitante fecha e avalia)──> fechado
  │                           │      ▲                                │
  │                           ▼      │ (solicitante comenta)          │
  │                    aguardando_solicitante                         │
  │                                  ▲                                │
  │                                  └──────(solicitante reabre)──────┘
  └──(solicitante, ou técnico antes de resolver)──> cancelado
```

## 7. Telas

Telas identificadas por perfil: **S** (solicitante) e **T** (técnico). As telas E1 a E4 estão no `README.md`.

### Navegação

- **Solicitante:** Meus chamados (S1), Abrir chamado (S2), Perfil (E3);
- **Técnico:** Painel (T1), Fila (T2), Meus atendimentos (T2 com `meus=true`), Setores e categorias (T4), Perfil (E3).

### Resumo

| ID | Tela | Perfil |
|----|------|--------|
| S1 | Meus chamados | Solicitante |
| S2 | Abrir chamado | Solicitante |
| S3 | Chamado | Solicitante |
| T1 | Painel | Técnico |
| T2 | Fila de chamados | Técnico |
| T3 | Atender chamado | Técnico |
| T4 | Setores e categorias | Técnico |

### S1. Meus chamados

- **Objetivo:** Acompanhar os chamados abertos.
- **Mostra:** abas "Em andamento" e "Finalizados"; cada item com número, título, categoria, status (com cor) e técnico; aviso nos que estão `aguardando_solicitante` ou `resolvido` (precisam de ação)
- **Endpoints:** `GET /chamados/?status=...&ordering=-criado_em`, paginado
- **Ações:** "Abrir chamado"; clicar abre o chamado
- **Estados:** vazio: "Nenhum chamado por aqui"

### S2. Abrir chamado

- **Objetivo:** Relatar o problema.
- **Mostra:** formulário com setor, categoria (mostrando o prazo esperado), título, descrição, patrimônio, prioridade e anexo com pré-visualização
- **Endpoints:** `GET /setores/`; `GET /categorias/`; `POST /chamados/` (multipart)
- **Ações:** "Abrir chamado" (vai para S3)
- **Estados:** **400** por campo

### S3. Chamado

- **Objetivo:** Conversar com o técnico e encerrar o chamado.
- **Mostra:** cabeçalho com status, prioridade, técnico e prazo; descrição e anexo; conversa em formato de chat (sem os internos); histórico de status
- **Endpoints:** `GET /chamados/{id}/`; `GET` e `POST /chamados/{id}/comentarios/`; `GET /chamados/{id}/historico/`; `POST` em `/fechar/`, `/reabrir/` e `/cancelar/`
- **Ações:** enviar comentário; em `resolvido`: "Problema resolvido" (abre nota e comentário) ou "Não resolveu" (abre o motivo); "Cancelar" em `aberto`
- **Estados:** `aguardando_solicitante`: destaque "O técnico precisa de mais informações"; finalizado: sem campo de comentário

### T1. Painel

- **Objetivo:** Visão geral do suporte.
- **Mostra:** cartões com totais por status e atrasados; gráficos por categoria e por técnico; nota média do mês; lista dos 5 atrasados mais antigos
- **Endpoints:** `GET /chamados/painel/`; `GET /chamados/?atrasado=true&ordering=prazo`
- **Ações:** clicar em um total abre a fila filtrada
- **Estados:** nenhum

### T2. Fila de chamados

- **Objetivo:** Escolher o que atender.
- **Mostra:** tabela com número, título, setor, categoria, prioridade (com cor), status, técnico, tempo restante até o prazo (vermelho se atrasado); filtros no topo
- **Endpoints:** `GET /chamados/` com `status`, `categoria`, `setor`, `prioridade`, `meus`, `atrasado`, `search`, `ordering` e `page`
- **Ações:** filtrar; ordenar por prioridade ou prazo; "Assumir" direto na linha; clicar abre o atendimento
- **Estados:** vazio: "Nenhum chamado com esses filtros"

### T3. Atender chamado

- **Objetivo:** Resolver o chamado.
- **Mostra:** tudo de S3, mais solicitante (nome e e-mail), comentários internos (com fundo diferente) e a avaliação
- **Endpoints:** `GET /chamados/{id}/`; `PATCH /chamados/{id}/`; `GET` e `POST /chamados/{id}/comentarios/`; `GET /chamados/{id}/historico/`; `POST` em `/assumir/`, `/pedir-informacao/`, `/resolver/` e `/cancelar/`
- **Ações:** "Assumir"; alterar prioridade e categoria; comentar (com opção "interno"); "Pedir informação"; "Resolver" (abre a solução); "Cancelar" (abre o motivo)
- **Estados:** **403** ao resolver chamado de outro técnico; **400**: transição inválida

### T4. Setores e categorias

- **Objetivo:** Manter as listas.
- **Mostra:** duas listas: setores (nome e bloco) e categorias (nome e prazo em horas)
- **Endpoints:** `GET`, `POST`, `PATCH` e `DELETE` em `/setores/` e `/categorias/`
- **Ações:** criar, editar, excluir
- **Estados:** **400** ao excluir item usado em chamados

## 8. Dados de exemplo

- 6 setores, 5 categorias com prazos diferentes, 2 técnicos e 3 solicitantes;
- 25 chamados em todos os status, alguns atrasados, com conversas (incluindo comentários internos), histórico e avaliações.

## 9. Critérios de aceitação

### Serviço

- [ ] *Models*, endpoints e filtros desta especificação (incluindo `status` com vários valores);
- [ ] Todas as transições, com histórico registrado automaticamente;
- [ ] Comentários internos escondidos do solicitante; volta automática para `em_atendimento` quando ele comenta;
- [ ] `prazo` e `atrasado` calculados e filtráveis;
- [ ] Painel com agregações por status, categoria e técnico.

### Cliente

- [ ] Abertura de chamado com anexo e acompanhamento em formato de conversa;
- [ ] Fechamento com avaliação e reabertura com motivo;
- [ ] Fila do técnico com filtros, prioridade e prazo destacados;
- [ ] Painel com totais e gráficos;
- [ ] Todas as telas do resumo e as telas comuns.
