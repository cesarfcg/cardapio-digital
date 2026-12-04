# Projeto: Campanhas de Doação

Uma ONG organiza campanhas de arrecadação (alimentos, agasalhos, livros, brinquedos) com metas. Os doadores registram o que vão entregar e em qual ponto de coleta. O **administrador** cadastra campanhas e pontos e confirma o recebimento das doações.

## 1. Objetivo

Construir a API REST (Django REST Framework) e o app web (React) descritos neste documento. Os requisitos comuns a todos os projetos (autenticação, permissões, paginação, telas E1 a E4, erros) estão no `README.md`.

## 2. Perfis de usuário

| Perfil | Como é identificado | O que faz |
|--------|---------------------|-----------|
| Visitante | sem login | acompanha as campanhas e o progresso das metas |
| Doador | usuário comum | registra, altera e cancela doações |
| Administrador | `is_staff` | gerencia campanhas e pontos de coleta; confirma recebimentos |

## 3. Modelos

### PontoColeta

| Campo | Tipo | Regras |
|-------|------|--------|
| `nome` | texto (100) | obrigatório (ex.: "IFRN Campus SPP, recepção") |
| `endereco` | texto (200) | obrigatório |
| `horario` | texto (100) | obrigatório (ex.: "seg a sex, 8h às 17h") |
| `ativo` | booleano | padrão `true` |

### Campanha

| Campo | Tipo | Regras |
|-------|------|--------|
| `titulo` | texto (150) | obrigatório |
| `descricao` | texto longo | obrigatório |
| `categoria` | escolha | `alimentos`, `agasalhos`, `livros`, `brinquedos`, `higiene` |
| `unidade` | texto (20) | como a meta é medida (ex.: "kg", "peças", "itens") |
| `meta` | inteiro | mínimo 1 |
| `inicio`, `fim` | datas | `fim` depois de `inicio` |
| `imagem` | imagem | obrigatória |
| `pontos` | M2M → PontoColeta | ao menos um |
| `arrecadado` | calculado (somente leitura) | soma de `quantidade` das doações `recebida` |
| `prometido` | calculado (somente leitura) | soma de `quantidade` das doações `prometida` |
| `percentual` | calculado (somente leitura) | `arrecadado / meta × 100`, com uma casa decimal |
| `situacao` | calculado (somente leitura) | `em_breve`, `ativa` ou `encerrada`, conforme as datas |

### Doacao

| Campo | Tipo | Regras |
|-------|------|--------|
| `doador` | FK → User | o usuário logado (somente leitura) |
| `campanha` | FK → Campanha | obrigatório |
| `ponto` | FK → PontoColeta | obrigatório, um dos pontos da campanha |
| `descricao` | texto (200) | o que vai doar (ex.: "5 kg de arroz e 2 kg de feijão") |
| `quantidade` | inteiro | na `unidade` da campanha, mínimo 1 |
| `data_prevista` | data | entre hoje e o `fim` da campanha |
| `status` | escolha | `prometida`, `recebida`, `cancelada` (somente leitura) |
| `quantidade_recebida` | inteiro | preenchido pela ação `receber` (pode ser diferente do prometido) |
| `recebida_em` | data e hora | preenchido pela ação `receber` |
| `anonima` | booleano | padrão `false`; se `true`, o nome não aparece no mural |

O `arrecadado` da campanha usa `quantidade_recebida`.

## 4. Regras de negócio

- **Campanha ativa:** só é possível doar para campanhas com `situacao = ativa`;
- **Ponto válido:** o ponto precisa ser um dos pontos da campanha e estar ativo;
- **Edição:** o doador altera `ponto`, `descricao`, `quantidade` e `data_prevista` só enquanto `prometida`;
- **Atrasada:** uma doação `prometida` com `data_prevista` no passado aparece como atrasada (`atrasada`, calculado);
- **Recebimento:** o administrador informa a `quantidade_recebida` (mínimo 1); só em `prometida`;
- **Meta batida:** a campanha continua recebendo doações até o `fim`, mesmo passando de 100%.

## 5. Endpoints

| Método | Endpoint | Quem | Descrição |
|--------|----------|------|-----------|
| GET | `/pontos/` | Público | lista pontos ativos (admin vê todos) |
| POST, PATCH, DELETE | `/pontos/`, `/pontos/{id}/` | Admin | gerencia pontos |
| GET | `/campanhas/` | Público | lista campanhas |
| GET | `/campanhas/{id}/` | Público | detalhe com os pontos aninhados |
| POST, PATCH, DELETE | `/campanhas/`, `/campanhas/{id}/` | Admin | gerencia campanhas (multipart para a imagem) |
| GET | `/campanhas/{id}/mural/` | Público | últimas 20 doações recebidas: primeiro nome do doador (ou "Anônimo"), quantidade e data |
| GET | `/campanhas/{id}/progresso/` | Público | arrecadado por dia desde o início (para o gráfico) |
| GET | `/doacoes/` | Logado | doador: as suas; admin: todas |
| POST | `/doacoes/` | Doador | cria `prometida` |
| GET, PATCH | `/doacoes/{id}/` | Dono ou admin | detalhe; alteração conforme a regra |
| POST | `/doacoes/{id}/receber/` | Admin | `{quantidade_recebida}`: `prometida` → `recebida` |
| POST | `/doacoes/{id}/cancelar/` | Dono ou admin | `prometida` → `cancelada` |
| GET | `/doacoes/resumo/` | Doador | total doado por categoria e número de campanhas apoiadas |

### Filtros

| Endpoint | Filtros | Busca (`search`) | Ordenação (`ordering`) |
|----------|---------|------------------|------------------------|
| `/campanhas/` | `categoria`, `situacao`, `ponto` | `titulo`, `descricao` | `fim`, `percentual` |
| `/doacoes/` | `status`, `campanha`, `ponto`, `data_prevista`, `atrasada=true` | nome do doador (admin) | `data_prevista`, `recebida_em` |

## 6. Ciclo de vida

```
prometida ──(admin confirma o recebimento)──> recebida
    │
    └──(doador ou admin cancela)──> cancelada
```

## 7. Telas

Telas identificadas por perfil: **V** (visitante e todos), **D** (doador) e **A** (administrador). As telas E1 a E4 estão no `README.md`.

### Navegação

- **Visitante:** Campanhas (V1), Pontos de coleta (V3), Entrar (E2), Criar conta (E1);
- **Doador:** Campanhas (V1), Minhas doações (D2), Pontos de coleta (V3), Perfil (E3);
- **Administrador:** Recebimentos (A1), Campanhas (A2), Pontos (A4), Perfil (E3).

### Resumo

| ID | Tela | Perfil |
|----|------|--------|
| V1 | Campanhas | Todos |
| V2 | Detalhe da campanha | Todos |
| V3 | Pontos de coleta | Todos |
| D1 | Nova / editar doação | Doador |
| D2 | Minhas doações | Doador |
| A1 | Recebimentos | Administrador |
| A2 | Campanhas (administrador) | Administrador |
| A3 | Nova / editar campanha | Administrador |
| A4 | Pontos de coleta (administrador) | Administrador |

### V1. Campanhas

- **Objetivo:** Escolher uma campanha para apoiar.
- **Mostra:** abas "Ativas", "Em breve" e "Encerradas"; cartões com imagem, título, categoria, barra de progresso (arrecadado e prometido em cores diferentes), percentual e dias restantes
- **Endpoints:** `GET /campanhas/` com `situacao`, `categoria`, `search` e `ordering`
- **Ações:** filtrar por categoria; ordenar por "Termina antes" ou "Mais perto da meta"; clicar abre o detalhe
- **Estados:** vazio por aba

### V2. Detalhe da campanha

- **Objetivo:** Conhecer a campanha e doar.
- **Mostra:** imagem, título, descrição, meta na unidade, barra de progresso, gráfico do arrecadado ao longo do tempo, pontos de coleta (endereço e horário) e mural das últimas doações
- **Endpoints:** `GET /campanhas/{id}/`; `GET /campanhas/{id}/progresso/`; `GET /campanhas/{id}/mural/`
- **Ações:** "Quero doar" (abre D1; visitante vê "Entre para doar")
- **Estados:** encerrada ou em breve: sem botão, com a data; mural vazio: "Seja o primeiro a doar"

### V3. Pontos de coleta

- **Objetivo:** Saber onde entregar.
- **Mostra:** lista com nome, endereço (com link para abrir no mapa) e horário
- **Endpoints:** `GET /pontos/`
- **Ações:** clicar em um ponto mostra as campanhas ativas que recebem nele (`GET /campanhas/?ponto=<id>&situacao=ativa`)
- **Estados:** vazio: "Nenhum ponto de coleta ativo"

### D1. Nova / editar doação

- **Objetivo:** Registrar o que vai doar.
- **Mostra:** campanha (resumo), descrição, quantidade na unidade da campanha, ponto de coleta (só os da campanha), data prevista e "doação anônima"
- **Endpoints:** `POST /doacoes/` ou `PATCH /doacoes/{id}/`
- **Ações:** "Confirmar doação"; ao concluir, mostra o ponto, o endereço e o horário para a entrega
- **Estados:** **400** por campo (ex.: data depois do fim, ponto que não é da campanha)

### D2. Minhas doações

- **Objetivo:** Acompanhar as próprias doações.
- **Mostra:** resumo no topo (total por categoria, campanhas apoiadas); lista com campanha, descrição, ponto, data prevista e status (atrasadas em destaque)
- **Endpoints:** `GET /doacoes/resumo/`; `GET /doacoes/?ordering=-data_prevista`; `POST /doacoes/{id}/cancelar/`
- **Ações:** "Editar" e "Cancelar" em `prometida`
- **Estados:** vazio: "Você ainda não fez doações"

### A1. Recebimentos

- **Objetivo:** Registrar as entregas nos pontos.
- **Mostra:** filtro por ponto e por dia; doações `prometida` com doador, campanha, descrição, quantidade e data prevista (atrasadas primeiro)
- **Endpoints:** `GET /doacoes/?status=prometida` com `ponto`, `data_prevista`, `search`; `POST /doacoes/{id}/receber/` e `/cancelar/`
- **Ações:** "Recebida" (abre a quantidade recebida, preenchida com a prometida); "Cancelar"; buscar pelo doador
- **Estados:** vazio: "Nenhuma entrega prevista"

### A2. Campanhas (administrador)

- **Objetivo:** Gerenciar as campanhas.
- **Mostra:** tabela com título, situação, datas, meta, arrecadado, prometido e percentual
- **Endpoints:** `GET /campanhas/`
- **Ações:** "Nova campanha"; clicar abre o formulário
- **Estados:** vazio: "Cadastre a primeira campanha"

### A3. Nova / editar campanha

- **Objetivo:** Cadastrar ou alterar uma campanha.
- **Mostra:** formulário com todos os campos, imagem e pontos (seleção múltipla)
- **Endpoints:** `POST /campanhas/` ou `PATCH /campanhas/{id}/` (multipart); `GET /pontos/`; `DELETE /campanhas/{id}/`
- **Ações:** "Salvar"; "Excluir" (só sem doações)
- **Estados:** **400** por campo

### A4. Pontos de coleta (administrador)

- **Objetivo:** Gerenciar os pontos.
- **Mostra:** lista com nome, endereço, horário e ativo
- **Endpoints:** `GET`, `POST`, `PATCH` e `DELETE` em `/pontos/`
- **Ações:** criar, editar, ativar e desativar
- **Estados:** **400** ao excluir ponto com doações (desative em vez de excluir)

## 8. Dados de exemplo

- 4 pontos de coleta e 6 campanhas de categorias diferentes: 3 ativas (uma acima de 100%), 1 em breve e 2 encerradas;
- Doações em todos os status, distribuídas em vários dias para o gráfico, algumas anônimas e algumas atrasadas.

## 9. Critérios de aceitação

### Serviço

- [ ] *Models*, endpoints e filtros desta especificação;
- [ ] `arrecadado`, `prometido`, `percentual`, `situacao` e `atrasada` calculados (com `annotate` para poder ordenar e filtrar);
- [ ] Mural com nomes respeitando o anonimato e progresso agregado por dia;
- [ ] Regras de campanha ativa, ponto válido e edição só em `prometida`;
- [ ] Doador só vê as próprias doações.

### Cliente

- [ ] Campanhas com barras de progresso e abas por situação, acessíveis sem login;
- [ ] Detalhe com gráfico de progresso, pontos e mural;
- [ ] Registro, edição e cancelamento de doações, com resumo do doador;
- [ ] Administrador: tela de recebimentos por ponto, campanhas e pontos;
- [ ] Todas as telas do resumo e as telas comuns.
