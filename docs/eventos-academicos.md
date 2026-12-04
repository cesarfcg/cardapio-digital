# Projeto: Eventos Acadêmicos

Os participantes montam a própria programação de um evento acadêmico, inscrevendo-se em palestras, minicursos e oficinas. O **administrador** cadastra os palestrantes e as atividades e registra a presença.

## 1. Objetivo

Construir a API REST (Django REST Framework) e o app web (React) descritos neste documento. Os requisitos comuns a todos os projetos (autenticação, permissões, paginação, telas E1 a E4, erros) estão no `README.md`.

## 2. Perfis de usuário

| Perfil | Como é identificado | O que faz |
|--------|---------------------|-----------|
| Visitante | sem login | consulta a programação |
| Participante | usuário comum | se inscreve, cancela e avalia atividades |
| Administrador | `is_staff` | gerencia palestrantes e atividades; registra presença |

## 3. Modelos

### Palestrante

| Campo | Tipo | Regras |
|-------|------|--------|
| `nome` | texto (100) | obrigatório |
| `minibio` | texto longo | opcional |
| `foto` | imagem | opcional |
| `instituicao` | texto (100) | opcional |

### Atividade

| Campo | Tipo | Regras |
|-------|------|--------|
| `titulo` | texto (200) | obrigatório |
| `descricao` | texto longo | opcional |
| `tipo` | escolha | `palestra`, `minicurso`, `oficina`, `mesa_redonda` |
| `palestrantes` | M2M → Palestrante | ao menos um |
| `local` | texto (100) | obrigatório (ex.: "Auditório", "Lab 3") |
| `inicio`, `fim` | data e hora | `fim` depois de `inicio` |
| `vagas` | inteiro | mínimo 1 |
| `imagem` | imagem | opcional |
| `carga_horaria` | calculado (somente leitura) | horas entre `inicio` e `fim` |
| `vagas_restantes` | calculado (somente leitura) | `vagas` menos as inscrições `inscrito` ou `presente` |

### Inscricao

| Campo | Tipo | Regras |
|-------|------|--------|
| `participante` | FK → User | o usuário logado (somente leitura) |
| `atividade` | FK → Atividade | obrigatório |
| `status` | escolha | `inscrito`, `presente`, `ausente`, `cancelado` (somente leitura) |
| `criado_em` | data e hora | automático |
| `nota`, `comentario` | inteiro (1 a 5), texto | preenchidos pela ação `avaliar` |

O *serializer* da inscrição retorna também os dados resumidos da atividade (`titulo`, `tipo`, `local`, `inicio`, `fim`).

## 4. Regras de negócio

- **Vagas:** só é possível se inscrever com `vagas_restantes > 0`;
- **Conflito de horário:** o participante não pode ter duas inscrições `inscrito` em atividades cujos horários se sobrepõem. A mensagem deve dizer com qual atividade há conflito;
- **Prazo:** inscrição e cancelamento só até o `inicio` da atividade;
- **Repetida:** uma inscrição ativa por atividade e participante (cancelada pode ser refeita);
- **Presença:** o administrador marca `presente` ou `ausente` só depois do `inicio`;
- **Avaliação:** só em `presente`, uma única vez, pelo próprio participante.

## 5. Endpoints

| Método | Endpoint | Quem | Descrição |
|--------|----------|------|-----------|
| GET | `/palestrantes/` | Público | lista palestrantes |
| GET | `/palestrantes/{id}/` | Público | detalhe, com as atividades do palestrante |
| POST, PATCH, DELETE | `/palestrantes/`, `/palestrantes/{id}/` | Admin | gerencia palestrantes (multipart para a foto) |
| GET | `/atividades/` | Público | lista atividades |
| GET | `/atividades/{id}/` | Público | detalhe com palestrantes aninhados |
| POST, PATCH, DELETE | `/atividades/`, `/atividades/{id}/` | Admin | gerencia atividades (multipart para a imagem) |
| GET | `/atividades/{id}/inscritos/` | Admin | inscrições da atividade com nome e e-mail dos participantes |
| GET | `/inscricoes/` | Logado | participante: as suas; admin: todas |
| POST | `/inscricoes/` | Participante | `{atividade}`: cria com status `inscrito` |
| POST | `/inscricoes/{id}/cancelar/` | Dono ou admin | `inscrito` → `cancelado` |
| POST | `/inscricoes/{id}/presenca/` | Admin | `{presente: true/false}`: `inscrito` → `presente` ou `ausente` |
| POST | `/inscricoes/{id}/avaliar/` | Dono | `{nota, comentario}` em `presente` sem nota |
| GET | `/inscricoes/certificado/` | Participante | atividades com `presente` e a soma da carga horária |

### Filtros

| Endpoint | Filtros | Busca (`search`) | Ordenação (`ordering`) |
|----------|---------|------------------|------------------------|
| `/atividades/` | `tipo`, `data` (dia do `inicio`), `palestrante`, `com_vagas=true` | `titulo`, nome do palestrante | `inicio`, `titulo` |
| `/inscricoes/` | `status`, `atividade` | nome do participante (admin) | `atividade__inicio` |

## 6. Ciclo de vida

```
inscrito ──(admin marca presença)──> presente ──(participante avalia)
   │            │
   │            └──> ausente
   └──(participante ou admin cancela, até o início)──> cancelado
```

## 7. Telas

Telas identificadas por perfil: **V** (visitante e todos), **P** (participante) e **A** (administrador). As telas E1 a E4 estão no `README.md`.

### Navegação

- **Visitante:** Programação (V1), Palestrantes (V3), Entrar (E2), Criar conta (E1);
- **Participante:** Programação (V1), Minha agenda (P1), Certificado (P3), Palestrantes (V3), Perfil (E3);
- **Administrador:** Atividades (A1), Palestrantes (A4), Perfil (E3).

### Resumo

| ID | Tela | Perfil |
|----|------|--------|
| V1 | Programação | Todos |
| V2 | Detalhe da atividade | Todos |
| V3 | Palestrantes | Todos |
| V4 | Detalhe do palestrante | Todos |
| P1 | Minha agenda | Participante |
| P2 | Avaliar | Participante |
| P3 | Certificado | Participante |
| A1 | Atividades (administrador) | Administrador |
| A2 | Nova / editar atividade | Administrador |
| A3 | Lista de presença | Administrador |
| A4 | Palestrantes (administrador) | Administrador |
| A5 | Novo / editar palestrante | Administrador |

### V1. Programação

- **Objetivo:** Ver o que acontece em cada dia.
- **Mostra:** abas por dia do evento; atividades em ordem de horário, com tipo, título, palestrantes, local e vagas restantes. Para o participante, as atividades em que já está inscrito aparecem marcadas
- **Endpoints:** `GET /atividades/?data=<dia>&ordering=inicio`; `GET /inscricoes/?status=inscrito` (participante)
- **Ações:** trocar o dia; filtrar por tipo e "com vagas"; buscar; clicar abre o detalhe
- **Estados:** vazio: "Nenhuma atividade neste dia"

### V2. Detalhe da atividade

- **Objetivo:** Conhecer a atividade e se inscrever.
- **Mostra:** imagem, título, tipo, descrição, palestrantes (com link), local, horário, carga horária e vagas restantes
- **Endpoints:** `GET /atividades/{id}/`; `POST /inscricoes/`; `POST /inscricoes/{id}/cancelar/`
- **Ações:** "Inscrever-se" ou "Cancelar inscrição", conforme o caso; visitante vê "Entre para se inscrever"
- **Estados:** esgotada: "Vagas esgotadas"; já começou: sem botões; **400**: conflito de horário (mostra a atividade em conflito)

### V3. Palestrantes

- **Objetivo:** Conhecer quem participa do evento.
- **Mostra:** grade com foto, nome e instituição
- **Endpoints:** `GET /palestrantes/`
- **Ações:** clicar abre o detalhe
- **Estados:** vazio: "Palestrantes em breve"

### V4. Detalhe do palestrante

- **Objetivo:** Ver o palestrante e suas atividades.
- **Mostra:** foto, nome, instituição, minibio e atividades
- **Endpoints:** `GET /palestrantes/{id}/`
- **Ações:** clicar em uma atividade abre o detalhe
- **Estados:** nenhum

### P1. Minha agenda

- **Objetivo:** Ver a própria programação.
- **Mostra:** inscrições agrupadas por dia e horário, com status; abas "Próximas" e "Passadas"
- **Endpoints:** `GET /inscricoes/?ordering=atividade__inicio`
- **Ações:** "Cancelar" (antes do início); "Avaliar" (em `presente` sem nota); clicar abre a atividade
- **Estados:** vazio: "Você ainda não se inscreveu em nenhuma atividade"

### P2. Avaliar

- **Objetivo:** Dar nota à atividade.
- **Mostra:** estrelas de 1 a 5 e comentário
- **Endpoints:** `POST /inscricoes/{id}/avaliar/`
- **Ações:** "Enviar"
- **Estados:** **400**: já avaliado

### P3. Certificado

- **Objetivo:** Ver as horas comprovadas.
- **Mostra:** nome do participante, lista das atividades com presença e a carga horária total, em layout pronto para imprimir (`window.print()`)
- **Endpoints:** `GET /inscricoes/certificado/`
- **Ações:** "Imprimir"
- **Estados:** vazio: "Nenhuma presença registrada ainda"

### A1. Atividades (administrador)

- **Objetivo:** Gerenciar a programação.
- **Mostra:** tabela com título, tipo, dia, horário, local, vagas e inscritos
- **Endpoints:** `GET /atividades/`; `DELETE /atividades/{id}/`
- **Ações:** "Nova atividade"; editar; "Presença" (abre A3); excluir (pede confirmação)
- **Estados:** vazio: "Cadastre a primeira atividade"; **400** ao excluir atividade com inscritos

### A2. Nova / editar atividade

- **Objetivo:** Cadastrar ou alterar uma atividade.
- **Mostra:** formulário com título, descrição, tipo, palestrantes (seleção múltipla), local, início, fim, vagas e imagem
- **Endpoints:** `POST /atividades/` ou `PATCH /atividades/{id}/` (multipart); `GET /palestrantes/` para a seleção
- **Ações:** "Salvar"
- **Estados:** **400** por campo (ex.: fim antes do início, vagas menores que o número de inscritos)

### A3. Lista de presença

- **Objetivo:** Registrar quem compareceu.
- **Mostra:** inscritos da atividade com nome, e-mail e status
- **Endpoints:** `GET /atividades/{id}/inscritos/`; `POST /inscricoes/{id}/presenca/`
- **Ações:** "Presente" e "Ausente" em cada linha (só depois do início)
- **Estados:** vazio: "Ninguém inscrito"; **400**: atividade ainda não começou

### A4. Palestrantes (administrador)

- **Objetivo:** Gerenciar os palestrantes.
- **Mostra:** lista com foto, nome e instituição
- **Endpoints:** `GET /palestrantes/`; `DELETE /palestrantes/{id}/`
- **Ações:** "Novo palestrante"; editar; excluir
- **Estados:** vazio: "Cadastre o primeiro palestrante"

### A5. Novo / editar palestrante

- **Objetivo:** Cadastrar ou alterar um palestrante.
- **Mostra:** formulário com nome, instituição, minibio e foto
- **Endpoints:** `POST /palestrantes/` ou `PATCH /palestrantes/{id}/` (multipart)
- **Ações:** "Salvar"
- **Estados:** **400** por campo

## 8. Dados de exemplo

- Evento de 3 dias com 12 atividades de todos os tipos e 8 palestrantes com fotos;
- Pelo menos uma atividade esgotada, duas com horários sobrepostos e uma já realizada com presenças e avaliações.

## 9. Critérios de aceitação

### Serviço

- [ ] *Models*, endpoints e filtros desta especificação;
- [ ] `vagas_restantes` e `carga_horaria` calculados pela API;
- [ ] Regras de vagas, conflito de horário (com a atividade em conflito na mensagem) e prazo;
- [ ] Ações `cancelar`, `presenca` e `avaliar` e o endpoint de certificado;
- [ ] Participante só vê as próprias inscrições; inscritos de uma atividade só para o admin.

### Cliente

- [ ] Programação por dia acessível sem login, com as inscrições do participante marcadas;
- [ ] Inscrição e cancelamento com as mensagens de erro da API;
- [ ] Minha agenda, avaliação e certificado imprimível;
- [ ] Administrador: atividades, palestrantes com fotos e lista de presença;
- [ ] Todas as telas do resumo e as telas comuns.
