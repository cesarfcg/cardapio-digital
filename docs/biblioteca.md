# Projeto: Biblioteca Comunitária

Os leitores consultam o acervo e pedem livros emprestados. O **administrador** da biblioteca cadastra autores e livros, entrega os exemplares e registra as devoluções.

## 1. Objetivo

Construir a API REST (Django REST Framework) e o app web (React) descritos neste documento. Os requisitos comuns a todos os projetos (autenticação, permissões, paginação, telas E1 a E4, erros) estão no `README.md`.

## 2. Perfis de usuário

| Perfil | Como é identificado | O que faz |
|--------|---------------------|-----------|
| Visitante | sem login | consulta o acervo |
| Leitor | usuário comum | pede, cancela e avalia empréstimos |
| Administrador | `is_staff` | gerencia autores e livros; entrega, recebe e cancela empréstimos |

## 3. Modelos

### Autor

| Campo | Tipo | Regras |
|-------|------|--------|
| `nome` | texto (100) | obrigatório |
| `biografia` | texto longo | opcional |
| `foto` | imagem | opcional |

### Livro

| Campo | Tipo | Regras |
|-------|------|--------|
| `titulo` | texto (200) | obrigatório |
| `autor` | FK → Autor | obrigatório |
| `genero` | escolha | `romance`, `fantasia`, `ficcao_cientifica`, `tecnico`, `infantil`, `biografia`, `outro` |
| `ano` | inteiro | entre 1500 e o ano atual |
| `sinopse` | texto longo | opcional |
| `capa` | imagem | opcional |
| `exemplares` | inteiro | mínimo 1 |
| `ativo` | booleano | padrão `true`; livro inativo não aparece para o leitor e não pode ser pedido |
| `disponiveis` | calculado (somente leitura) | `exemplares` menos os empréstimos `solicitado` ou `retirado` |
| `nota_media` | calculado (somente leitura) | média das notas dos empréstimos avaliados, ou `null` |

### Emprestimo

| Campo | Tipo | Regras |
|-------|------|--------|
| `usuario` | FK → User | o usuário logado (somente leitura) |
| `livro` | FK → Livro | obrigatório |
| `status` | escolha | `solicitado`, `retirado`, `devolvido`, `cancelado` (somente leitura) |
| `criado_em` | data e hora | automático |
| `retirado_em` | data e hora | preenchido pela ação `retirar` |
| `prazo` | data | `retirado_em` + 14 dias, preenchido pela ação `retirar` |
| `devolvido_em` | data e hora | preenchido pela ação `devolver` |
| `atrasado` | calculado (somente leitura) | `true` se `retirado` e hoje é depois do `prazo` |
| `nota` | inteiro | 1 a 5, preenchido pela ação `avaliar` |
| `comentario` | texto longo | preenchido pela ação `avaliar` |

O *serializer* do empréstimo retorna também `livro_titulo` e `usuario_nome` para o app não precisar de outra requisição.

## 4. Regras de negócio

- **Disponibilidade:** só é possível pedir um livro com `disponiveis > 0` e `ativo = true`;
- **Limite:** cada leitor tem no máximo 3 empréstimos `solicitado` ou `retirado` ao mesmo tempo;
- **Repetido:** o leitor não pode ter dois empréstimos ativos do mesmo livro;
- **Atraso:** leitor com algum empréstimo `atrasado` não pode fazer novos pedidos;
- **Avaliação:** só em empréstimos `devolvido`, uma única vez, pelo próprio leitor.

## 5. Endpoints

| Método | Endpoint | Quem | Descrição |
|--------|----------|------|-----------|
| GET | `/autores/` | Público | lista autores |
| GET | `/autores/{id}/` | Público | detalhe do autor |
| POST, PATCH, DELETE | `/autores/`, `/autores/{id}/` | Admin | gerencia autores (multipart para a foto) |
| GET | `/livros/` | Público | lista livros (o leitor e o visitante só veem os ativos) |
| GET | `/livros/{id}/` | Público | detalhe do livro |
| POST, PATCH | `/livros/`, `/livros/{id}/` | Admin | gerencia livros (multipart para a capa); não há exclusão, use `ativo: false` |
| GET | `/livros/{id}/avaliacoes/` | Público | notas e comentários dos empréstimos devolvidos do livro (paginado) |
| GET | `/emprestimos/` | Logado | leitor: os seus; admin: todos |
| POST | `/emprestimos/` | Leitor | `{livro}`: cria com status `solicitado` |
| GET | `/emprestimos/{id}/` | Dono ou admin | detalhe |
| POST | `/emprestimos/{id}/retirar/` | Admin | `solicitado` → `retirado`; preenche `retirado_em` e `prazo` |
| POST | `/emprestimos/{id}/devolver/` | Admin | `retirado` → `devolvido`; preenche `devolvido_em` |
| POST | `/emprestimos/{id}/cancelar/` | Dono ou admin | `solicitado` → `cancelado` |
| POST | `/emprestimos/{id}/avaliar/` | Dono | `{nota, comentario}` em `devolvido` sem nota |

### Filtros

| Endpoint | Filtros | Busca (`search`) | Ordenação (`ordering`) |
|----------|---------|------------------|------------------------|
| `/livros/` | `autor`, `genero`, `ativo` (admin), `disponivel=true` | `titulo`, nome do autor | `titulo`, `ano` |
| `/autores/` | nenhum | `nome` | `nome` |
| `/emprestimos/` | `status`, `livro`, `atrasado=true` | nome do leitor (admin) | `criado_em`, `prazo` |

## 6. Ciclo de vida

```
solicitado ──(admin retira)──> retirado ──(admin devolve)──> devolvido ──(leitor avalia)
     │
     └──(leitor ou admin cancela)──> cancelado
```

## 7. Telas

Telas identificadas por perfil: **V** (visitante e todos), **L** (leitor) e **A** (administrador). As telas E1 a E4 estão no `README.md`.

### Navegação

- **Visitante:** Acervo (V1), Autores (V3), Entrar (E2), Criar conta (E1);
- **Leitor:** Acervo (V1), Autores (V3), Meus empréstimos (L1), Perfil (E3);
- **Administrador:** Empréstimos (A1), Acervo (A3), Autores (A5), Perfil (E3).

### Resumo

| ID | Tela | Perfil |
|----|------|--------|
| V1 | Acervo | Todos |
| V2 | Detalhe do livro | Todos |
| V3 | Autores | Todos |
| V4 | Detalhe do autor | Todos |
| L1 | Meus empréstimos | Leitor |
| L2 | Detalhe do empréstimo | Leitor |
| L3 | Avaliar | Leitor |
| A1 | Empréstimos (administrador) | Administrador |
| A2 | Detalhe do empréstimo (administrador) | Administrador |
| A3 | Acervo (administrador) | Administrador |
| A4 | Novo / editar livro | Administrador |
| A5 | Autores (administrador) | Administrador |
| A6 | Novo / editar autor | Administrador |

### V1. Acervo

- **Objetivo:** Encontrar um livro.
- **Mostra:** cartões com capa, título, autor, gênero e quantos exemplares estão disponíveis
- **Endpoints:** `GET /livros/` com `search`, `genero`, `disponivel` e `page`
- **Ações:** buscar; filtrar por gênero e "só disponíveis"; clicar abre o detalhe; carregar mais
- **Estados:** vazio: "Nenhum livro encontrado"

### V2. Detalhe do livro

- **Objetivo:** Conhecer o livro e pedir emprestado.
- **Mostra:** capa, título, autor (link), gênero, ano, sinopse, disponíveis, nota média e avaliações
- **Endpoints:** `GET /livros/{id}/`; `GET /livros/{id}/avaliacoes/`; `POST /emprestimos/`
- **Ações:** "Pedir emprestado" (leitor, com `disponiveis > 0`); visitante vê "Entre para pedir"
- **Estados:** sem exemplares: botão desabilitado com "Indisponível"; **400** ao pedir (limite, atraso, repetido): mostra a mensagem

### V3. Autores

- **Objetivo:** Navegar pelos autores.
- **Mostra:** lista com foto e nome
- **Endpoints:** `GET /autores/` com `search`
- **Ações:** buscar; clicar abre o detalhe
- **Estados:** vazio: "Nenhum autor encontrado"

### V4. Detalhe do autor

- **Objetivo:** Ver o autor e seus livros.
- **Mostra:** foto, nome, biografia e os livros do autor
- **Endpoints:** `GET /autores/{id}/`; `GET /livros/?autor=<id>`
- **Ações:** clicar em um livro abre o detalhe
- **Estados:** sem livros: "Nenhum livro deste autor no acervo"

### L1. Meus empréstimos

- **Objetivo:** Acompanhar os empréstimos.
- **Mostra:** abas "Ativos" (`solicitado` e `retirado`) e "Histórico"; cada item com capa, título, status, prazo e destaque para atrasados
- **Endpoints:** `GET /emprestimos/?status=...`, paginado
- **Ações:** clicar abre o detalhe; carregar mais
- **Estados:** vazio por aba: "Nenhum empréstimo aqui"

### L2. Detalhe do empréstimo

- **Objetivo:** Ver tudo sobre um empréstimo.
- **Mostra:** livro, status, datas (pedido, retirada, prazo, devolução), atraso e avaliação
- **Endpoints:** `GET /emprestimos/{id}/`; `POST /emprestimos/{id}/cancelar/`
- **Ações:** "Cancelar" (em `solicitado`, pede confirmação); "Avaliar" (em `devolvido` sem nota)
- **Estados:** **400** ao cancelar: status não permite

### L3. Avaliar

- **Objetivo:** Dar nota ao livro lido.
- **Mostra:** estrelas de 1 a 5 e comentário
- **Endpoints:** `POST /emprestimos/{id}/avaliar/`
- **Ações:** "Enviar"
- **Estados:** **400**: nota inválida ou já avaliado

### A1. Empréstimos (administrador)

- **Objetivo:** Atender os pedidos e acompanhar devoluções.
- **Mostra:** abas "A retirar" (`solicitado`), "Com leitores" (`retirado`, atrasados primeiro) e "Todos"; cada item com leitor, livro, datas e status
- **Endpoints:** `GET /emprestimos/` com `status`, `atrasado`, `search` e `ordering=prazo`
- **Ações:** "Entregar" e "Cancelar" em `solicitado`; "Receber devolução" em `retirado`; buscar por leitor
- **Estados:** vazio por aba

### A2. Detalhe do empréstimo (administrador)

- **Objetivo:** Ver e mudar o status de um empréstimo.
- **Mostra:** tudo de L2, mais o nome e o e-mail do leitor
- **Endpoints:** `GET /emprestimos/{id}/`; `POST` em `/retirar/`, `/devolver/` e `/cancelar/`
- **Ações:** botões conforme o status
- **Estados:** **400**: transição inválida

### A3. Acervo (administrador)

- **Objetivo:** Gerenciar os livros.
- **Mostra:** tabela com capa, título, autor, exemplares, disponíveis e ativo, incluindo inativos
- **Endpoints:** `GET /livros/` com `ativo` e `search`
- **Ações:** "Novo livro"; clicar abre o formulário
- **Estados:** vazio: "Cadastre o primeiro livro"

### A4. Novo / editar livro

- **Objetivo:** Cadastrar ou alterar um livro.
- **Mostra:** formulário com título, autor (seleção), gênero, ano, sinopse, capa, exemplares e ativo
- **Endpoints:** `POST /livros/` ou `PATCH /livros/{id}/` (multipart); `GET /autores/` para a seleção
- **Ações:** "Salvar"; trocar a capa; desativar
- **Estados:** **400** por campo

### A5. Autores (administrador)

- **Objetivo:** Gerenciar os autores.
- **Mostra:** lista com foto e nome
- **Endpoints:** `GET /autores/`; `DELETE /autores/{id}/`
- **Ações:** "Novo autor"; editar; excluir (pede confirmação)
- **Estados:** vazio: "Cadastre o primeiro autor"; **400** ao excluir autor com livros (use `on_delete=PROTECT`)

### A6. Novo / editar autor

- **Objetivo:** Cadastrar ou alterar um autor.
- **Mostra:** formulário com nome, biografia e foto
- **Endpoints:** `POST /autores/` ou `PATCH /autores/{id}/` (multipart)
- **Ações:** "Salvar"
- **Estados:** **400** por campo

## 8. Dados de exemplo

- 6 autores e 15 livros de gêneros variados, com capas, alguns com 1 exemplar só;
- Empréstimos em todos os status, pelo menos um `retirado` atrasado e três `devolvido` avaliados.

## 9. Critérios de aceitação

### Serviço

- [ ] *Models*, endpoints e filtros desta especificação;
- [ ] `disponiveis`, `nota_media` e `atrasado` calculados pela API;
- [ ] Regras de disponibilidade, limite, repetido e atraso validadas com **400**;
- [ ] Ações `retirar`, `devolver`, `cancelar` e `avaliar` com as transições corretas;
- [ ] Leitor só vê os próprios empréstimos; livros inativos escondidos para quem não é admin.

### Cliente

- [ ] Acervo com busca, filtros e paginação, acessível sem login;
- [ ] Pedido de empréstimo pelo detalhe do livro, com as mensagens de erro da API;
- [ ] Meus empréstimos com abas, destaque de atraso, cancelamento e avaliação;
- [ ] Administrador: atendimento dos empréstimos e cadastro de livros e autores com imagens;
- [ ] Todas as telas do resumo e as telas comuns.
