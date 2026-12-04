# Projeto: Vagas de Estágio

O setor de estágios do campus divulga vagas das empresas parceiras. Os estudantes se candidatam enviando o currículo e acompanham o processo. O **administrador** (coordenação de estágios) cadastra empresas e vagas e avalia as candidaturas.

## 1. Objetivo

Construir a API REST (Django REST Framework) e o app web (React) descritos neste documento. Os requisitos comuns a todos os projetos (autenticação, permissões, paginação, telas E1 a E4, erros) estão no `README.md`.

## 2. Perfis de usuário

| Perfil | Como é identificado | O que faz |
|--------|---------------------|-----------|
| Visitante | sem login | consulta empresas e vagas |
| Estudante | usuário comum | mantém o currículo; se candidata e desiste |
| Administrador | `is_staff` | gerencia empresas e vagas; avalia as candidaturas |

## 3. Modelos

### Empresa

| Campo | Tipo | Regras |
|-------|------|--------|
| `nome` | texto (100) | obrigatório |
| `cnpj` | texto (18) | obrigatório, único, formato `00.000.000/0000-00` |
| `area` | texto (100) | ex.: "Desenvolvimento web", "Redes" |
| `cidade` | texto (100) | obrigatório |
| `site` | URL | opcional |
| `descricao` | texto longo | opcional |
| `logo` | imagem | opcional |

### Vaga

| Campo | Tipo | Regras |
|-------|------|--------|
| `empresa` | FK → Empresa | obrigatório |
| `titulo` | texto (150) | obrigatório |
| `descricao` | texto longo | obrigatório |
| `requisitos` | texto longo | obrigatório |
| `modalidade` | escolha | `presencial`, `remoto`, `hibrido` |
| `carga_horaria` | inteiro | horas semanais, entre 10 e 30 |
| `bolsa` | decimal (8, 2) | zero ou mais |
| `quantidade` | inteiro | número de vagas, mínimo 1 |
| `prazo` | data | último dia para se candidatar |
| `aberta` | calculado (somente leitura) | `true` se hoje ≤ `prazo` e ainda há vagas (aprovados < `quantidade`) |
| `total_candidaturas` | calculado (somente leitura) | só para o admin |
| `ja_candidatou` | calculado (somente leitura) | `true` se o estudante logado tem candidatura ativa |

### Curriculo

| Campo | Tipo | Regras |
|-------|------|--------|
| `estudante` | OneToOne → User | o usuário logado |
| `curso` | escolha | `informatica`, `eletrotecnica`, `edificacoes`, `outro` |
| `periodo` | inteiro | 1 a 8 |
| `telefone` | texto (20) | obrigatório |
| `linkedin`, `github` | URL | opcionais |
| `resumo` | texto longo | obrigatório |
| `arquivo` | arquivo PDF | obrigatório, até 2 MB (`FileField` com validação de extensão e tamanho) |

### Candidatura

| Campo | Tipo | Regras |
|-------|------|--------|
| `estudante` | FK → User | o usuário logado (somente leitura) |
| `vaga` | FK → Vaga | obrigatório |
| `carta` | texto longo | carta de apresentação, mínimo 100 caracteres |
| `status` | escolha | `enviada`, `em_analise`, `entrevista`, `aprovada`, `reprovada`, `desistiu` (somente leitura) |
| `data_entrevista` | data e hora | preenchido pela ação `entrevista` |
| `feedback` | texto longo | mensagem da coordenação |
| `criada_em` | data e hora | automático |

## 4. Regras de negócio

- **Currículo:** só quem tem currículo cadastrado pode se candidatar;
- **Prazo e vagas:** só em vagas com `aberta = true`;
- **Uma por vaga:** uma candidatura por estudante e vaga (quem desistiu não pode se candidatar de novo na mesma vaga);
- **Limite:** no máximo 5 candidaturas ativas (não finalizadas) por estudante;
- **Desistência:** o estudante desiste em qualquer status antes de `aprovada` ou `reprovada`;
- **Aprovação:** ao preencher a `quantidade` da vaga com aprovados, as candidaturas ativas restantes viram `reprovada` com o feedback "As vagas foram preenchidas";
- **Privacidade:** o currículo de um estudante só é visto por ele mesmo e pelo admin.

## 5. Endpoints

| Método | Endpoint | Quem | Descrição |
|--------|----------|------|-----------|
| GET | `/empresas/` | Público | lista empresas com o número de vagas abertas |
| GET | `/empresas/{id}/` | Público | detalhe com as vagas abertas aninhadas |
| POST, PATCH, DELETE | `/empresas/`, `/empresas/{id}/` | Admin | gerencia empresas (multipart para o logo) |
| GET | `/vagas/` | Público | lista vagas (por padrão, só as abertas) |
| GET | `/vagas/{id}/` | Público | detalhe com a empresa aninhada |
| POST, PATCH, DELETE | `/vagas/`, `/vagas/{id}/` | Admin | gerencia vagas |
| GET, PUT | `/curriculo/` | Estudante | o currículo do usuário logado (multipart para o PDF); `PUT` cria ou substitui |
| GET | `/candidaturas/` | Logado | estudante: as suas; admin: todas |
| POST | `/candidaturas/` | Estudante | `{vaga, carta}`: cria `enviada` |
| GET | `/candidaturas/{id}/` | Dono ou admin | detalhe; para o admin, com o currículo do estudante aninhado (link do PDF) |
| POST | `/candidaturas/{id}/analisar/` | Admin | `enviada` → `em_analise` |
| POST | `/candidaturas/{id}/entrevista/` | Admin | `{data_entrevista, feedback}`: `em_analise` → `entrevista` |
| POST | `/candidaturas/{id}/aprovar/` | Admin | `{feedback}`: `em_analise` ou `entrevista` → `aprovada` |
| POST | `/candidaturas/{id}/reprovar/` | Admin | `{feedback}` obrigatório: qualquer status ativo → `reprovada` |
| POST | `/candidaturas/{id}/desistir/` | Dono | status ativo → `desistiu` |

### Filtros

| Endpoint | Filtros | Busca (`search`) | Ordenação (`ordering`) |
|----------|---------|------------------|------------------------|
| `/vagas/` | `empresa`, `modalidade`, `bolsa_min`, `carga_max`, `abertas=false` (inclui encerradas) | `titulo`, `requisitos`, nome da empresa | `prazo`, `bolsa`, `id` |
| `/empresas/` | `cidade` | `nome`, `area` | `nome` |
| `/candidaturas/` | `status`, `vaga` | nome do estudante (admin) | `criada_em` |

## 6. Ciclo de vida

```
enviada ──> em_analise ──> entrevista ──> aprovada
   │            │             │
   │            └─────────────┴──> aprovada (sem entrevista, direto de em_analise)
   ├────────────┴─────────────┴──> reprovada (admin, com feedback)
   └────────────┴─────────────┴──> desistiu (estudante)
```

## 7. Telas

Telas identificadas por perfil: **V** (visitante e todos), **S** (estudante) e **A** (administrador). As telas E1 a E4 estão no `README.md`.

### Navegação

- **Visitante:** Vagas (V1), Empresas (V3), Entrar (E2), Criar conta (E1);
- **Estudante:** Vagas (V1), Empresas (V3), Minhas candidaturas (S2), Meu currículo (S1), Perfil (E3);
- **Administrador:** Candidaturas (A1), Vagas (A3), Empresas (A5), Perfil (E3).

### Resumo

| ID | Tela | Perfil |
|----|------|--------|
| V1 | Vagas | Todos |
| V2 | Detalhe da vaga | Todos |
| V3 | Empresas | Todos |
| V4 | Detalhe da empresa | Todos |
| S1 | Meu currículo | Estudante |
| S2 | Minhas candidaturas | Estudante |
| S3 | Detalhe da candidatura | Estudante |
| A1 | Candidaturas (administrador) | Administrador |
| A2 | Avaliar candidatura | Administrador |
| A3 | Vagas (administrador) | Administrador |
| A4 | Nova / editar vaga | Administrador |
| A5 | Empresas (administrador) | Administrador |
| A6 | Nova / editar empresa | Administrador |

### V1. Vagas

- **Objetivo:** Encontrar uma vaga.
- **Mostra:** cartões com logo, título, empresa, modalidade, carga horária, bolsa e prazo (destaque quando faltam 3 dias ou menos); selo "Candidatado" quando for o caso
- **Endpoints:** `GET /vagas/` com `modalidade`, `bolsa_min`, `carga_max`, `search`, `ordering` e `page`
- **Ações:** filtrar; buscar por tecnologia ou empresa; ordenar por prazo ou bolsa; carregar mais
- **Estados:** vazio: "Nenhuma vaga aberta com esses filtros"

### V2. Detalhe da vaga

- **Objetivo:** Conhecer a vaga e se candidatar.
- **Mostra:** empresa (link), título, descrição, requisitos, modalidade, carga, bolsa, quantidade e prazo; formulário com a carta de apresentação
- **Endpoints:** `GET /vagas/{id}/`; `GET /curriculo/`; `POST /candidaturas/`
- **Ações:** "Candidatar-se"; sem currículo, o botão leva para S1; visitante vê "Entre para se candidatar"
- **Estados:** encerrada: sem formulário; **400**: já se candidatou, limite ou prazo encerrado

### V3. Empresas

- **Objetivo:** Conhecer as parceiras.
- **Mostra:** grade com logo, nome, área, cidade e vagas abertas
- **Endpoints:** `GET /empresas/` com `search` e `cidade`
- **Ações:** buscar; clicar abre o detalhe
- **Estados:** vazio: "Nenhuma empresa encontrada"

### V4. Detalhe da empresa

- **Objetivo:** Ver a empresa e suas vagas.
- **Mostra:** logo, nome, área, cidade, site, descrição e vagas abertas
- **Endpoints:** `GET /empresas/{id}/`
- **Ações:** clicar em uma vaga abre o detalhe
- **Estados:** sem vagas: "Nenhuma vaga aberta no momento"

### S1. Meu currículo

- **Objetivo:** Manter o currículo atualizado.
- **Mostra:** formulário com curso, período, telefone, LinkedIn, GitHub, resumo e o PDF (nome do arquivo atual e link para abrir)
- **Endpoints:** `GET /curriculo/` (**404** se ainda não existe); `PUT /curriculo/` (multipart)
- **Ações:** "Salvar"; trocar o PDF
- **Estados:** sem currículo: aviso "Cadastre seu currículo para se candidatar"; **400**: arquivo que não é PDF ou maior que 2 MB

### S2. Minhas candidaturas

- **Objetivo:** Acompanhar os processos.
- **Mostra:** lista com vaga, empresa, data e status (com cor); entrevistas marcadas em destaque no topo
- **Endpoints:** `GET /candidaturas/?ordering=-criada_em`
- **Ações:** clicar abre o detalhe
- **Estados:** vazio: "Você ainda não se candidatou a nenhuma vaga"

### S3. Detalhe da candidatura

- **Objetivo:** Ver o andamento.
- **Mostra:** vaga, carta enviada, status em linha do tempo, data da entrevista e feedback
- **Endpoints:** `GET /candidaturas/{id}/`; `POST /candidaturas/{id}/desistir/`
- **Ações:** "Desistir" (pede confirmação, avisando que não poderá se candidatar de novo)
- **Estados:** **400**: candidatura já finalizada

### A1. Candidaturas (administrador)

- **Objetivo:** Organizar a avaliação.
- **Mostra:** filtro por vaga; abas por status; cada item com estudante, curso, período, vaga e data
- **Endpoints:** `GET /candidaturas/` com `vaga`, `status` e `search`; `GET /vagas/?abertas=false`
- **Ações:** clicar abre a avaliação
- **Estados:** vazio por aba

### A2. Avaliar candidatura

- **Objetivo:** Decidir sobre a candidatura.
- **Mostra:** dados do estudante e do currículo (com link para abrir o PDF), carta, vaga e status
- **Endpoints:** `GET /candidaturas/{id}/`; `POST` em `/analisar/`, `/entrevista/`, `/aprovar/` e `/reprovar/`
- **Ações:** botões conforme o status; "Marcar entrevista" abre data e hora; aprovar e reprovar abrem o campo de feedback
- **Estados:** **400**: transição inválida ou feedback vazio na reprovação

### A3. Vagas (administrador)

- **Objetivo:** Gerenciar as vagas.
- **Mostra:** tabela com título, empresa, prazo, aprovados/quantidade, candidaturas e situação (aberta ou encerrada)
- **Endpoints:** `GET /vagas/?abertas=false`
- **Ações:** "Nova vaga"; clicar abre o formulário; "Candidaturas" abre A1 filtrada
- **Estados:** vazio: "Cadastre a primeira vaga"

### A4. Nova / editar vaga

- **Objetivo:** Cadastrar ou alterar uma vaga.
- **Mostra:** formulário com todos os campos
- **Endpoints:** `POST /vagas/` ou `PATCH /vagas/{id}/`; `GET /empresas/`; `DELETE /vagas/{id}/`
- **Ações:** "Salvar"; "Excluir" (só sem candidaturas)
- **Estados:** **400** por campo (ex.: prazo no passado ao criar)

### A5. Empresas (administrador)

- **Objetivo:** Gerenciar as empresas.
- **Mostra:** lista com logo, nome, CNPJ e vagas
- **Endpoints:** `GET /empresas/`
- **Ações:** "Nova empresa"; clicar abre o formulário
- **Estados:** vazio: "Cadastre a primeira empresa"

### A6. Nova / editar empresa

- **Objetivo:** Cadastrar ou alterar uma empresa.
- **Mostra:** formulário com todos os campos e logo
- **Endpoints:** `POST /empresas/` ou `PATCH /empresas/{id}/` (multipart); `DELETE /empresas/{id}/`
- **Ações:** "Salvar"; "Excluir" (só sem vagas)
- **Estados:** **400** por campo (ex.: CNPJ repetido ou mal formatado)

## 8. Dados de exemplo

- 6 empresas com logos e 12 vagas, incluindo encerradas por prazo e por vagas preenchidas;
- 3 estudantes com currículo (PDFs de exemplo) e candidaturas em todos os status.

## 9. Critérios de aceitação

### Serviço

- [ ] *Models*, endpoints e filtros desta especificação;
- [ ] Upload de PDF com validação de extensão e tamanho; currículo visível só ao dono e ao admin;
- [ ] `aberta`, `ja_candidatou` e `total_candidaturas` calculados;
- [ ] Ações do processo seletivo, com reprovação automática ao preencher as vagas;
- [ ] Estudante só vê as próprias candidaturas.

### Cliente

- [ ] Vagas e empresas com filtros e busca, acessíveis sem login;
- [ ] Currículo com envio de PDF e candidatura com carta;
- [ ] Acompanhamento em linha do tempo, entrevistas em destaque e desistência;
- [ ] Administrador: avaliação das candidaturas com o currículo, vagas e empresas;
- [ ] Todas as telas do resumo e as telas comuns.
