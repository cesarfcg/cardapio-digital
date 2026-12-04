# Projeto: Cursos Livres

Uma plataforma de cursos livres online do campus. Os alunos se matriculam, assistem às aulas em ordem, marcam o progresso e recebem um certificado ao concluir. O **administrador** cadastra os cursos e as aulas e acompanha os alunos.

## 1. Objetivo

Construir a API REST (Django REST Framework) e o app web (React) descritos neste documento. Os requisitos comuns a todos os projetos (autenticação, permissões, paginação, telas E1 a E4, erros) estão no `README.md`.

## 2. Perfis de usuário

| Perfil | Como é identificado | O que faz |
|--------|---------------------|-----------|
| Visitante | sem login | conhece os cursos e a lista de aulas |
| Aluno | usuário comum | se matricula, assiste às aulas, conclui, avalia e emite certificado |
| Administrador | `is_staff` | gerencia cursos e aulas; acompanha matrículas |

## 3. Modelos

### Curso

| Campo | Tipo | Regras |
|-------|------|--------|
| `titulo` | texto (150) | obrigatório |
| `slug` | texto | único, gerado a partir do título; usado nas URLs do app |
| `resumo` | texto (300) | obrigatório |
| `descricao` | texto longo | obrigatório |
| `area` | escolha | `programacao`, `redes`, `design`, `idiomas`, `gestao` |
| `nivel` | escolha | `iniciante`, `intermediario`, `avancado` |
| `carga_horaria` | inteiro | horas, mínimo 1 (vai no certificado) |
| `capa` | imagem | obrigatória |
| `publicado` | booleano | padrão `false`; não publicados só aparecem para o admin |
| `total_aulas` | calculado (somente leitura) | |
| `total_alunos` | calculado (somente leitura) | matrículas não canceladas |
| `nota_media` | calculado (somente leitura) | |

### Aula

| Campo | Tipo | Regras |
|-------|------|--------|
| `curso` | FK → Curso | definido pela URL |
| `ordem` | inteiro | posição no curso; única por curso |
| `titulo` | texto (150) | obrigatório |
| `video_url` | URL | opcional (link do YouTube) |
| `conteudo` | texto longo | obrigatório (Markdown) |
| `duracao` | inteiro | minutos, mínimo 1 |
| `previa` | booleano | padrão `false`; aulas de prévia podem ser vistas sem matrícula |

### Matricula

| Campo | Tipo | Regras |
|-------|------|--------|
| `aluno` | FK → User | o usuário logado (somente leitura) |
| `curso` | FK → Curso | obrigatório, publicado |
| `status` | escolha | `ativa`, `concluida`, `cancelada` (somente leitura) |
| `criada_em` | data e hora | automático |
| `concluida_em` | data e hora | preenchido ao concluir |
| `progresso` | calculado (somente leitura) | percentual de aulas concluídas (0 a 100) |
| `proxima_aula` | calculado (somente leitura) | id da primeira aula ainda não concluída, ou `null` |
| `codigo_certificado` | texto (12) | gerado ao concluir, único |
| `nota`, `comentario` | inteiro (1 a 5), texto | preenchidos pela ação `avaliar` |

### AulaConcluida

| Campo | Tipo | Regras |
|-------|------|--------|
| `matricula` | FK → Matricula | |
| `aula` | FK → Aula | da mesma matrícula |
| `concluida_em` | data e hora | automático |

Única por `matricula` e `aula`.

## 4. Regras de negócio

- **Matrícula:** uma matrícula `ativa` ou `concluida` por aluno e curso; quem cancelou pode se matricular de novo (o progresso anterior é mantido);
- **Acesso às aulas:** o `conteudo` e o `video_url` de uma aula só vêm para quem tem matrícula `ativa` ou `concluida`, para o admin, ou se a aula for `previa`. Para os demais, a API retorna só `ordem`, `titulo` e `duracao`;
- **Ordem:** o aluno só conclui uma aula se todas as anteriores já estiverem concluídas;
- **Conclusão automática:** ao concluir a última aula, a matrícula vira `concluida`, com `concluida_em` e `codigo_certificado`;
- **Avaliação:** só em matrículas `concluida`, uma única vez;
- **Despublicar:** um curso com alunos não pode ser excluído, só despublicado; alunos já matriculados continuam com acesso.

## 5. Endpoints

| Método | Endpoint | Quem | Descrição |
|--------|----------|------|-----------|
| GET | `/cursos/` | Público | lista cursos publicados (admin vê todos) |
| GET | `/cursos/{slug}/` | Público | detalhe (`lookup_field = 'slug'`) |
| POST, PATCH, DELETE | `/cursos/`, `/cursos/{slug}/` | Admin | gerencia cursos (multipart para a capa) |
| GET | `/cursos/{slug}/aulas/` | Público | aulas em ordem (conteúdo conforme a regra de acesso; sem paginação) |
| POST | `/cursos/{slug}/aulas/` | Admin | cria uma aula |
| GET | `/aulas/{id}/` | Público | detalhe (conforme a regra de acesso) com os ids da aula anterior e da próxima |
| PATCH, DELETE | `/aulas/{id}/` | Admin | altera ou remove |
| POST | `/aulas/{id}/concluir/` | Aluno matriculado | marca a aula; retorna a matrícula atualizada |
| POST | `/cursos/{slug}/reordenar/` | Admin | `{aulas: [id, id, ...]}`: nova ordem das aulas |
| GET | `/cursos/{slug}/avaliacoes/` | Público | notas e comentários das matrículas avaliadas |
| GET | `/cursos/{slug}/alunos/` | Admin | matrículas do curso com nome, progresso e status |
| GET | `/matriculas/` | Logado | aluno: as suas; admin: todas |
| POST | `/matriculas/` | Aluno | `{curso}`: cria `ativa` |
| GET | `/matriculas/{id}/` | Dono ou admin | detalhe com as aulas concluídas |
| POST | `/matriculas/{id}/cancelar/` | Dono | `ativa` → `cancelada` |
| POST | `/matriculas/{id}/avaliar/` | Dono | `{nota, comentario}` em `concluida` |
| GET | `/certificados/{codigo}/` | Público | valida um certificado: nome do aluno, curso, carga horária e data de conclusão |

### Filtros

| Endpoint | Filtros | Busca (`search`) | Ordenação (`ordering`) |
|----------|---------|------------------|------------------------|
| `/cursos/` | `area`, `nivel`, `carga_max`, `publicado` (admin) | `titulo`, `resumo` | `titulo`, `total_alunos`, `nota_media`, `id` |
| `/matriculas/` | `status`, `curso` | nome do aluno (admin) | `criada_em` |

## 6. Ciclo de vida

```
ativa ──(conclui a última aula)──> concluida ──(aluno avalia e emite o certificado)
  │
  └──(aluno cancela)──> cancelada ──(nova matrícula, mantendo o progresso)──> ativa
```

## 7. Telas

Telas identificadas por perfil: **V** (visitante e todos), **L** (aluno) e **A** (administrador). As telas E1 a E4 estão no `README.md`.

### Navegação

- **Visitante:** Cursos (V1), Validar certificado (V3), Entrar (E2), Criar conta (E1);
- **Aluno:** Cursos (V1), Meus cursos (L1), Validar certificado (V3), Perfil (E3);
- **Administrador:** Cursos (A1), Perfil (E3).

### Resumo

| ID | Tela | Perfil |
|----|------|--------|
| V1 | Cursos | Todos |
| V2 | Página do curso | Todos |
| V3 | Validar certificado | Todos |
| L1 | Meus cursos | Aluno |
| L2 | Sala de aula | Aluno |
| L3 | Avaliar curso | Aluno |
| L4 | Certificado | Aluno |
| A1 | Cursos (administrador) | Administrador |
| A2 | Novo / editar curso | Administrador |
| A3 | Aulas do curso | Administrador |
| A4 | Nova / editar aula | Administrador |
| A5 | Alunos do curso | Administrador |

### V1. Cursos

- **Objetivo:** Encontrar um curso.
- **Mostra:** cartões com capa, título, área, nível, carga horária, número de alunos e nota média
- **Endpoints:** `GET /cursos/` com `area`, `nivel`, `carga_max`, `search`, `ordering` e `page`
- **Ações:** filtrar; buscar; ordenar por "Mais populares" ou "Mais bem avaliados"; clicar abre a página do curso
- **Estados:** vazio: "Nenhum curso encontrado"

### V2. Página do curso

- **Objetivo:** Conhecer o curso e se matricular.
- **Mostra:** capa, título, descrição, área, nível, carga horária; lista das aulas com duração (cadeado nas que não são prévia, "Prévia" nas abertas); avaliações. Para o aluno matriculado: barra de progresso e aulas concluídas marcadas
- **Endpoints:** `GET /cursos/{slug}/`; `GET /cursos/{slug}/aulas/`; `GET /cursos/{slug}/avaliacoes/`; `GET /matriculas/?curso=<id>`; `POST /matriculas/`
- **Ações:** "Matricular-se" ou "Continuar de onde parei" (abre a `proxima_aula`); abrir aulas de prévia; visitante vê "Entre para se matricular"
- **Estados:** **400** ao se matricular: já matriculado

### V3. Validar certificado

- **Objetivo:** Conferir se um certificado é verdadeiro.
- **Mostra:** campo para o código; resultado com nome do aluno, curso, carga horária e data
- **Endpoints:** `GET /certificados/{codigo}/`
- **Ações:** "Validar"; a página também aceita o código na URL (`/validar/<codigo>`)
- **Estados:** **404**: "Certificado não encontrado"

### L1. Meus cursos

- **Objetivo:** Continuar estudando.
- **Mostra:** abas "Em andamento" e "Concluídos"; cartões com capa, título, barra de progresso e data da matrícula
- **Endpoints:** `GET /matriculas/?status=...`
- **Ações:** "Continuar" (abre a próxima aula); "Certificado" (concluídos); "Cancelar matrícula" (pede confirmação)
- **Estados:** vazio: "Você ainda não se matriculou em nenhum curso"

### L2. Sala de aula

- **Objetivo:** Assistir à aula.
- **Mostra:** vídeo incorporado (`iframe` do YouTube a partir de `video_url`), título, conteúdo em Markdown renderizado; barra lateral com todas as aulas do curso (concluídas marcadas, a atual em destaque, as bloqueadas pela ordem desabilitadas) e o progresso
- **Endpoints:** `GET /aulas/{id}/`; `GET /cursos/{slug}/aulas/`; `GET /matriculas/{id}/`; `POST /aulas/{id}/concluir/`
- **Ações:** "Marcar como concluída e avançar"; "Aula anterior" e "Próxima aula"
- **Estados:** **400** ao concluir: aula anterior pendente; ao concluir a última: mensagem de parabéns com links para avaliar e para o certificado

### L3. Avaliar curso

- **Objetivo:** Dar nota ao curso concluído.
- **Mostra:** estrelas de 1 a 5 e comentário
- **Endpoints:** `POST /matriculas/{id}/avaliar/`
- **Ações:** "Enviar"
- **Estados:** **400**: já avaliado

### L4. Certificado

- **Objetivo:** Emitir o certificado.
- **Mostra:** layout de certificado com nome do aluno, curso, carga horária, data de conclusão, código e o link de validação (com QR Code gerado no app)
- **Endpoints:** `GET /matriculas/{id}/`
- **Ações:** "Imprimir" (`window.print()`, com CSS próprio para impressão)
- **Estados:** matrícula não concluída: redireciona para o curso

### A1. Cursos (administrador)

- **Objetivo:** Gerenciar os cursos.
- **Mostra:** tabela com capa, título, publicado, aulas, alunos e nota média, incluindo não publicados
- **Endpoints:** `GET /cursos/?publicado=...`; `PATCH /cursos/{slug}/` com `publicado`
- **Ações:** "Novo curso"; publicar e despublicar direto na lista; "Aulas" (A3); "Alunos" (A5); clicar abre o formulário
- **Estados:** vazio: "Cadastre o primeiro curso"

### A2. Novo / editar curso

- **Objetivo:** Cadastrar ou alterar um curso.
- **Mostra:** formulário com todos os campos e capa com pré-visualização
- **Endpoints:** `POST /cursos/` ou `PATCH /cursos/{slug}/` (multipart); `DELETE /cursos/{slug}/`
- **Ações:** "Salvar"; "Excluir" (só sem alunos)
- **Estados:** **400** por campo

### A3. Aulas do curso

- **Objetivo:** Montar o conteúdo do curso.
- **Mostra:** aulas em ordem com título, duração e prévia; duração total
- **Endpoints:** `GET /cursos/{slug}/aulas/`; `POST /cursos/{slug}/reordenar/`; `DELETE /aulas/{id}/`
- **Ações:** "Nova aula"; subir e descer (ou arrastar) para reordenar; editar; excluir
- **Estados:** vazio: "Adicione a primeira aula"

### A4. Nova / editar aula

- **Objetivo:** Escrever a aula.
- **Mostra:** formulário com título, link do vídeo (com pré-visualização do vídeo), conteúdo em Markdown com abas "Escrever" e "Visualizar", duração e prévia
- **Endpoints:** `POST /cursos/{slug}/aulas/` ou `PATCH /aulas/{id}/`
- **Ações:** "Salvar"
- **Estados:** **400** por campo (ex.: link inválido)

### A5. Alunos do curso

- **Objetivo:** Acompanhar a turma.
- **Mostra:** tabela com aluno, data da matrícula, progresso (barra), status e nota; totais de ativos, concluídos e cancelados
- **Endpoints:** `GET /cursos/{slug}/alunos/`
- **Ações:** filtrar por status; buscar pelo nome
- **Estados:** vazio: "Nenhum aluno matriculado"

## 8. Dados de exemplo

- 6 cursos (1 não publicado) com capas e 4 a 8 aulas cada, com vídeos do YouTube e aulas de prévia;
- Matrículas em todos os status e com progressos variados, cursos concluídos com certificado e avaliação.

## 9. Critérios de aceitação

### Serviço

- [ ] *Models*, endpoints e filtros desta especificação, com `slug` nas URLs dos cursos;
- [ ] Conteúdo das aulas escondido conforme a matrícula (dois *serializers* ou `to_representation`);
- [ ] Conclusão em ordem, `progresso` e `proxima_aula` calculados e conclusão automática com código;
- [ ] Reordenação das aulas e validação pública de certificados;
- [ ] Aluno só vê as próprias matrículas.

### Cliente

- [ ] Cursos com filtros e página do curso com aulas de prévia, acessíveis sem login;
- [ ] Sala de aula com vídeo, Markdown, navegação entre aulas e progresso;
- [ ] Certificado imprimível com QR Code e tela pública de validação;
- [ ] Administrador: cursos, aulas com editor Markdown e reordenação, e acompanhamento dos alunos;
- [ ] Todas as telas do resumo e as telas comuns.
