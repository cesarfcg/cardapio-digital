# Projeto: Fórum de Perguntas

Os estudantes do curso fazem perguntas sobre as disciplinas, respondem as dos colegas e votam nas melhores respostas. Quem pergunta escolhe a resposta que resolveu. O **administrador** (moderador) gerencia as disciplinas e modera o conteúdo.

## 1. Objetivo

Construir a API REST (Django REST Framework) e o app web (React) descritos neste documento. Os requisitos comuns a todos os projetos (autenticação, permissões, paginação, telas E1 a E4, erros) estão no `README.md`.

## 2. Perfis de usuário

| Perfil | Como é identificado | O que faz |
|--------|---------------------|-----------|
| Visitante | sem login | lê perguntas e respostas |
| Estudante | usuário comum | pergunta, responde, vota e aceita a resposta das próprias perguntas |
| Administrador | `is_staff` | gerencia disciplinas; fecha perguntas; remove perguntas e respostas |

## 3. Modelos

### Disciplina

| Campo | Tipo | Regras |
|-------|------|--------|
| `nome` | texto (100) | obrigatório, único (ex.: "Programação Orientada a Serviços") |
| `sigla` | texto (10) | obrigatório, único (ex.: "POS") |
| `cor` | texto (7) | cor em hexadecimal para o selo (ex.: `#2f7d32`) |

### Pergunta

| Campo | Tipo | Regras |
|-------|------|--------|
| `autor` | FK → User | o usuário logado (somente leitura) |
| `disciplina` | FK → Disciplina | obrigatório |
| `titulo` | texto (150) | obrigatório, mínimo 15 caracteres |
| `texto` | texto longo | obrigatório (aceita Markdown) |
| `status` | escolha | `aberta`, `resolvida`, `fechada` (somente leitura) |
| `criada_em`, `atualizada_em` | data e hora | automáticos |
| `total_respostas` | calculado (somente leitura) | |
| `visualizacoes` | inteiro | soma 1 a cada `GET` do detalhe (somente leitura) |

### Resposta

| Campo | Tipo | Regras |
|-------|------|--------|
| `pergunta` | FK → Pergunta | definido pela URL |
| `autor` | FK → User | o usuário logado (somente leitura) |
| `texto` | texto longo | obrigatório (aceita Markdown) |
| `aceita` | booleano | somente leitura, muda pela ação `aceitar` |
| `criada_em` | data e hora | automático |
| `pontuacao` | calculado (somente leitura) | soma dos votos |
| `meu_voto` | calculado (somente leitura) | `1`, `-1` ou `0` para o usuário logado |

### Voto

| Campo | Tipo | Regras |
|-------|------|--------|
| `resposta` | FK → Resposta | |
| `usuario` | FK → User | |
| `valor` | inteiro | `1` ou `-1` |

Único por `resposta` e `usuario`.

## 4. Regras de negócio

- **Edição:** só o autor edita a própria pergunta ou resposta, e só enquanto a pergunta estiver `aberta`;
- **Respostas:** só em perguntas `aberta` ou `resolvida`; nunca em `fechada`;
- **Aceitar:** só o autor da pergunta aceita uma resposta, que não pode ser dele mesmo. Aceitar marca a pergunta como `resolvida`; aceitar outra resposta troca a aceita (só uma por pergunta);
- **Votar:** não se vota na própria resposta; votar de novo com o mesmo valor remove o voto, com o valor contrário troca;
- **Fechar:** o administrador fecha perguntas fora do tema ou repetidas, com motivo; o autor não pode reabrir;
- **Exclusão:** o autor exclui a própria pergunta só se ela não tiver respostas; o administrador exclui qualquer pergunta ou resposta.

## 5. Endpoints

| Método | Endpoint | Quem | Descrição |
|--------|----------|------|-----------|
| GET | `/disciplinas/` | Público | lista disciplinas com o número de perguntas abertas |
| POST, PATCH, DELETE | `/disciplinas/`, `/disciplinas/{id}/` | Admin | gerencia disciplinas |
| GET | `/perguntas/` | Público | lista perguntas |
| GET | `/perguntas/{id}/` | Público | detalhe; soma uma visualização |
| POST | `/perguntas/` | Logado | cria `aberta` |
| PATCH, DELETE | `/perguntas/{id}/` | Autor ou admin | conforme as regras |
| POST | `/perguntas/{id}/fechar/` | Admin | `{motivo}`: muda para `fechada` |
| GET | `/perguntas/{id}/respostas/` | Público | respostas: a aceita primeiro, depois por pontuação |
| POST | `/perguntas/{id}/respostas/` | Logado | `{texto}` |
| PATCH, DELETE | `/respostas/{id}/` | Autor ou admin | conforme as regras |
| POST | `/respostas/{id}/aceitar/` | Autor da pergunta | marca a resposta como aceita |
| POST | `/respostas/{id}/votar/` | Logado | `{valor: 1 ou -1}`; retorna a `pontuacao` e o `meu_voto` atualizados |
| GET | `/usuarios/{id}/` | Público | perfil público: nome, total de perguntas, de respostas, de respostas aceitas e a reputação (soma das pontuações + 10 por resposta aceita) |
| GET | `/usuarios/ranking/` | Público | os 10 usuários com mais reputação |

### Filtros

| Endpoint | Filtros | Busca (`search`) | Ordenação (`ordering`) |
|----------|---------|------------------|------------------------|
| `/perguntas/` | `disciplina`, `status`, `autor`, `sem_resposta=true` | `titulo`, `texto` | `criada_em`, `visualizacoes`, `total_respostas` |
| `/perguntas/{id}/respostas/` | nenhum | nenhum | padrão: aceita primeiro, depois `-pontuacao` |

## 6. Ciclo de vida

```
aberta ──(autor aceita uma resposta)──> resolvida
  │                                        │
  └──(admin fecha, com motivo)──> fechada <─┘
```

## 7. Telas

Telas identificadas por perfil: **V** (visitante e todos), **U** (estudante) e **A** (administrador). As telas E1 a E4 estão no `README.md`.

### Navegação

- **Visitante:** Perguntas (V1), Ranking (V4), Entrar (E2), Criar conta (E1);
- **Estudante:** Perguntas (V1), Perguntar (U1), Ranking (V4), Meu perfil público (V3), Perfil (E3);
- **Administrador:** Perguntas (V1), Disciplinas (A1), Perfil (E3).

### Resumo

| ID | Tela | Perfil |
|----|------|--------|
| V1 | Perguntas | Todos |
| V2 | Pergunta e respostas | Todos |
| V3 | Perfil público | Todos |
| V4 | Ranking | Todos |
| U1 | Nova / editar pergunta | Estudante |
| A1 | Disciplinas | Administrador |

As ações de moderação (fechar, excluir) ficam na tela V2, visíveis só para o administrador.

### V1. Perguntas

- **Objetivo:** Encontrar ou acompanhar perguntas.
- **Mostra:** lista com título, selo da disciplina (com a cor), autor, data relativa ("há 3 horas"), número de respostas, visualizações e selo de status; barra lateral com as disciplinas
- **Endpoints:** `GET /perguntas/` com `disciplina`, `status`, `sem_resposta`, `search`, `ordering` e `page`; `GET /disciplinas/`
- **Ações:** abas "Recentes", "Sem resposta" e "Mais vistas"; filtrar por disciplina; buscar; "Perguntar"; carregar mais
- **Estados:** vazio: "Nenhuma pergunta encontrada"

### V2. Pergunta e respostas

- **Objetivo:** Ler e participar da discussão.
- **Mostra:** pergunta com texto em Markdown renderizado (ex.: `react-markdown`), autor (link para o perfil), disciplina e status; respostas com pontuação, botões de voto (destacando `meu_voto`) e selo na aceita; formulário de nova resposta
- **Endpoints:** `GET /perguntas/{id}/`; `GET` e `POST /perguntas/{id}/respostas/`; `POST /respostas/{id}/votar/`; `POST /respostas/{id}/aceitar/`; `PATCH` e `DELETE` em perguntas e respostas; `POST /perguntas/{id}/fechar/`
- **Ações:** votar; responder (com pré-visualização do Markdown); "Aceitar" (autor da pergunta); editar e excluir (autor); "Fechar" e "Excluir" (admin)
- **Estados:** fechada: aviso com o motivo e sem formulário; visitante vê "Entre para responder"; **400** ao votar na própria resposta

### V3. Perfil público

- **Objetivo:** Conhecer a participação de um estudante.
- **Mostra:** nome, reputação, totais e as perguntas feitas por ele
- **Endpoints:** `GET /usuarios/{id}/`; `GET /perguntas/?autor=<id>`
- **Ações:** clicar em uma pergunta abre a discussão
- **Estados:** vazio: "Nenhuma pergunta ainda"

### V4. Ranking

- **Objetivo:** Valorizar quem mais ajuda.
- **Mostra:** pódio com os 3 primeiros e lista até o 10º, com reputação e respostas aceitas
- **Endpoints:** `GET /usuarios/ranking/`
- **Ações:** clicar abre o perfil público
- **Estados:** vazio: "Ainda sem participantes"

### U1. Nova / editar pergunta

- **Objetivo:** Fazer uma pergunta clara.
- **Mostra:** disciplina, título e texto em Markdown, com abas "Escrever" e "Visualizar"; dicas de como perguntar
- **Endpoints:** `POST /perguntas/` ou `PATCH /perguntas/{id}/`; `GET /disciplinas/`
- **Ações:** "Publicar" (vai para a pergunta)
- **Estados:** **400** por campo (ex.: título curto); **403** ao editar pergunta resolvida ou fechada

### A1. Disciplinas

- **Objetivo:** Organizar o fórum.
- **Mostra:** lista com sigla, nome, cor e número de perguntas abertas
- **Endpoints:** `GET`, `POST`, `PATCH` e `DELETE` em `/disciplinas/`
- **Ações:** criar, editar (com seletor de cor), excluir
- **Estados:** **400** ao excluir disciplina com perguntas

## 8. Dados de exemplo

- 5 disciplinas, 20 perguntas de pelo menos 4 autores em todos os status;
- Respostas com votos variados, perguntas com respostas aceitas e uma fechada com motivo.

## 9. Critérios de aceitação

### Serviço

- [ ] *Models*, endpoints e filtros desta especificação;
- [ ] Respostas aninhadas na pergunta, ordenadas com a aceita primeiro;
- [ ] Permissões de objeto para editar e excluir, e regra de aceitar só pelo autor da pergunta;
- [ ] Votos com troca e remoção, `pontuacao` e `meu_voto` calculados;
- [ ] Perfil público e ranking com reputação calculada por agregação.

### Cliente

- [ ] Lista com abas, filtro por disciplina e busca, acessível sem login;
- [ ] Discussão com Markdown renderizado, votos, resposta aceita e moderação;
- [ ] Formulário com pré-visualização do Markdown;
- [ ] Perfil público e ranking;
- [ ] Todas as telas do resumo e as telas comuns.
